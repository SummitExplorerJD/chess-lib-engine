/**
 * Analizador de Partidas de Ajedrez Cuántico
 * 
 * Proporciona análisis táctico, estadísticas y evaluación de posiciones
 */

import {
  Color,
  PieceType,
  Position,
  Move,
  QuantumMoveType,
  positionToNotation,
  positionsEqual
} from './types';
import { QuantumBoard } from './quantum-board';
import { QuantumPiece } from './quantum-piece';
import { MoveGenerator, GeneratedMove } from './move-generator';
import { QuantumChessEngine, GameStatus } from './quantum-engine';
import { SerializedGame, SerializedMove } from './serialization';

// ============================================
// INTERFACES
// ============================================

/** Evaluación de una posición */
export interface PositionEvaluation {
  /** Puntuación numérica (+ ventaja blancas, - ventaja negras) */
  score: number;
  /** Evaluación en formato texto */
  evaluation: 'winning' | 'advantage' | 'slight_advantage' | 'equal' | 'slight_disadvantage' | 'disadvantage' | 'losing';
  /** Para quién es la evaluación */
  favoredSide: Color | 'equal';
  /** Desglose de la evaluación */
  breakdown: {
    material: number;
    position: number;
    mobility: number;
    kingSafety: number;
    pawnStructure: number;
    quantumAdvantage: number;
  };
}

/** Análisis de un movimiento */
export interface MoveAnalysis {
  move: GeneratedMove;
  /** Evaluación antes del movimiento */
  evalBefore: number;
  /** Evaluación después del movimiento */
  evalAfter: number;
  /** Cambio en evaluación */
  evalDelta: number;
  /** Clasificación del movimiento */
  classification: MoveClassification;
  /** Es el mejor movimiento? */
  isBestMove: boolean;
  /** Alternativas mejores */
  betterAlternatives: GeneratedMove[];
  /** Amenazas creadas */
  threats: Threat[];
  /** Tácticas involucradas */
  tactics: Tactic[];
}

/** Clasificación de calidad del movimiento */
export type MoveClassification = 
  | 'brilliant'    // !!  Movimiento excepcional
  | 'great'        // !   Muy buen movimiento
  | 'best'         // ✓   El mejor movimiento
  | 'good'         // ✓   Buen movimiento
  | 'book'         // 📖  Movimiento de apertura conocido
  | 'inaccuracy'   // ?!  Pequeño error
  | 'mistake'      // ?   Error
  | 'blunder'      // ??  Error grave
  | 'quantum_risk' // ⚛?  Riesgo cuántico (probabilidad)
  | 'quantum_brilliant'; // ⚛!! Jugada cuántica brillante

/** Amenaza detectada */
export interface Threat {
  type: ThreatType;
  attacker: string; // pieceId
  target: string;   // pieceId o posición
  severity: 'low' | 'medium' | 'high' | 'critical';
  description: string;
}

export type ThreatType = 
  | 'capture'           // Amenaza de captura
  | 'check'             // Amenaza de jaque
  | 'checkmate'         // Amenaza de mate
  | 'fork'              // Amenaza doble
  | 'pin'               // Clavada
  | 'skewer'            // Rayos X
  | 'discovery'         // Ataque descubierto
  | 'quantum_collapse'  // Amenaza de colapso cuántico
  | 'promotion';        // Amenaza de coronación

/** Táctica detectada */
export interface Tactic {
  type: TacticType;
  pieces: string[];
  description: string;
  score: number; // Valor de la táctica
}

export type TacticType =
  | 'fork'              // Ataque doble
  | 'pin'               // Clavada
  | 'skewer'            // Rayos X  
  | 'discovered_attack' // Ataque descubierto
  | 'double_check'      // Jaque doble
  | 'sacrifice'         // Sacrificio
  | 'deflection'        // Desviación
  | 'decoy'             // Atracción
  | 'clearance'         // Despeje
  | 'interference'      // Interferencia
  | 'x_ray'             // Rayos X
  | 'zwischenzug'       // Jugada intermedia
  | 'quantum_superposition'  // Superposición táctica
  | 'quantum_entanglement'   // Entrelazamiento táctico
  | 'quantum_interference';  // Interferencia cuántica

