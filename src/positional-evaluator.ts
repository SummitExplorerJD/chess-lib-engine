/**
 * Evaluador Posicional Avanzado
 * 
 * Evalúa:
 * - Estructura de peones
 * - Control del centro
 * - Seguridad del rey
 * - Actividad de piezas
 * - Coordinación de piezas
 * - Espacio
 */

import {
  Color,
  PieceType,
  Position,
  positionsEqual,
  positionToNotation,
  isValidPosition
} from './types';
import { QuantumBoard } from './quantum-board';
import { QuantumPiece } from './quantum-piece';
import { MoveGenerator } from './move-generator';

// ============================================
// INTERFACES
// ============================================

export interface PositionalEvaluation {
  material: number;
  pawnStructure: number;
  centerControl: number;
  kingSafety: number;
  pieceActivity: number;
  space: number;
  coordination: number;
  total: number;
  breakdown: EvaluationBreakdown;
}

export interface EvaluationBreakdown {
  material: MaterialBreakdown;
  pawns: PawnStructureAnalysis;
  king: KingSafetyAnalysis;
  pieces: PieceActivityAnalysis;
  center: CenterControlAnalysis;
}

export interface MaterialBreakdown {
  white: number;
  black: number;
  advantage: number;
  imbalances: string[];
}

export interface PawnStructureAnalysis {
  white: PawnFeatures;
  black: PawnFeatures;
  score: number;
}

export interface PawnFeatures {
  doubled: Position[];
  isolated: Position[];
  backward: Position[];
  passed: Position[];
  connected: Position[];
  chains: Position[][];
}

export interface KingSafetyAnalysis {
  white: KingSafetyFeatures;
  black: KingSafetyFeatures;
  score: number;
}

export interface KingSafetyFeatures {
  position: Position | null;
  pawnShield: number;
  openFiles: number;
  attackers: number;
  defenders: number;
  safetyScore: number;
}

export interface PieceActivityAnalysis {
  white: PieceFeatures;
  black: PieceFeatures;
  score: number;
}

export interface PieceFeatures {
  mobility: number;
  outposts: Position[];
  badPieces: string[];
  goodPieces: string[];
}

export interface CenterControlAnalysis {
  white: number;
  black: number;
  score: number;
  controlledSquares: Map<string, Color>;
}

// ============================================
// CONSTANTES
// ============================================

const PIECE_VALUES: Record<PieceType, number> = {
  [PieceType.PAWN]: 100,
  [PieceType.KNIGHT]: 320,
  [PieceType.BISHOP]: 330,
  [PieceType.ROOK]: 500,
  [PieceType.QUEEN]: 900,
  [PieceType.KING]: 0
};

// Bonificaciones posicionales para piezas (PST - Piece Square Tables)
const PAWN_PST = [
  [0,  0,  0,  0,  0,  0,  0,  0],
  [50, 50, 50, 50, 50, 50, 50, 50],
  [10, 10, 20, 30, 30, 20, 10, 10],
  [5,  5, 10, 25, 25, 10,  5,  5],
  [0,  0,  0, 20, 20,  0,  0,  0],
  [5, -5,-10,  0,  0,-10, -5,  5],
  [5, 10, 10,-20,-20, 10, 10,  5],
  [0,  0,  0,  0,  0,  0,  0,  0]
];

const KNIGHT_PST = [
  [-50,-40,-30,-30,-30,-30,-40,-50],
  [-40,-20,  0,  0,  0,  0,-20,-40],
  [-30,  0, 10, 15, 15, 10,  0,-30],
  [-30,  5, 15, 20, 20, 15,  5,-30],
  [-30,  0, 15, 20, 20, 15,  0,-30],
  [-30,  5, 10, 15, 15, 10,  5,-30],
  [-40,-20,  0,  5,  5,  0,-20,-40],
  [-50,-40,-30,-30,-30,-30,-40,-50]
];

const BISHOP_PST = [
  [-20,-10,-10,-10,-10,-10,-10,-20],
  [-10,  0,  0,  0,  0,  0,  0,-10],
  [-10,  0,  5, 10, 10,  5,  0,-10],
  [-10,  5,  5, 10, 10,  5,  5,-10],
  [-10,  0, 10, 10, 10, 10,  0,-10],
  [-10, 10, 10, 10, 10, 10, 10,-10],
  [-10,  5,  0,  0,  0,  0,  5,-10],
  [-20,-10,-10,-10,-10,-10,-10,-20]
];

