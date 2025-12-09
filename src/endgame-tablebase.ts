/**
 * Tablas de Finales (Endgame Tablebases)
 * 
 * Implementa evaluación precisa de finales conocidos:
 * - K vs K (tablas)
 * - K+Q vs K
 * - K+R vs K
 * - K+B+B vs K
 * - K+B+N vs K
 * - K+P vs K
 * - Finales de peones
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

// ============================================
// INTERFACES
// ============================================

export interface EndgameResult {
  type: EndgameType;
  result: 'win' | 'loss' | 'draw';
  movesToMate?: number;
  bestMove?: string;
  evaluation: number;
  description: string;
}

export enum EndgameType {
  KK = 'K_vs_K',
  KQK = 'KQ_vs_K',
  KRK = 'KR_vs_K',
  KBBK = 'KBB_vs_K',
  KBNK = 'KBN_vs_K',
  KPK = 'KP_vs_K',
  KQKR = 'KQ_vs_KR',
  KRKB = 'KR_vs_KB',
  KRKN = 'KR_vs_KN',
  KPPK = 'KPP_vs_K',
  KPKP = 'KP_vs_KP',
  KRPKR = 'KRP_vs_KR',
  UNKNOWN = 'unknown'
}

export interface MaterialSignature {
  white: Map<PieceType, number>;
  black: Map<PieceType, number>;
}

export interface KingDistance {
  fileDistance: number;
  rankDistance: number;
  chebyshev: number; // Máximo de file y rank
  manhattan: number; // Suma de file y rank
}

// ============================================
// CLASE: EndgameTablebase
// ============================================

export class EndgameTablebase {
  private board: QuantumBoard;

  constructor(board: QuantumBoard) {
    this.board = board;
  }

  setBoard(board: QuantumBoard): void {
    this.board = board;
  }

  // ============================================
  // IDENTIFICACIÓN DE FINAL
  // ============================================

  /**
   * Identifica el tipo de final
   */
  identifyEndgame(): EndgameType {
    const material = this.countMaterial();
    
    const whiteTotal = this.getTotalPieces(material.white);
    const blackTotal = this.getTotalPieces(material.black);

    // K vs K
    if (whiteTotal === 1 && blackTotal === 1) {
      return EndgameType.KK;
    }

    // K+Q vs K
    if (this.matchesMaterial(material, { Q: 1 }, {})) {
      return EndgameType.KQK;
    }
    if (this.matchesMaterial(material, {}, { Q: 1 })) {
      return EndgameType.KQK;
    }

    // K+R vs K
    if (this.matchesMaterial(material, { R: 1 }, {})) {
      return EndgameType.KRK;
    }
    if (this.matchesMaterial(material, {}, { R: 1 })) {
      return EndgameType.KRK;
    }

    // K+B+B vs K
    if (this.matchesMaterial(material, { B: 2 }, {})) {
      return EndgameType.KBBK;
    }
    if (this.matchesMaterial(material, {}, { B: 2 })) {
      return EndgameType.KBBK;
    }

    // K+B+N vs K
    if (this.matchesMaterial(material, { B: 1, N: 1 }, {})) {
      return EndgameType.KBNK;
    }
    if (this.matchesMaterial(material, {}, { B: 1, N: 1 })) {
      return EndgameType.KBNK;
    }

    // K+P vs K
    if (this.matchesMaterial(material, { P: 1 }, {})) {
      return EndgameType.KPK;
    }
    if (this.matchesMaterial(material, {}, { P: 1 })) {
      return EndgameType.KPK;
    }

    // K+Q vs K+R
    if (this.matchesMaterial(material, { Q: 1 }, { R: 1 })) {
      return EndgameType.KQKR;
    }
    if (this.matchesMaterial(material, { R: 1 }, { Q: 1 })) {
      return EndgameType.KQKR;
    }

    // K+R vs K+B
    if (this.matchesMaterial(material, { R: 1 }, { B: 1 })) {
      return EndgameType.KRKB;
    }
    if (this.matchesMaterial(material, { B: 1 }, { R: 1 })) {
      return EndgameType.KRKB;
    }

    // K+R vs K+N
    if (this.matchesMaterial(material, { R: 1 }, { N: 1 })) {
      return EndgameType.KRKN;
    }
    if (this.matchesMaterial(material, { N: 1 }, { R: 1 })) {
      return EndgameType.KRKN;
    }

    // K+P+P vs K
    if (this.matchesMaterial(material, { P: 2 }, {})) {
      return EndgameType.KPPK;
    }
    if (this.matchesMaterial(material, {}, { P: 2 })) {
      return EndgameType.KPPK;
    }

    // K+P vs K+P
    if (this.matchesMaterial(material, { P: 1 }, { P: 1 })) {
      return EndgameType.KPKP;
    }

    return EndgameType.UNKNOWN;
  }

  // ============================================
  // EVALUACIÓN DE FINALES
  // ============================================

  /**
   * Evalúa el final actual
   */
  evaluate(perspective: Color): EndgameResult {
    const type = this.identifyEndgame();
    
    switch (type) {
      case EndgameType.KK:
        return this.evaluateKK();
      case EndgameType.KQK:
        return this.evaluateKQK(perspective);
      case EndgameType.KRK:
        return this.evaluateKRK(perspective);
      case EndgameType.KBBK:
        return this.evaluateKBBK(perspective);
      case EndgameType.KBNK:
        return this.evaluateKBNK(perspective);
      case EndgameType.KPK:
        return this.evaluateKPK(perspective);
      case EndgameType.KQKR:
        return this.evaluateKQKR(perspective);
      case EndgameType.KRKB:
      case EndgameType.KRKN:
        return this.evaluateKRKMinor(perspective);
      default:
        return this.evaluateGeneric(perspective);
    }
  }

  /**
   * K vs K - Tablas
   */
  private evaluateKK(): EndgameResult {
    return {
      type: EndgameType.KK,
      result: 'draw',
      evaluation: 0,
      description: 'Rey vs Rey - Tablas por material insuficiente'
    };
  }

  /**
   * K+Q vs K - Victoria para el lado con dama
   */
  private evaluateKQK(perspective: Color): EndgameResult {
    const material = this.countMaterial();
    const hasQueen = (material.white.get(PieceType.QUEEN) || 0) > 0;
    const strongSide = hasQueen ? Color.WHITE : Color.BLACK;
    
    const whiteKing = this.board.getKing(Color.WHITE)!;
    const blackKing = this.board.getKing(Color.BLACK)!;
    
    const weakKingPos = strongSide === Color.WHITE 
      ? blackKing.positions[0] 
      : whiteKing.positions[0];
    
    // Evaluar qué tan cerca está el rey débil del borde
    const distanceFromCenter = this.distanceFromCenter(weakKingPos);
    const distanceFromCorner = this.distanceFromCorner(weakKingPos);
    
    // Mate típico en 10-15 movimientos
    const movesToMate = Math.max(5, 15 - distanceFromCenter * 2);
    
    const isWinning = perspective === strongSide;
    
    return {
      type: EndgameType.KQK,
      result: isWinning ? 'win' : 'loss',
      movesToMate: isWinning ? movesToMate : undefined,
      evaluation: isWinning ? 900 + distanceFromCenter * 10 : -900 - distanceFromCenter * 10,
      description: `K+Q vs K - ${isWinning ? 'Victoria' : 'Derrota'} en ~${movesToMate} movimientos`,
      bestMove: this.suggestKQKMove(strongSide, weakKingPos)
    };
  }

  /**
   * K+R vs K - Victoria para el lado con torre
   */
  private evaluateKRK(perspective: Color): EndgameResult {
    const material = this.countMaterial();
    const hasRook = (material.white.get(PieceType.ROOK) || 0) > 0;
    const strongSide = hasRook ? Color.WHITE : Color.BLACK;
    
    const whiteKing = this.board.getKing(Color.WHITE)!;
    const blackKing = this.board.getKing(Color.BLACK)!;
    
    const weakKingPos = strongSide === Color.WHITE 
      ? blackKing.positions[0] 
      : whiteKing.positions[0];
    
    const distanceFromEdge = this.distanceFromEdge(weakKingPos);
    const movesToMate = Math.max(10, 20 - distanceFromEdge * 3);
    
    const isWinning = perspective === strongSide;
    
    return {
      type: EndgameType.KRK,
      result: isWinning ? 'win' : 'loss',
      movesToMate: isWinning ? movesToMate : undefined,
      evaluation: isWinning ? 500 + (7 - distanceFromEdge) * 10 : -500 - (7 - distanceFromEdge) * 10,
      description: `K+R vs K - ${isWinning ? 'Victoria' : 'Derrota'} en ~${movesToMate} movimientos`
    };
  }

  /**
   * K+B+B vs K - Victoria (si alfiles en casillas opuestas)
   */
  private evaluateKBBK(perspective: Color): EndgameResult {
    const material = this.countMaterial();
    const hasBishops = (material.white.get(PieceType.BISHOP) || 0) >= 2;
    const strongSide = hasBishops ? Color.WHITE : Color.BLACK;
    
    // Verificar si los alfiles están en casillas de diferente color
    const bishops = this.board.getPiecesByColor(strongSide)
      .filter(p => p.type === PieceType.BISHOP);
    
    if (bishops.length < 2) {
      return {
        type: EndgameType.KBBK,
        result: 'draw',
        evaluation: 0,
        description: 'K+B+B vs K - Tablas (alfiles insuficientes)'
      };
    }

    const bishop1Color = this.getSquareColor(bishops[0].positions[0]);
    const bishop2Color = this.getSquareColor(bishops[1].positions[0]);
    
    if (bishop1Color === bishop2Color) {
      return {
        type: EndgameType.KBBK,
        result: 'draw',
        evaluation: 0,
        description: 'K+B+B vs K - Tablas (alfiles del mismo color)'
      };
    }

    const isWinning = perspective === strongSide;
    
    return {
      type: EndgameType.KBBK,
      result: isWinning ? 'win' : 'loss',
      movesToMate: 20,
      evaluation: isWinning ? 600 : -600,
      description: `K+B+B vs K - ${isWinning ? 'Victoria' : 'Derrota'} en ~20 movimientos`
    };
  }

  /**
   * K+B+N vs K - Victoria difícil
   */
  private evaluateKBNK(perspective: Color): EndgameResult {
    const material = this.countMaterial();
    const hasBN = ((material.white.get(PieceType.BISHOP) || 0) >= 1 && 
                   (material.white.get(PieceType.KNIGHT) || 0) >= 1);
    const strongSide = hasBN ? Color.WHITE : Color.BLACK;
    
    const whiteKing = this.board.getKing(Color.WHITE)!;
    const blackKing = this.board.getKing(Color.BLACK)!;
    
    const weakKingPos = strongSide === Color.WHITE 
      ? blackKing.positions[0] 
      : whiteKing.positions[0];
    
    // K+B+N solo puede dar mate en esquinas del color del alfil
    const bishops = this.board.getPiecesByColor(strongSide)
      .filter(p => p.type === PieceType.BISHOP);
    
    const bishopColor = bishops.length > 0 ? this.getSquareColor(bishops[0].positions[0]) : 'light';
    const targetCorners = bishopColor === 'light' 
      ? [{ file: 0, rank: 7 }, { file: 7, rank: 0 }]
      : [{ file: 0, rank: 0 }, { file: 7, rank: 7 }];
    
    const distToCorner = Math.min(
      ...targetCorners.map(c => 
        Math.max(Math.abs(weakKingPos.file - c.file), Math.abs(weakKingPos.rank - c.rank))
      )
    );
    
    const isWinning = perspective === strongSide;
    
    return {
      type: EndgameType.KBNK,
      result: isWinning ? 'win' : 'loss',
      movesToMate: 33, // Máximo teórico
      evaluation: isWinning ? 550 + (7 - distToCorner) * 20 : -550 - (7 - distToCorner) * 20,
      description: `K+B+N vs K - ${isWinning ? 'Victoria' : 'Derrota'} (mate difícil en esquina ${bishopColor})`
    };
  }

  /**
   * K+P vs K - Depende de la posición
   */
  private evaluateKPK(perspective: Color): EndgameResult {
    const material = this.countMaterial();
    const hasPawn = (material.white.get(PieceType.PAWN) || 0) > 0;
    const strongSide = hasPawn ? Color.WHITE : Color.BLACK;
    
    const pawn = this.board.getPiecesByColor(strongSide)
      .find(p => p.type === PieceType.PAWN);
    
    if (!pawn) {
      return {
        type: EndgameType.KPK,
        result: 'draw',
        evaluation: 0,
        description: 'K+P vs K - Error: peón no encontrado'
      };
    }

    const pawnPos = pawn.positions[0];
    const strongKing = this.board.getKing(strongSide)!;
    const weakKing = this.board.getKing(strongSide === Color.WHITE ? Color.BLACK : Color.WHITE)!;
    
    // Evaluar si el peón puede coronar
    const promotionRank = strongSide === Color.WHITE ? 7 : 0;
    const pawnAdvance = strongSide === Color.WHITE ? promotionRank - pawnPos.rank : pawnPos.rank;
    
    // Regla del cuadrado: ¿puede el rey débil alcanzar el peón?
    const squareSize = 7 - pawnAdvance;
    const weakKingDistance = Math.max(
      Math.abs(weakKing.positions[0].file - pawnPos.file),
      Math.abs(weakKing.positions[0].rank - (strongSide === Color.WHITE ? 7 : 0))
    );
    
    const canCatch = weakKingDistance <= squareSize;
    
    // Oposición del rey
    const kingsDistance = this.getKingDistance(strongKing.positions[0], weakKing.positions[0]);
    const hasOpposition = kingsDistance.fileDistance === 0 && kingsDistance.rankDistance === 2;
    
    // Peones de torre son especiales (pueden ser tablas)
    const isRookPawn = pawnPos.file === 0 || pawnPos.file === 7;
    
    let result: 'win' | 'loss' | 'draw';
    let evaluation: number;
    
    if (isRookPawn && canCatch) {
      result = 'draw';
      evaluation = 0;
    } else if (!canCatch || (hasOpposition && strongSide === perspective)) {
      result = perspective === strongSide ? 'win' : 'loss';
      evaluation = perspective === strongSide ? 100 + pawnAdvance * 20 : -100 - pawnAdvance * 20;
    } else {
      result = 'draw';
      evaluation = perspective === strongSide ? 30 : -30;
    }
    
    return {
      type: EndgameType.KPK,
      result,
      evaluation,
      description: `K+P vs K - ${result === 'draw' ? 'Tablas' : (result === 'win' ? 'Victoria' : 'Derrota')} (peón en columna ${String.fromCharCode(97 + pawnPos.file)})`
    };
  }

  /**
   * K+Q vs K+R - Victoria para la dama (generalmente)
   */
  private evaluateKQKR(perspective: Color): EndgameResult {
    const material = this.countMaterial();
    const hasQueen = (material.white.get(PieceType.QUEEN) || 0) > 0;
    const strongSide = hasQueen ? Color.WHITE : Color.BLACK;
    
    const isWinning = perspective === strongSide;
    
    return {
      type: EndgameType.KQKR,
      result: isWinning ? 'win' : 'loss',
      movesToMate: 30,
      evaluation: isWinning ? 400 : -400,
      description: `K+Q vs K+R - ${isWinning ? 'Victoria' : 'Derrota'} (técnico)`
    };
  }

  /**
   * K+R vs K+B/N - Generalmente tablas
   */
  private evaluateKRKMinor(perspective: Color): EndgameResult {
    return {
      type: EndgameType.KRKB,
      result: 'draw',
      evaluation: 0,
      description: 'K+R vs K+pieza menor - Tablas teóricas (con juego correcto)'
    };
  }

  /**
   * Evaluación genérica para finales no conocidos
   */
  private evaluateGeneric(perspective: Color): EndgameResult {
    const material = this.countMaterial();
    const whiteValue = this.getMaterialValue(material.white);
    const blackValue = this.getMaterialValue(material.black);
    
    const advantage = whiteValue - blackValue;
    const evaluation = perspective === Color.WHITE ? advantage : -advantage;
    
    let result: 'win' | 'loss' | 'draw';
    if (Math.abs(advantage) < 100) {
      result = 'draw';
    } else {
      result = evaluation > 0 ? 'win' : 'loss';
    }
    
    return {
      type: EndgameType.UNKNOWN,
      result,
      evaluation,
      description: `Final no catalogado - Ventaja: ${advantage > 0 ? '+' : ''}${(advantage / 100).toFixed(1)} puntos`
    };
  }

  // ============================================
  // SUGERENCIAS DE MOVIMIENTOS
  // ============================================

  private suggestKQKMove(strongSide: Color, weakKingPos: Position): string {
    // En K+Q vs K, el objetivo es:
    // 1. Restringir al rey enemigo hacia el borde
    // 2. Acercar el rey propio para apoyar el mate
    
    const edge = this.getNearestEdge(weakKingPos);
    return `Restringir rey hacia ${edge}`;
  }

  // ============================================
  // UTILIDADES
  // ============================================

  private countMaterial(): MaterialSignature {
    const material: MaterialSignature = {
      white: new Map(),
      black: new Map()
    };

    for (const type of Object.values(PieceType)) {
      material.white.set(type, 0);
      material.black.set(type, 0);
    }

    for (const piece of this.board.getAllActivePieces()) {
      if (!piece.isSuperposed || piece.positions.some(p => piece.getProbability(p) > 0.5)) {
        const count = piece.color === Color.WHITE ? material.white : material.black;
        count.set(piece.type, (count.get(piece.type) || 0) + 1);
      }
    }

    return material;
  }

  private getTotalPieces(material: Map<PieceType, number>): number {
    let total = 0;
    for (const count of material.values()) {
      total += count;
    }
    return total;
  }

  private getMaterialValue(material: Map<PieceType, number>): number {
    const values: Record<PieceType, number> = {
      [PieceType.PAWN]: 100,
      [PieceType.KNIGHT]: 320,
      [PieceType.BISHOP]: 330,
      [PieceType.ROOK]: 500,
      [PieceType.QUEEN]: 900,
      [PieceType.KING]: 0
    };

    let total = 0;
    for (const [type, count] of material) {
      total += values[type] * count;
    }
    return total;
  }

  private matchesMaterial(
    material: MaterialSignature,
    whiteSpec: Record<string, number>,
    blackSpec: Record<string, number>
  ): boolean {
    const typeMap: Record<string, PieceType> = {
      'P': PieceType.PAWN,
      'N': PieceType.KNIGHT,
      'B': PieceType.BISHOP,
      'R': PieceType.ROOK,
      'Q': PieceType.QUEEN
    };

    // Verificar que blancas solo tienen rey + piezas especificadas
    for (const [type, count] of material.white) {
      if (type === PieceType.KING) continue;
      
      const specKey = Object.entries(typeMap).find(([k, v]) => v === type)?.[0] || '';
      const expected = whiteSpec[specKey] || 0;
      
      if (count !== expected) return false;
    }

    // Verificar negras
    for (const [type, count] of material.black) {
      if (type === PieceType.KING) continue;
      
      const specKey = Object.entries(typeMap).find(([k, v]) => v === type)?.[0] || '';
      const expected = blackSpec[specKey] || 0;
      
      if (count !== expected) return false;
    }

    return true;
  }

  private distanceFromCenter(pos: Position): number {
    const centerFile = 3.5;
    const centerRank = 3.5;
    return Math.sqrt(
      Math.pow(pos.file - centerFile, 2) + 
      Math.pow(pos.rank - centerRank, 2)
    );
  }

  private distanceFromCorner(pos: Position): number {
    const corners = [
      { file: 0, rank: 0 },
      { file: 0, rank: 7 },
      { file: 7, rank: 0 },
      { file: 7, rank: 7 }
    ];
    
    return Math.min(...corners.map(c => 
      Math.max(Math.abs(pos.file - c.file), Math.abs(pos.rank - c.rank))
    ));
  }

  private distanceFromEdge(pos: Position): number {
    return Math.min(pos.file, pos.rank, 7 - pos.file, 7 - pos.rank);
  }

  private getNearestEdge(pos: Position): string {
    const distances = {
      'a (columna a)': pos.file,
      'h (columna h)': 7 - pos.file,
      '1 (fila 1)': pos.rank,
      '8 (fila 8)': 7 - pos.rank
    };
    
    let nearest = '';
    let minDist = 8;
    
    for (const [edge, dist] of Object.entries(distances)) {
      if (dist < minDist) {
        minDist = dist;
        nearest = edge;
      }
    }
    
    return nearest;
  }

  private getSquareColor(pos: Position): 'light' | 'dark' {
    return (pos.file + pos.rank) % 2 === 0 ? 'dark' : 'light';
  }

  private getKingDistance(pos1: Position, pos2: Position): KingDistance {
    const fileDistance = Math.abs(pos1.file - pos2.file);
    const rankDistance = Math.abs(pos1.rank - pos2.rank);
    
    return {
      fileDistance,
      rankDistance,
      chebyshev: Math.max(fileDistance, rankDistance),
      manhattan: fileDistance + rankDistance
    };
  }

  /**
   * Verifica si es un final conocido
   */
  isKnownEndgame(): boolean {
    return this.identifyEndgame() !== EndgameType.UNKNOWN;
  }

  /**
   * Genera reporte del final
   */
  generateReport(perspective: Color): string {
    const result = this.evaluate(perspective);
    const lines: string[] = [];
    
    lines.push(`=== Análisis de Final ===`);
    lines.push(`Tipo: ${result.type}`);
    lines.push(`Resultado: ${result.result}`);
    if (result.movesToMate) {
      lines.push(`Movimientos para mate: ~${result.movesToMate}`);
    }
    lines.push(`Evaluación: ${result.evaluation}`);
    lines.push(`${result.description}`);
    if (result.bestMove) {
      lines.push(`Consejo: ${result.bestMove}`);
    }
    
    return lines.join('\n');
  }
}