/** Estadísticas de la partida */
export interface GameStatistics {
  totalMoves: number;
  whiteMoves: number;
  blackMoves: number;
  captures: number;
  checks: number;
  castles: number;
  promotions: number;
  enPassants: number;
  // Estadísticas cuánticas
  quantumMoves: number;
  splits: number;
  entanglements: number;
  measurements: number;
  collapses: number;
  quantumCaptures: number;
  // Calidad de movimientos
  brilliantMoves: number;
  greatMoves: number;
  goodMoves: number;
  inaccuracies: number;
  mistakes: number;
  blunders: number;
  // Tiempos (si disponibles)
  averageMoveTime?: number;
  longestThink?: { move: number; time: number };
  // Ventaja
  maxAdvantageWhite: number;
  maxAdvantageBlack: number;
  leadChanges: number;
}

/** Fase de la partida */
export type GamePhase = 'opening' | 'middlegame' | 'endgame';

/** Reporte completo de análisis */
export interface AnalysisReport {
  summary: {
    result: string;
    winner?: Color;
    totalMoves: number;
    gamePhase: GamePhase;
    opening?: string;
    duration?: number;
  };
  evaluation: PositionEvaluation;
  statistics: GameStatistics;
  moveAnalysis: MoveAnalysis[];
  criticalMoments: CriticalMoment[];
  recommendations: string[];
  quantumInsights: QuantumInsight[];
}

/** Momento crítico de la partida */
export interface CriticalMoment {
  moveNumber: number;
  color: Color;
  move: SerializedMove;
  reason: string;
  evalSwing: number;
  wasTurningPoint: boolean;
}

/** Insights cuánticos */
export interface QuantumInsight {
  type: 'superposition_advantage' | 'entanglement_tactic' | 'collapse_timing' | 'probability_play' | 'quantum_trap';
  description: string;
  moveNumber?: number;
  impact: 'positive' | 'negative' | 'neutral';
}

// ============================================
// VALORES DE PIEZAS
// ============================================

const PIECE_VALUES: Record<PieceType, number> = {
  [PieceType.PAWN]: 100,
  [PieceType.KNIGHT]: 320,
  [PieceType.BISHOP]: 330,
  [PieceType.ROOK]: 500,
  [PieceType.QUEEN]: 900,
  [PieceType.KING]: 20000
};

// Tablas de posición para cada pieza (bonus por casilla)
const POSITION_TABLES: Record<PieceType, number[][]> = {
  [PieceType.PAWN]: [
    [0,  0,  0,  0,  0,  0,  0,  0],
    [50, 50, 50, 50, 50, 50, 50, 50],
    [10, 10, 20, 30, 30, 20, 10, 10],
    [5,  5, 10, 25, 25, 10,  5,  5],
    [0,  0,  0, 20, 20,  0,  0,  0],
    [5, -5,-10,  0,  0,-10, -5,  5],
    [5, 10, 10,-20,-20, 10, 10,  5],
    [0,  0,  0,  0,  0,  0,  0,  0]
  ],
  [PieceType.KNIGHT]: [
    [-50,-40,-30,-30,-30,-30,-40,-50],
    [-40,-20,  0,  0,  0,  0,-20,-40],
    [-30,  0, 10, 15, 15, 10,  0,-30],
    [-30,  5, 15, 20, 20, 15,  5,-30],
    [-30,  0, 15, 20, 20, 15,  0,-30],
    [-30,  5, 10, 15, 15, 10,  5,-30],
    [-40,-20,  0,  5,  5,  0,-20,-40],
    [-50,-40,-30,-30,-30,-30,-40,-50]
  ],
  [PieceType.BISHOP]: [
    [-20,-10,-10,-10,-10,-10,-10,-20],
    [-10,  0,  0,  0,  0,  0,  0,-10],
    [-10,  0,  5, 10, 10,  5,  0,-10],
    [-10,  5,  5, 10, 10,  5,  5,-10],
    [-10,  0, 10, 10, 10, 10,  0,-10],
    [-10, 10, 10, 10, 10, 10, 10,-10],
    [-10,  5,  0,  0,  0,  0,  5,-10],
    [-20,-10,-10,-10,-10,-10,-10,-20]
  ],
  [PieceType.ROOK]: [
    [0,  0,  0,  0,  0,  0,  0,  0],
    [5, 10, 10, 10, 10, 10, 10,  5],
    [-5,  0,  0,  0,  0,  0,  0, -5],
    [-5,  0,  0,  0,  0,  0,  0, -5],
    [-5,  0,  0,  0,  0,  0,  0, -5],
    [-5,  0,  0,  0,  0,  0,  0, -5],
    [-5,  0,  0,  0,  0,  0,  0, -5],
    [0,  0,  0,  5,  5,  0,  0,  0]
  ],
  [PieceType.QUEEN]: [
    [-20,-10,-10, -5, -5,-10,-10,-20],
    [-10,  0,  0,  0,  0,  0,  0,-10],
    [-10,  0,  5,  5,  5,  5,  0,-10],
    [-5,  0,  5,  5,  5,  5,  0, -5],
    [0,  0,  5,  5,  5,  5,  0, -5],
    [-10,  5,  5,  5,  5,  5,  0,-10],
    [-10,  0,  5,  0,  0,  0,  0,-10],
    [-20,-10,-10, -5, -5,-10,-10,-20]
  ],
  [PieceType.KING]: [
    [-30,-40,-40,-50,-50,-40,-40,-30],
    [-30,-40,-40,-50,-50,-40,-40,-30],
    [-30,-40,-40,-50,-50,-40,-40,-30],
    [-30,-40,-40,-50,-50,-40,-40,-30],
    [-20,-30,-30,-40,-40,-30,-30,-20],
    [-10,-20,-20,-20,-20,-20,-20,-10],
    [20, 20,  0,  0,  0,  0, 20, 20],
    [20, 30, 10,  0,  0, 10, 30, 20]
  ]
};