const ROOK_PST = [
  [0,  0,  0,  0,  0,  0,  0,  0],
  [5, 10, 10, 10, 10, 10, 10,  5],
  [-5,  0,  0,  0,  0,  0,  0, -5],
  [-5,  0,  0,  0,  0,  0,  0, -5],
  [-5,  0,  0,  0,  0,  0,  0, -5],
  [-5,  0,  0,  0,  0,  0,  0, -5],
  [-5,  0,  0,  0,  0,  0,  0, -5],
  [0,  0,  0,  5,  5,  0,  0,  0]
];

const QUEEN_PST = [
  [-20,-10,-10, -5, -5,-10,-10,-20],
  [-10,  0,  0,  0,  0,  0,  0,-10],
  [-10,  0,  5,  5,  5,  5,  0,-10],
  [-5,  0,  5,  5,  5,  5,  0, -5],
  [0,  0,  5,  5,  5,  5,  0, -5],
  [-10,  5,  5,  5,  5,  5,  0,-10],
  [-10,  0,  5,  0,  0,  0,  0,-10],
  [-20,-10,-10, -5, -5,-10,-10,-20]
];

const KING_MIDDLEGAME_PST = [
  [-30,-40,-40,-50,-50,-40,-40,-30],
  [-30,-40,-40,-50,-50,-40,-40,-30],
  [-30,-40,-40,-50,-50,-40,-40,-30],
  [-30,-40,-40,-50,-50,-40,-40,-30],
  [-20,-30,-30,-40,-40,-30,-30,-20],
  [-10,-20,-20,-20,-20,-20,-20,-10],
  [20, 20,  0,  0,  0,  0, 20, 20],
  [20, 30, 10,  0,  0, 10, 30, 20]
];

const KING_ENDGAME_PST = [
  [-50,-40,-30,-20,-20,-30,-40,-50],
  [-30,-20,-10,  0,  0,-10,-20,-30],
  [-30,-10, 20, 30, 30, 20,-10,-30],
  [-30,-10, 30, 40, 40, 30,-10,-30],
  [-30,-10, 30, 40, 40, 30,-10,-30],
  [-30,-10, 20, 30, 30, 20,-10,-30],
  [-30,-30,  0,  0,  0,  0,-30,-30],
  [-50,-30,-30,-30,-30,-30,-30,-50]
];

const CENTER_SQUARES: Position[] = [
  { file: 3, rank: 3 }, { file: 3, rank: 4 },
  { file: 4, rank: 3 }, { file: 4, rank: 4 }
];

const EXTENDED_CENTER: Position[] = [
  { file: 2, rank: 2 }, { file: 2, rank: 3 }, { file: 2, rank: 4 }, { file: 2, rank: 5 },
  { file: 3, rank: 2 }, { file: 3, rank: 5 },
  { file: 4, rank: 2 }, { file: 4, rank: 5 },
  { file: 5, rank: 2 }, { file: 5, rank: 3 }, { file: 5, rank: 4 }, { file: 5, rank: 5 },
  ...CENTER_SQUARES
];

// ============================================
// CLASE: PositionalEvaluator
// ============================================

export class PositionalEvaluator {
  private board: QuantumBoard;
  private moveGenerator: MoveGenerator;
  private isEndgame: boolean = false;

  constructor(board: QuantumBoard) {
    this.board = board;
    this.moveGenerator = new MoveGenerator(board);
  }

  setBoard(board: QuantumBoard): void {
    this.board = board;
    this.moveGenerator.setBoard(board);
  }

  // ============================================
  // EVALUACIÓN COMPLETA
  // ============================================

  /**
   * Evalúa la posición completa
   */
  evaluate(perspective: Color = Color.WHITE): PositionalEvaluation {
    // Determinar fase del juego
    this.isEndgame = this.isEndgamePhase();

    // Calcular componentes
    const materialEval = this.evaluateMaterial();
    const pawnEval = this.evaluatePawnStructure();
    const centerEval = this.evaluateCenterControl();
    const kingEval = this.evaluateKingSafety();
    const activityEval = this.evaluatePieceActivity();
    const spaceEval = this.evaluateSpace();
    const coordEval = this.evaluateCoordination();

    // Combinar puntuaciones
    const total = 
      materialEval.advantage +
      pawnEval.score +
      centerEval.score +
      kingEval.score +
      activityEval.score +
      spaceEval +
      coordEval;

    // Ajustar perspectiva
    const finalScore = perspective === Color.WHITE ? total : -total;

    return {
      material: materialEval.advantage,
      pawnStructure: pawnEval.score,
      centerControl: centerEval.score,
      kingSafety: kingEval.score,
      pieceActivity: activityEval.score,
      space: spaceEval,
      coordination: coordEval,
      total: finalScore,
      breakdown: {
        material: materialEval,
        pawns: pawnEval,
        king: kingEval,
        pieces: activityEval,
        center: centerEval
      }
    };
  }