// Tabla del rey para finales
const KING_ENDGAME_TABLE = [
  [-50,-40,-30,-20,-20,-30,-40,-50],
  [-30,-20,-10,  0,  0,-10,-20,-30],
  [-30,-10, 20, 30, 30, 20,-10,-30],
  [-30,-10, 30, 40, 40, 30,-10,-30],
  [-30,-10, 30, 40, 40, 30,-10,-30],
  [-30,-10, 20, 30, 30, 20,-10,-30],
  [-30,-30,  0,  0,  0,  0,-30,-30],
  [-50,-30,-30,-30,-30,-30,-30,-50]
];

// ============================================
// CLASE PRINCIPAL: GameAnalyzer
// ============================================

export class GameAnalyzer {
  private board: QuantumBoard;
  private moveGenerator: MoveGenerator;

  constructor(board?: QuantumBoard) {
    this.board = board || new QuantumBoard();
    this.moveGenerator = new MoveGenerator(this.board);
  }

  /**
   * Establece el tablero a analizar
   */
  setBoard(board: QuantumBoard): void {
    this.board = board;
    this.moveGenerator = new MoveGenerator(board);
  }

  // ============================================
  // EVALUACIÓN DE POSICIÓN
  // ============================================

  /**
   * Evalúa la posición actual del tablero
   */
  evaluatePosition(currentTurn: Color = Color.WHITE): PositionEvaluation {
    const material = this.evaluateMaterial();
    const position = this.evaluatePositional();
    const mobility = this.evaluateMobility(currentTurn);
    const kingSafety = this.evaluateKingSafety();
    const pawnStructure = this.evaluatePawnStructure();
    const quantumAdvantage = this.evaluateQuantumState();

    const totalScore = material + position + mobility + kingSafety + pawnStructure + quantumAdvantage;
    
    // Normalizar score a centipawns
    const score = Math.round(totalScore);

    return {
      score,
      evaluation: this.scoreToEvaluation(score),
      favoredSide: score > 50 ? Color.WHITE : score < -50 ? Color.BLACK : 'equal',
      breakdown: {
        material,
        position,
        mobility,
        kingSafety,
        pawnStructure,
        quantumAdvantage
      }
    };
  }

  /**
   * Evalúa el material en el tablero
   */
  private evaluateMaterial(): number {
    let score = 0;

    for (const piece of this.board.getAllActivePieces()) {
      const value = PIECE_VALUES[piece.type];
      const multiplier = piece.color === Color.WHITE ? 1 : -1;
      
      // Para piezas en superposición, usar probabilidad promedio
      if (piece.isSuperposed) {
        const avgProb = piece.positions.reduce((sum, pos) => 
          sum + piece.getProbability(pos), 0) / piece.positions.length;
        score += value * multiplier * avgProb;
      } else {
        score += value * multiplier;
      }
    }

    return score;
  }

  /**
   * Evalúa la posición de las piezas
   */
  private evaluatePositional(): number {
    let score = 0;
    const phase = this.detectGamePhase();

    for (const piece of this.board.getAllActivePieces()) {
      if (piece.captured) continue;

      const table = piece.type === PieceType.KING && phase === 'endgame'
        ? KING_ENDGAME_TABLE
        : POSITION_TABLES[piece.type];

      for (const pos of piece.positions) {
        const prob = piece.getProbability(pos);
        const row = piece.color === Color.WHITE ? 7 - pos.rank : pos.rank;
        const col = pos.file;
        const posValue = table[row][col] * prob;
        
        score += piece.color === Color.WHITE ? posValue : -posValue;
      }
    }

    return score;
  }

  /**
   * Evalúa la movilidad (número de movimientos legales)
   */
  private evaluateMobility(currentTurn: Color): number {
    const whiteMoves = this.moveGenerator.generateAllMoves(Color.WHITE, false).length;
    const blackMoves = this.moveGenerator.generateAllMoves(Color.BLACK, false).length;
    
    // 10 centipawns por movimiento de diferencia
    return (whiteMoves - blackMoves) * 10;
  }

  /**
   * Evalúa la seguridad del rey
   */
  private evaluateKingSafety(): number {
    let score = 0;

    for (const color of [Color.WHITE, Color.BLACK]) {
      const king = this.board.getKing(color);
      if (!king) continue;

      const multiplier = color === Color.WHITE ? 1 : -1;
      let safety = 0;

      for (const pos of king.positions) {
        // Bonus por enroque realizado (rey en columnas f, g, b, c)
        if (pos.file === 6 || pos.file === 2) {
          safety += 30;
        }

        // Penalty por rey expuesto en el centro
        if (pos.file >= 3 && pos.file <= 4 && pos.rank >= 2 && pos.rank <= 5) {
          safety -= 50;
        }

        // Evaluar escudo de peones
        const pawnShieldValue = this.evaluatePawnShield(pos, color);
        safety += pawnShieldValue;
      }

      score += safety * multiplier;
    }

    return score;
  }

  /**
   * Evalúa el escudo de peones del rey
   */
  private evaluatePawnShield(kingPos: Position, color: Color): number {
    let shield = 0;
    const direction = color === Color.WHITE ? 1 : -1;

    // Verificar peones delante del rey
    for (let df = -1; df <= 1; df++) {
      const file = kingPos.file + df;
      const rank = kingPos.rank + direction;

      if (file >= 0 && file < 8 && rank >= 0 && rank < 8) {
        const pieces = this.board.getPiecesAt({ file, rank });
        const pawn = pieces.find(p => p.type === PieceType.PAWN && p.color === color);
        if (pawn) {
          shield += 10;
        }
      }
    }

    return shield;
  }

  /**
   * Evalúa la estructura de peones
   */
  private evaluatePawnStructure(): number {
    let score = 0;

    const whitePawns = this.board.getPiecesByColor(Color.WHITE)
      .filter(p => p.type === PieceType.PAWN);
    const blackPawns = this.board.getPiecesByColor(Color.BLACK)
      .filter(p => p.type === PieceType.PAWN);

    // Peones doblados (penalty)
    score -= this.countDoubledPawns(whitePawns) * 20;
    score += this.countDoubledPawns(blackPawns) * 20;

    // Peones aislados (penalty)
    score -= this.countIsolatedPawns(whitePawns) * 15;
    score += this.countIsolatedPawns(blackPawns) * 15;

    // Peones pasados (bonus)
    score += this.countPassedPawns(whitePawns, blackPawns) * 50;
    score -= this.countPassedPawns(blackPawns, whitePawns) * 50;

    return score;
  }

  private countDoubledPawns(pawns: QuantumPiece[]): number {
    const fileCount = new Map<number, number>();
    for (const pawn of pawns) {
      for (const pos of pawn.positions) {
        fileCount.set(pos.file, (fileCount.get(pos.file) || 0) + 1);
      }
    }
    return Array.from(fileCount.values()).filter(c => c > 1).length;
  }

  private countIsolatedPawns(pawns: QuantumPiece[]): number {
    const files = new Set<number>();
    for (const pawn of pawns) {
      for (const pos of pawn.positions) {
        files.add(pos.file);
      }
    }
    
    let isolated = 0;
    for (const file of files) {
      if (!files.has(file - 1) && !files.has(file + 1)) {
        isolated++;
      }
    }
    return isolated;
  }

  private countPassedPawns(friendlyPawns: QuantumPiece[], enemyPawns: QuantumPiece[]): number {
    let passed = 0;
    const color = friendlyPawns[0]?.color;
    if (!color) return 0;

    for (const pawn of friendlyPawns) {
      for (const pos of pawn.positions) {
        const isPassed = this.isPawnPassed(pos, color, enemyPawns);
        if (isPassed) passed++;
      }
    }
    return passed;
  }

  private isPawnPassed(pos: Position, color: Color, enemyPawns: QuantumPiece[]): boolean {
    const direction = color === Color.WHITE ? 1 : -1;
    const targetRank = color === Color.WHITE ? 7 : 0;

    for (const enemy of enemyPawns) {
      for (const enemyPos of enemy.positions) {
        // Verificar si hay peón enemigo en el camino o columnas adyacentes
        if (Math.abs(enemyPos.file - pos.file) <= 1) {
          if (color === Color.WHITE && enemyPos.rank > pos.rank) return false;
          if (color === Color.BLACK && enemyPos.rank < pos.rank) return false;
        }
      }
    }
    return true;
  }