  // ============================================
  // EVALUACIÓN DE MATERIAL
  // ============================================

  private evaluateMaterial(): MaterialBreakdown {
    let white = 0;
    let black = 0;
    const imbalances: string[] = [];

    const whitePieces: Map<PieceType, number> = new Map();
    const blackPieces: Map<PieceType, number> = new Map();

    for (const piece of this.board.getAllActivePieces()) {
      const value = PIECE_VALUES[piece.type];
      
      // Ajustar por probabilidad en superposición
      let effectiveValue = value;
      if (piece.isSuperposed) {
        const avgProb = piece.positions.reduce((sum, p) => sum + piece.getProbability(p), 0) / piece.positions.length;
        effectiveValue = value * avgProb;
      }

      // Añadir valor posicional
      const pstValue = this.getPieceSquareValue(piece);
      effectiveValue += pstValue;

      if (piece.color === Color.WHITE) {
        white += effectiveValue;
        whitePieces.set(piece.type, (whitePieces.get(piece.type) || 0) + 1);
      } else {
        black += effectiveValue;
        blackPieces.set(piece.type, (blackPieces.get(piece.type) || 0) + 1);
      }
    }

    // Detectar desequilibrios
    const whiteBishops = whitePieces.get(PieceType.BISHOP) || 0;
    const blackBishops = blackPieces.get(PieceType.BISHOP) || 0;
    
    if (whiteBishops === 2 && blackBishops < 2) {
      imbalances.push('Blancas tienen la pareja de alfiles');
      white += 50;
    }
    if (blackBishops === 2 && whiteBishops < 2) {
      imbalances.push('Negras tienen la pareja de alfiles');
      black += 50;
    }

    return {
      white,
      black,
      advantage: white - black,
      imbalances
    };
  }

  private getPieceSquareValue(piece: QuantumPiece): number {
    if (piece.isSuperposed) return 0;
    
    const pos = piece.positions[0];
    const rank = piece.color === Color.WHITE ? pos.rank : 7 - pos.rank;
    const file = pos.file;

    switch (piece.type) {
      case PieceType.PAWN:
        return PAWN_PST[7 - rank][file];
      case PieceType.KNIGHT:
        return KNIGHT_PST[7 - rank][file];
      case PieceType.BISHOP:
        return BISHOP_PST[7 - rank][file];
      case PieceType.ROOK:
        return ROOK_PST[7 - rank][file];
      case PieceType.QUEEN:
        return QUEEN_PST[7 - rank][file];
      case PieceType.KING:
        return this.isEndgame 
          ? KING_ENDGAME_PST[7 - rank][file]
          : KING_MIDDLEGAME_PST[7 - rank][file];
      default:
        return 0;
    }
  }

  // ============================================
  // ESTRUCTURA DE PEONES
  // ============================================

  private evaluatePawnStructure(): PawnStructureAnalysis {
    const white = this.analyzePawns(Color.WHITE);
    const black = this.analyzePawns(Color.BLACK);

    let score = 0;

    // Penalizar peones doblados
    score -= white.doubled.length * 20;
    score += black.doubled.length * 20;

    // Penalizar peones aislados
    score -= white.isolated.length * 25;
    score += black.isolated.length * 25;

    // Penalizar peones retrasados
    score -= white.backward.length * 15;
    score += black.backward.length * 15;

    // Bonificar peones pasados
    for (const pos of white.passed) {
      score += 20 + pos.rank * 10; // Más avanzado = más valioso
    }
    for (const pos of black.passed) {
      score -= 20 + (7 - pos.rank) * 10;
    }

    // Bonificar peones conectados
    score += white.connected.length * 10;
    score -= black.connected.length * 10;

    return { white, black, score };
  }

  private analyzePawns(color: Color): PawnFeatures {
    const features: PawnFeatures = {
      doubled: [],
      isolated: [],
      backward: [],
      passed: [],
      connected: [],
      chains: []
    };

    const pawns = this.board.getPiecesByColor(color)
      .filter(p => p.type === PieceType.PAWN && !p.isSuperposed);

    const enemyColor = color === Color.WHITE ? Color.BLACK : Color.WHITE;
    const enemyPawns = this.board.getPiecesByColor(enemyColor)
      .filter(p => p.type === PieceType.PAWN && !p.isSuperposed);

    // Agrupar por columna
    const byFile: Map<number, Position[]> = new Map();
    for (const pawn of pawns) {
      const pos = pawn.positions[0];
      if (!byFile.has(pos.file)) {
        byFile.set(pos.file, []);
      }
      byFile.get(pos.file)!.push(pos);
    }

    // Detectar peones doblados
    for (const [file, positions] of byFile) {
      if (positions.length > 1) {
        features.doubled.push(...positions.slice(1));
      }
    }

    // Detectar peones aislados y pasados
    for (const pawn of pawns) {
      const pos = pawn.positions[0];
      const hasNeighbor = 
        byFile.has(pos.file - 1) || 
        byFile.has(pos.file + 1);

      if (!hasNeighbor) {
        features.isolated.push(pos);
      }

      // Verificar si es pasado
      const direction = color === Color.WHITE ? 1 : -1;
      let isPassed = true;

      for (const enemy of enemyPawns) {
        const ePos = enemy.positions[0];
        
        // Columna del peón o adyacentes
        if (Math.abs(ePos.file - pos.file) <= 1) {
          // Está delante
          if (color === Color.WHITE && ePos.rank > pos.rank) {
            isPassed = false;
            break;
          }
          if (color === Color.BLACK && ePos.rank < pos.rank) {
            isPassed = false;
            break;
          }
        }
      }

      if (isPassed) {
        features.passed.push(pos);
      }
    }

    // Detectar peones conectados
    for (const pawn of pawns) {
      const pos = pawn.positions[0];
      
      // Buscar peón diagonal
      const diagonals = [
        { file: pos.file - 1, rank: pos.rank + (color === Color.WHITE ? -1 : 1) },
        { file: pos.file + 1, rank: pos.rank + (color === Color.WHITE ? -1 : 1) }
      ];

      for (const diag of diagonals) {
        if (byFile.has(diag.file)) {
          const neighborPawns = byFile.get(diag.file)!;
          if (neighborPawns.some(p => p.rank === diag.rank)) {
            if (!features.connected.some(p => positionsEqual(p, pos))) {
              features.connected.push(pos);
            }
          }
        }
      }
    }

    return features;
  }

  // ============================================
  // CONTROL DEL CENTRO
  // ============================================

  private evaluateCenterControl(): CenterControlAnalysis {
    const controlledSquares = new Map<string, Color>();
    let white = 0;
    let black = 0;

    // Generar todos los movimientos
    const whiteMoves = this.moveGenerator.generateAllMoves(Color.WHITE, false);
    const blackMoves = this.moveGenerator.generateAllMoves(Color.BLACK, false);

    // Evaluar control del centro
    for (const square of CENTER_SQUARES) {
      const key = `${square.file},${square.rank}`;
      
      const whiteAttacks = whiteMoves.filter(m => 
        !Array.isArray(m.to) && positionsEqual(m.to, square)
      ).length;
      
      const blackAttacks = blackMoves.filter(m => 
        !Array.isArray(m.to) && positionsEqual(m.to, square)
      ).length;

      if (whiteAttacks > blackAttacks) {
        controlledSquares.set(key, Color.WHITE);
        white += 10 * (whiteAttacks - blackAttacks);
      } else if (blackAttacks > whiteAttacks) {
        controlledSquares.set(key, Color.BLACK);
        black += 10 * (blackAttacks - whiteAttacks);
      }
    }

    // Centro extendido (valor menor)
    for (const square of EXTENDED_CENTER) {
      if (CENTER_SQUARES.some(c => positionsEqual(c, square))) continue;
      
      const key = `${square.file},${square.rank}`;
      
      const whiteAttacks = whiteMoves.filter(m => 
        !Array.isArray(m.to) && positionsEqual(m.to, square)
      ).length;
      
      const blackAttacks = blackMoves.filter(m => 
        !Array.isArray(m.to) && positionsEqual(m.to, square)
      ).length;

      if (whiteAttacks > blackAttacks) {
        controlledSquares.set(key, Color.WHITE);
        white += 3;
      } else if (blackAttacks > whiteAttacks) {
        controlledSquares.set(key, Color.BLACK);
        black += 3;
      }
    }

    return {
      white,
      black,
      score: white - black,
      controlledSquares
    };
  }