  /**
   * Evalúa el estado cuántico
   */
  private evaluateQuantumState(): number {
    let score = 0;

    for (const piece of this.board.getAllActivePieces()) {
      const multiplier = piece.color === Color.WHITE ? 1 : -1;

      // Bonus por superposición (flexibilidad táctica)
      if (piece.isSuperposed) {
        score += 15 * multiplier * piece.positions.length;
      }

      // Bonus por entrelazamiento (coordinación)
      if (piece.isEntangled) {
        score += 10 * multiplier * piece.entangledPieces.length;
      }
    }

    return score;
  }

  /**
   * Detecta la fase del juego
   */
  detectGamePhase(): GamePhase {
    const pieces = this.board.getAllActivePieces();
    
    // Contar piezas mayores (sin rey ni peones)
    let majorPieces = 0;
    let minorPieces = 0;
    
    for (const piece of pieces) {
      if (piece.type === PieceType.QUEEN || piece.type === PieceType.ROOK) {
        majorPieces++;
      } else if (piece.type === PieceType.BISHOP || piece.type === PieceType.KNIGHT) {
        minorPieces++;
      }
    }

    const totalMajorMinor = majorPieces + minorPieces;

    if (totalMajorMinor >= 10) return 'opening';
    if (totalMajorMinor <= 4) return 'endgame';
    return 'middlegame';
  }

  private scoreToEvaluation(score: number): PositionEvaluation['evaluation'] {
    const absScore = Math.abs(score);
    if (absScore > 900) return score > 0 ? 'winning' : 'losing';
    if (absScore > 300) return score > 0 ? 'advantage' : 'disadvantage';
    if (absScore > 100) return score > 0 ? 'slight_advantage' : 'slight_disadvantage';
    return 'equal';
  }

  // ============================================
  // ANÁLISIS DE MOVIMIENTOS
  // ============================================

  /**
   * Analiza un movimiento específico
   */
  analyzeMove(move: GeneratedMove, engine: QuantumChessEngine): MoveAnalysis {
    const evalBefore = this.evaluatePosition(engine.getGameState().currentTurn).score;
    
    // Obtener todos los movimientos legales para comparar
    const allMoves = engine.getLegalMoves();
    
    // Encontrar el mejor movimiento teórico
    let bestMove = allMoves[0];
    let bestEval = -Infinity;
    
    // Clasificar movimiento
    const classification = this.classifyMove(move, allMoves, engine);
    
    // Detectar amenazas creadas
    const threats = this.detectThreats(move, engine);
    
    // Detectar tácticas
    const tactics = this.detectTactics(move, engine);

    return {
      move,
      evalBefore,
      evalAfter: evalBefore, // Se actualizaría después de ejecutar
      evalDelta: 0,
      classification,
      isBestMove: classification === 'best' || classification === 'brilliant',
      betterAlternatives: [],
      threats,
      tactics
    };
  }

  /**
   * Clasifica la calidad de un movimiento
   */
  private classifyMove(
    move: GeneratedMove, 
    allMoves: GeneratedMove[], 
    engine: QuantumChessEngine
  ): MoveClassification {
    // Movimiento cuántico
    if (move.isQuantum) {
      if (move.type === QuantumMoveType.SPLIT) {
        // Evaluar si el split crea amenazas múltiples
        return 'quantum_risk';
      }
      return 'good';
    }

    // Verificar si es captura de pieza mayor sin compensación
    if (move.capturedPieceId) {
      const captured = engine.getBoard().getPiece(move.capturedPieceId);
      const moving = engine.getBoard().getPiece(move.pieceId);
      if (captured && moving) {
        if (PIECE_VALUES[captured.type] > PIECE_VALUES[moving.type]) {
          return 'great';
        }
      }
    }

    // Jaque mate
    // ... (se determinaría después de ejecutar el movimiento)

    // Por defecto
    return 'good';
  }