  // ============================================
  // SEGURIDAD DEL REY
  // ============================================

  private evaluateKingSafety(): KingSafetyAnalysis {
    const white = this.analyzeKingSafety(Color.WHITE);
    const black = this.analyzeKingSafety(Color.BLACK);

    // En el final, la seguridad del rey importa menos
    const multiplier = this.isEndgame ? 0.3 : 1.0;

    return {
      white,
      black,
      score: (white.safetyScore - black.safetyScore) * multiplier
    };
  }

  private analyzeKingSafety(color: Color): KingSafetyFeatures {
    const king = this.board.getKing(color);
    
    if (!king || king.isSuperposed) {
      return {
        position: null,
        pawnShield: 0,
        openFiles: 0,
        attackers: 0,
        defenders: 0,
        safetyScore: 0
      };
    }

    const pos = king.positions[0];
    const enemyColor = color === Color.WHITE ? Color.BLACK : Color.WHITE;

    // Evaluar escudo de peones
    const pawnShield = this.evaluatePawnShield(color, pos);

    // Contar columnas abiertas cerca del rey
    const openFiles = this.countOpenFilesNearKing(pos);

    // Contar atacantes y defensores
    const attackers = this.countAttackersNearKing(pos, enemyColor);
    const defenders = this.countDefendersNearKing(pos, color);

    // Calcular puntuación de seguridad
    let safetyScore = 0;
    safetyScore += pawnShield * 10;
    safetyScore -= openFiles * 15;
    safetyScore -= attackers * 20;
    safetyScore += defenders * 5;

    // Penalizar rey en el centro durante el mediojuego
    if (!this.isEndgame) {
      const centerDistance = Math.max(
        Math.abs(pos.file - 3.5),
        Math.abs(pos.rank - (color === Color.WHITE ? 0 : 7))
      );
      safetyScore -= (3 - centerDistance) * 10;
    }

    return {
      position: pos,
      pawnShield,
      openFiles,
      attackers,
      defenders,
      safetyScore
    };
  }

  private evaluatePawnShield(color: Color, kingPos: Position): number {
    let shield = 0;
    const pawnRank = color === Color.WHITE ? kingPos.rank + 1 : kingPos.rank - 1;

    if (pawnRank < 0 || pawnRank > 7) return 0;

    for (let file = Math.max(0, kingPos.file - 1); file <= Math.min(7, kingPos.file + 1); file++) {
      const pawn = this.board.getPieceAt({ file, rank: pawnRank });
      if (pawn && pawn.type === PieceType.PAWN && pawn.color === color) {
        shield++;
      }
    }

    return shield;
  }

  private countOpenFilesNearKing(kingPos: Position): number {
    let openFiles = 0;

    for (let file = Math.max(0, kingPos.file - 1); file <= Math.min(7, kingPos.file + 1); file++) {
      let hasPawn = false;
      for (let rank = 0; rank < 8; rank++) {
        const piece = this.board.getPieceAt({ file, rank });
        if (piece && piece.type === PieceType.PAWN) {
          hasPawn = true;
          break;
        }
      }
      if (!hasPawn) openFiles++;
    }

    return openFiles;
  }

  private countAttackersNearKing(kingPos: Position, enemyColor: Color): number {
    const moves = this.moveGenerator.generateAllMoves(enemyColor, false);
    let attackers = 0;

    // Casillas alrededor del rey
    for (let df = -1; df <= 1; df++) {
      for (let dr = -1; dr <= 1; dr++) {
        const target = { file: kingPos.file + df, rank: kingPos.rank + dr };
        if (!isValidPosition(target)) continue;

        const attacking = moves.filter(m => 
          !Array.isArray(m.to) && positionsEqual(m.to, target)
        );
        attackers += attacking.length;
      }
    }

    return Math.min(attackers, 10); // Cap para evitar valores extremos
  }

  private countDefendersNearKing(kingPos: Position, color: Color): number {
    let defenders = 0;

    for (let df = -2; df <= 2; df++) {
      for (let dr = -2; dr <= 2; dr++) {
        const pos = { file: kingPos.file + df, rank: kingPos.rank + dr };
        if (!isValidPosition(pos)) continue;

        const piece = this.board.getPieceAt(pos);
        if (piece && piece.color === color && piece.type !== PieceType.KING) {
          defenders++;
        }
      }
    }

    return defenders;
  }

  // ============================================
  // ACTIVIDAD DE PIEZAS
  // ============================================

  private evaluatePieceActivity(): PieceActivityAnalysis {
    const white = this.analyzePieceActivity(Color.WHITE);
    const black = this.analyzePieceActivity(Color.BLACK);

    const mobilityScore = (white.mobility - black.mobility) * 2;
    const outpostScore = (white.outposts.length - black.outposts.length) * 15;
    const badPieceScore = (black.badPieces.length - white.badPieces.length) * 20;

    return {
      white,
      black,
      score: mobilityScore + outpostScore + badPieceScore
    };
  }

  private analyzePieceActivity(color: Color): PieceFeatures {
    const moves = this.moveGenerator.generateAllMoves(color, false);
    const mobility = moves.length;

    const outposts: Position[] = [];
    const badPieces: string[] = [];
    const goodPieces: string[] = [];

    const enemyColor = color === Color.WHITE ? Color.BLACK : Color.WHITE;

    for (const piece of this.board.getPiecesByColor(color)) {
      if (piece.type === PieceType.KING || piece.type === PieceType.PAWN) continue;
      if (piece.isSuperposed) continue;

      const pos = piece.positions[0];
      const pieceMoves = moves.filter(m => m.pieceId === piece.id);

      // Verificar si es un avanzado (outpost)
      if (piece.type === PieceType.KNIGHT || piece.type === PieceType.BISHOP) {
        const isAdvanced = color === Color.WHITE 
          ? pos.rank >= 4 
          : pos.rank <= 3;
        
        if (isAdvanced && !this.canBeAttackedByPawn(pos, enemyColor)) {
          outposts.push(pos);
          goodPieces.push(piece.id);
        }
      }

      // Detectar piezas mal ubicadas
      if (pieceMoves.length < 3) {
        badPieces.push(piece.id);
      } else if (pieceMoves.length > 8) {
        goodPieces.push(piece.id);
      }

      // Alfil malo (bloqueado por propios peones)
      if (piece.type === PieceType.BISHOP) {
        const bishopColor = (pos.file + pos.rank) % 2;
        let blockedByPawns = 0;

        for (const pawn of this.board.getPiecesByColor(color).filter(p => p.type === PieceType.PAWN)) {
          if (pawn.isSuperposed) continue;
          const pawnPos = pawn.positions[0];
          if ((pawnPos.file + pawnPos.rank) % 2 === bishopColor) {
            blockedByPawns++;
          }
        }

        if (blockedByPawns >= 4) {
          badPieces.push(piece.id);
        }
      }
    }

    return { mobility, outposts, badPieces, goodPieces };
  }

  private canBeAttackedByPawn(pos: Position, enemyColor: Color): boolean {
    const direction = enemyColor === Color.WHITE ? 1 : -1;
    
    for (const fileOffset of [-1, 1]) {
      for (let rankOffset = 1; rankOffset <= 4; rankOffset++) {
        const checkPos = {
          file: pos.file + fileOffset,
          rank: pos.rank + direction * rankOffset
        };
        
        if (!isValidPosition(checkPos)) continue;
        
        const piece = this.board.getPieceAt(checkPos);
        if (piece && piece.type === PieceType.PAWN && piece.color === enemyColor) {
          return true;
        }
      }
    }
    
    return false;
  }

  // ============================================
  // ESPACIO Y COORDINACIÓN
  // ============================================

  private evaluateSpace(): number {
    let whiteSpace = 0;
    let blackSpace = 0;

    // Contar casillas controladas en territorio enemigo
    const whiteMoves = this.moveGenerator.generateAllMoves(Color.WHITE, false);
    const blackMoves = this.moveGenerator.generateAllMoves(Color.BLACK, false);

    for (const move of whiteMoves) {
      if (Array.isArray(move.to)) continue;
      if (move.to.rank >= 4) {
        whiteSpace++;
      }
    }

    for (const move of blackMoves) {
      if (Array.isArray(move.to)) continue;
      if (move.to.rank <= 3) {
        blackSpace++;
      }
    }

    return (whiteSpace - blackSpace) * 0.5;
  }