  /**
   * Detecta amenazas creadas por un movimiento
   */
  private detectThreats(move: GeneratedMove, engine: QuantumChessEngine): Threat[] {
    const threats: Threat[] = [];
    const piece = engine.getBoard().getPiece(move.pieceId);
    if (!piece) return threats;

    const targetPos = Array.isArray(move.to) ? move.to[0] : move.to;
    const enemyColor = piece.color === Color.WHITE ? Color.BLACK : Color.WHITE;

    // Detectar amenazas de captura
    const enemyPieces = engine.getBoard().getPiecesByColor(enemyColor);
    for (const enemy of enemyPieces) {
      if (enemy.type === PieceType.KING) continue;
      
      for (const enemyPos of enemy.positions) {
        // Verificar si el movimiento amenaza esta pieza
        if (this.canAttack(targetPos, enemyPos, piece.type)) {
          threats.push({
            type: 'capture',
            attacker: move.pieceId,
            target: enemy.id,
            severity: this.getThreatSeverity(enemy.type),
            description: `${piece.type} amenaza capturar ${enemy.type} en ${positionToNotation(enemyPos)}`
          });
        }
      }
    }

    return threats;
  }

  private canAttack(from: Position, to: Position, pieceType: PieceType): boolean {
    const df = Math.abs(to.file - from.file);
    const dr = Math.abs(to.rank - from.rank);

    switch (pieceType) {
      case PieceType.KNIGHT:
        return (df === 2 && dr === 1) || (df === 1 && dr === 2);
      case PieceType.BISHOP:
        return df === dr;
      case PieceType.ROOK:
        return df === 0 || dr === 0;
      case PieceType.QUEEN:
        return df === dr || df === 0 || dr === 0;
      case PieceType.KING:
        return df <= 1 && dr <= 1;
      case PieceType.PAWN:
        return df === 1 && dr === 1;
      default:
        return false;
    }
  }

  private getThreatSeverity(pieceType: PieceType): Threat['severity'] {
    switch (pieceType) {
      case PieceType.QUEEN: return 'critical';
      case PieceType.ROOK: return 'high';
      case PieceType.BISHOP:
      case PieceType.KNIGHT: return 'medium';
      default: return 'low';
    }
  }

  /**
   * Detecta tácticas en el movimiento
   */
  private detectTactics(move: GeneratedMove, engine: QuantumChessEngine): Tactic[] {
    const tactics: Tactic[] = [];
    const piece = engine.getBoard().getPiece(move.pieceId);
    if (!piece) return tactics;

    // Detectar fork (ataque doble)
    const targetPos = Array.isArray(move.to) ? move.to[0] : move.to;
    const attackedPieces = this.findAttackedPieces(targetPos, piece, engine);
    
    if (attackedPieces.length >= 2) {
      tactics.push({
        type: 'fork',
        pieces: [move.pieceId, ...attackedPieces.map(p => p.id)],
        description: `${piece.type} ataca ${attackedPieces.map(p => p.type).join(' y ')}`,
        score: attackedPieces.reduce((sum, p) => sum + PIECE_VALUES[p.type], 0) / 2
      });
    }

    // Detectar tácticas cuánticas
    if (move.type === QuantumMoveType.SPLIT) {
      tactics.push({
        type: 'quantum_superposition',
        pieces: [move.pieceId],
        description: 'Pieza dividida en superposición para control múltiple',
        score: 50
      });
    }

    if (move.type === QuantumMoveType.ENTANGLE) {
      tactics.push({
        type: 'quantum_entanglement',
        pieces: [move.pieceId, move.entangledPieceId || ''],
        description: 'Piezas entrelazadas para coordinación cuántica',
        score: 30
      });
    }

    return tactics;
  }

  private findAttackedPieces(from: Position, attacker: QuantumPiece, engine: QuantumChessEngine): QuantumPiece[] {
    const attacked: QuantumPiece[] = [];
    const enemyColor = attacker.color === Color.WHITE ? Color.BLACK : Color.WHITE;
    
    for (const piece of engine.getBoard().getPiecesByColor(enemyColor)) {
      for (const pos of piece.positions) {
        if (this.canAttack(from, pos, attacker.type)) {
          attacked.push(piece);
          break;
        }
      }
    }
    
    return attacked;
  }

  // ============================================
  // ANÁLISIS DE PARTIDA COMPLETA
  // ============================================

  /**
   * Genera un reporte completo de análisis de una partida
   */
  analyzeGame(game: SerializedGame): AnalysisReport {
    const statistics = this.calculateStatistics(game);
    const criticalMoments = this.findCriticalMoments(game);
    const quantumInsights = this.generateQuantumInsights(game);
    const recommendations = this.generateRecommendations(game, statistics);

    return {
      summary: {
        result: game.result || '*',
        winner: game.result === '1-0' ? Color.WHITE : game.result === '0-1' ? Color.BLACK : undefined,
        totalMoves: game.moves.length,
        gamePhase: this.detectGamePhase(),
        opening: this.detectOpening(game.moves)
      },
      evaluation: this.evaluatePosition(),
      statistics,
      moveAnalysis: [], // Se llenaría con análisis detallado
      criticalMoments,
      recommendations,
      quantumInsights
    };
  }