  private evaluateCoordination(): number {
    let score = 0;

    // Evaluar coordinación de torres
    score += this.evaluateRookCoordination(Color.WHITE);
    score -= this.evaluateRookCoordination(Color.BLACK);

    // Evaluar coordinación alfil-caballo
    score += this.evaluateBishopKnightCoordination(Color.WHITE);
    score -= this.evaluateBishopKnightCoordination(Color.BLACK);

    return score;
  }

  private evaluateRookCoordination(color: Color): number {
    const rooks = this.board.getPiecesByColor(color)
      .filter(p => p.type === PieceType.ROOK && !p.isSuperposed);

    if (rooks.length < 2) return 0;

    const pos1 = rooks[0].positions[0];
    const pos2 = rooks[1].positions[0];

    // Torres conectadas (misma fila o columna sin piezas entre ellas)
    if (pos1.file === pos2.file || pos1.rank === pos2.rank) {
      return 20;
    }

    return 0;
  }

  private evaluateBishopKnightCoordination(color: Color): number {
    const bishops = this.board.getPiecesByColor(color)
      .filter(p => p.type === PieceType.BISHOP && !p.isSuperposed);
    const knights = this.board.getPiecesByColor(color)
      .filter(p => p.type === PieceType.KNIGHT && !p.isSuperposed);

    let score = 0;

    // Alfil y caballo cerca pueden coordinar bien
    for (const bishop of bishops) {
      for (const knight of knights) {
        const distance = Math.max(
          Math.abs(bishop.positions[0].file - knight.positions[0].file),
          Math.abs(bishop.positions[0].rank - knight.positions[0].rank)
        );

        if (distance <= 3) {
          score += 5;
        }
      }
    }

    return score;
  }

  // ============================================
  // UTILIDADES
  // ============================================

  private isEndgamePhase(): boolean {
    let totalMaterial = 0;

    for (const piece of this.board.getAllActivePieces()) {
      if (piece.type !== PieceType.KING && piece.type !== PieceType.PAWN) {
        totalMaterial += PIECE_VALUES[piece.type];
      }
    }

    // Consideramos final si hay menos de 2600 puntos de material (sin peones ni reyes)
    return totalMaterial < 2600;
  }

  /**
   * Genera reporte de evaluación
   */
  generateReport(eval_: PositionalEvaluation): string {
    const lines: string[] = [];
    
    lines.push('=== Evaluación Posicional ===\n');
    lines.push(`📊 Total: ${eval_.total > 0 ? '+' : ''}${(eval_.total / 100).toFixed(2)}`);
    lines.push('');
    lines.push('Desglose:');
    lines.push(`  Material:      ${this.formatScore(eval_.material)}`);
    lines.push(`  Peones:        ${this.formatScore(eval_.pawnStructure)}`);
    lines.push(`  Centro:        ${this.formatScore(eval_.centerControl)}`);
    lines.push(`  Seguridad Rey: ${this.formatScore(eval_.kingSafety)}`);
    lines.push(`  Actividad:     ${this.formatScore(eval_.pieceActivity)}`);
    lines.push(`  Espacio:       ${this.formatScore(eval_.space)}`);
    lines.push(`  Coordinación:  ${this.formatScore(eval_.coordination)}`);

    if (eval_.breakdown.material.imbalances.length > 0) {
      lines.push('\nDesequilibrios:');
      for (const imb of eval_.breakdown.material.imbalances) {
        lines.push(`  • ${imb}`);
      }
    }

    if (eval_.breakdown.pawns.white.passed.length > 0) {
      lines.push(`\nPeones pasados blancos: ${eval_.breakdown.pawns.white.passed.map(p => positionToNotation(p)).join(', ')}`);
    }
    if (eval_.breakdown.pawns.black.passed.length > 0) {
      lines.push(`Peones pasados negros: ${eval_.breakdown.pawns.black.passed.map(p => positionToNotation(p)).join(', ')}`);
    }

    return lines.join('\n');
  }

  private formatScore(score: number): string {
    const formatted = (score / 100).toFixed(2);
    return score >= 0 ? `+${formatted}` : formatted;
  }
}