  /**
   * Calcula estadísticas de la partida
   */
  calculateStatistics(game: SerializedGame): GameStatistics {
    const stats: GameStatistics = {
      totalMoves: game.moves.length,
      whiteMoves: game.moves.filter(m => m.color === Color.WHITE).length,
      blackMoves: game.moves.filter(m => m.color === Color.BLACK).length,
      captures: game.moves.filter(m => m.capturedPieceId).length,
      checks: game.moves.filter(m => m.isCheck).length,
      castles: game.moves.filter(m => m.isCastling).length,
      promotions: game.moves.filter(m => m.isPromotion).length,
      enPassants: game.moves.filter(m => m.isEnPassant).length,
      // Cuánticas
      quantumMoves: game.moves.filter(m => m.isQuantum).length,
      splits: game.moves.filter(m => m.type === QuantumMoveType.SPLIT).length,
      entanglements: game.moves.filter(m => m.type === QuantumMoveType.ENTANGLE).length,
      measurements: game.moves.filter(m => m.type === QuantumMoveType.MEASURE).length,
      collapses: game.collapses.length,
      quantumCaptures: game.moves.filter(m => m.type === QuantumMoveType.QUANTUM_CAPTURE).length,
      // Calidad (valores de ejemplo)
      brilliantMoves: 0,
      greatMoves: 0,
      goodMoves: game.moves.length,
      inaccuracies: 0,
      mistakes: 0,
      blunders: 0,
      // Ventaja
      maxAdvantageWhite: 0,
      maxAdvantageBlack: 0,
      leadChanges: 0
    };

    return stats;
  }

  /**
   * Encuentra momentos críticos de la partida
   */
  private findCriticalMoments(game: SerializedGame): CriticalMoment[] {
    const moments: CriticalMoment[] = [];

    for (let i = 0; i < game.moves.length; i++) {
      const move = game.moves[i];
      
      // Capturas importantes
      if (move.capturedPieceId) {
        moments.push({
          moveNumber: move.moveNumber,
          color: move.color,
          move,
          reason: 'Captura de pieza',
          evalSwing: 0,
          wasTurningPoint: false
        });
      }

      // Colapsos cuánticos
      if (move.collapseResult) {
        moments.push({
          moveNumber: move.moveNumber,
          color: move.color,
          move,
          reason: 'Colapso cuántico - resultado probabilístico',
          evalSwing: 0,
          wasTurningPoint: true
        });
      }

      // Promociones
      if (move.isPromotion) {
        moments.push({
          moveNumber: move.moveNumber,
          color: move.color,
          move,
          reason: `Promoción a ${move.promotionPiece}`,
          evalSwing: PIECE_VALUES[move.promotionPiece || PieceType.QUEEN] - PIECE_VALUES[PieceType.PAWN],
          wasTurningPoint: true
        });
      }
    }

    return moments;
  }

  /**
   * Genera insights sobre las jugadas cuánticas
   */
  private generateQuantumInsights(game: SerializedGame): QuantumInsight[] {
    const insights: QuantumInsight[] = [];

    // Analizar uso de superposición
    const splitMoves = game.moves.filter(m => m.type === QuantumMoveType.SPLIT);
    if (splitMoves.length > 0) {
      insights.push({
        type: 'superposition_advantage',
        description: `Se utilizaron ${splitMoves.length} divisiones cuánticas para crear amenazas múltiples`,
        impact: 'positive'
      });
    }

    // Analizar entrelazamientos
    const entangleMoves = game.moves.filter(m => m.type === QuantumMoveType.ENTANGLE);
    if (entangleMoves.length > 0) {
      insights.push({
        type: 'entanglement_tactic',
        description: `${entangleMoves.length} entrelazamientos creados para coordinación de piezas`,
        impact: 'positive'
      });
    }

    // Analizar colapsos
    if (game.collapses.length > 0) {
      const favorableCollapses = game.collapses.filter(c => c.probability > 0.5);
      insights.push({
        type: 'collapse_timing',
        description: `${game.collapses.length} colapsos cuánticos, ${favorableCollapses.length} con probabilidad favorable`,
        impact: favorableCollapses.length > game.collapses.length / 2 ? 'positive' : 'negative'
      });
    }

    return insights;
  }

  /**
   * Genera recomendaciones basadas en el análisis
   */
  private generateRecommendations(game: SerializedGame, stats: GameStatistics): string[] {
    const recommendations: string[] = [];

    // Recomendaciones sobre uso cuántico
    if (stats.quantumMoves === 0 && game.config.allowSplit) {
      recommendations.push('💡 No se utilizaron movimientos cuánticos. Considera usar SPLIT para crear amenazas en múltiples posiciones.');
    }

    if (stats.splits > 5 && stats.collapses > stats.splits) {
      recommendations.push('⚠️ Muchos colapsos prematuros. Intenta mantener superposiciones por más tiempo para mayor flexibilidad.');
    }

    if (stats.entanglements === 0 && game.config.allowEntangle) {
      recommendations.push('💡 No se usó entrelazamiento. Coordinar piezas mediante ENTANGLE puede crear combinaciones poderosas.');
    }

    // Recomendaciones generales
    if (stats.blunders > 0) {
      recommendations.push(`⚠️ Se cometieron ${stats.blunders} errores graves. Revisa las posiciones antes de mover.`);
    }

    if (stats.castles === 0 && stats.totalMoves > 10) {
      recommendations.push('💡 Considera enrocar temprano para proteger al rey.');
    }

    return recommendations;
  }

  /**
   * Detecta la apertura jugada
   */
  private detectOpening(moves: SerializedMove[]): string | undefined {
    if (moves.length < 2) return undefined;

    // Base de datos simplificada de aperturas
    const openings: Record<string, string> = {
      'e4 e5': 'Apertura Abierta',
      'e4 e5 Nf3 Nc6': 'Apertura Italiana/Española',
      'e4 e5 Nf3 Nc6 Bc4': 'Apertura Italiana',
      'e4 e5 Nf3 Nc6 Bb5': 'Apertura Española (Ruy López)',
      'e4 c5': 'Defensa Siciliana',
      'e4 e6': 'Defensa Francesa',
      'e4 c6': 'Defensa Caro-Kann',
      'd4 d5': 'Apertura Cerrada',
      'd4 Nf6': 'Defensa India',
      'd4 Nf6 c4': 'Gambito de Dama',
      'Nf3': 'Apertura Reti',
      'c4': 'Apertura Inglesa'
    };

    // Construir secuencia de movimientos
    let sequence = '';
    for (let i = 0; i < Math.min(moves.length, 6); i++) {
      const notation = moves[i].notation
        .replace(/[+#!?]/g, '')
        .replace(/^[pP]/, '');
      sequence += (i > 0 ? ' ' : '') + notation;
      
      // Buscar coincidencia más larga
      for (const [pattern, name] of Object.entries(openings)) {
        if (sequence.startsWith(pattern) || pattern.startsWith(sequence)) {
          return name;
        }
      }
    }

    return 'Apertura no clasificada';
  }

  // ============================================
  // UTILIDADES PÚBLICAS
  // ============================================

  /**
   * Obtiene el valor de una pieza
   */
  static getPieceValue(type: PieceType): number {
    return PIECE_VALUES[type];
  }

  /**
   * Formatea la evaluación como string
   */
  static formatEvaluation(score: number): string {
    if (Math.abs(score) > 10000) {
      return score > 0 ? 'M+' : 'M-';
    }
    const pawns = score / 100;
    return (pawns >= 0 ? '+' : '') + pawns.toFixed(2);
  }

  /**
   * Obtiene símbolo de clasificación
   */
  static getClassificationSymbol(classification: MoveClassification): string {
    const symbols: Record<MoveClassification, string> = {
      'brilliant': '!!',
      'great': '!',
      'best': '✓',
      'good': '',
      'book': '📖',
      'inaccuracy': '?!',
      'mistake': '?',
      'blunder': '??',
      'quantum_risk': '⚛?',
      'quantum_brilliant': '⚛!!'
    };
    return symbols[classification] || '';
  }
}

// ============================================
// FUNCIONES DE CONVENIENCIA
// ============================================

/**
 * Crea un analizador para un motor existente
 */
export function createAnalyzer(engine: QuantumChessEngine): GameAnalyzer {
  return new GameAnalyzer(engine.getBoard());
}

/**
 * Analiza rápidamente una posición
 */
export function quickEvaluate(engine: QuantumChessEngine): PositionEvaluation {
  const analyzer = new GameAnalyzer(engine.getBoard());
  return analyzer.evaluatePosition(engine.getGameState().currentTurn);
}

/**
 * Formatea puntuación para mostrar
 */
export function formatScore(score: number): string {
  return GameAnalyzer.formatEvaluation(score);
}
