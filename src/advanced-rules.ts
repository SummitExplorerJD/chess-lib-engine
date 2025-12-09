/**
 * Reglas Avanzadas de Ajedrez
 * 
 * Implementa reglas adicionales:
 * - Regla de 50 movimientos
 * - Triple repetición
 * - Material insuficiente
 * - Detección de tablas automáticas
 */

import {
  Color,
  PieceType,
  Position,
  positionsEqual,
  positionToNotation
} from './types';
import { QuantumBoard } from './quantum-board';
import { QuantumPiece } from './quantum-piece';

// ============================================
// INTERFACES
// ============================================

export interface DrawReason {
  type: 'fifty-move' | 'threefold-repetition' | 'insufficient-material' | 'stalemate' | 'agreement';
  description: string;
  moveCount?: number;
  repetitionCount?: number;
}

export interface PositionHash {
  hash: string;
  count: number;
  moveNumber: number;
}

export interface MaterialCount {
  white: Map<PieceType, number>;
  black: Map<PieceType, number>;
}

// ============================================
// CLASE: AdvancedRules
// ============================================

export class AdvancedRules {
  private positionHistory: Map<string, PositionHash>;
  private halfMoveClock: number; // Movimientos sin captura ni movimiento de peón
  private fullMoveNumber: number;

  constructor() {
    this.positionHistory = new Map();
    this.halfMoveClock = 0;
    this.fullMoveNumber = 1;
  }

  /**
   * Reinicia el contador de reglas
   */
  reset(): void {
    this.positionHistory.clear();
    this.halfMoveClock = 0;
    this.fullMoveNumber = 1;
  }

  /**
   * Registra una posición después de un movimiento
   */
  recordPosition(board: QuantumBoard, currentTurn: Color, isPawnMove: boolean, isCapture: boolean): void {
    // Actualizar half-move clock
    if (isPawnMove || isCapture) {
      this.halfMoveClock = 0;
    } else {
      this.halfMoveClock++;
    }

    // Actualizar full move number
    if (currentTurn === Color.WHITE) {
      this.fullMoveNumber++;
    }

    // Generar hash de posición
    const hash = this.generatePositionHash(board, currentTurn);
    
    // Registrar posición
    if (this.positionHistory.has(hash)) {
      const entry = this.positionHistory.get(hash)!;
      entry.count++;
    } else {
      this.positionHistory.set(hash, {
        hash,
        count: 1,
        moveNumber: this.fullMoveNumber
      });
    }
  }

  /**
   * Genera un hash único para la posición actual
   */
  private generatePositionHash(board: QuantumBoard, currentTurn: Color): string {
    const pieces: string[] = [];
    
    // Solo considerar piezas colapsadas (no en superposición) para repetición
    for (const piece of board.getAllActivePieces()) {
      if (!piece.isSuperposed) {
        const pos = piece.positions[0];
        pieces.push(`${piece.color[0]}${piece.type[0]}${pos.file}${pos.rank}`);
      }
    }
    
    pieces.sort();
    return `${currentTurn}:${pieces.join(',')}`;
  }

  // ============================================
  // REGLA DE 50 MOVIMIENTOS
  // ============================================

  /**
   * Verifica si se cumple la regla de 50 movimientos
   */
  isFiftyMoveRule(): boolean {
    return this.halfMoveClock >= 100; // 50 movimientos = 100 half-moves
  }

  /**
   * Verifica si se puede reclamar tablas por 75 movimientos (automático)
   */
  isSeventyFiveMoveRule(): boolean {
    return this.halfMoveClock >= 150; // 75 movimientos = 150 half-moves
  }

  /**
   * Obtiene el contador de half-moves actual
   */
  getHalfMoveClock(): number {
    return this.halfMoveClock;
  }

  /**
   * Establece el contador de half-moves (para cargar partidas)
   */
  setHalfMoveClock(value: number): void {
    this.halfMoveClock = value;
  }

  // ============================================
  // TRIPLE REPETICIÓN
  // ============================================

  /**
   * Verifica si hay triple repetición
   */
  isThreefoldRepetition(): boolean {
    for (const entry of this.positionHistory.values()) {
      if (entry.count >= 3) {
        return true;
      }
    }
    return false;
  }

  /**
   * Verifica si hay quíntuple repetición (tablas automáticas)
   */
  isFivefoldRepetition(): boolean {
    for (const entry of this.positionHistory.values()) {
      if (entry.count >= 5) {
        return true;
      }
    }
    return false;
  }

  /**
   * Obtiene el número de repeticiones de la posición actual
   */
  getRepetitionCount(board: QuantumBoard, currentTurn: Color): number {
    const hash = this.generatePositionHash(board, currentTurn);
    const entry = this.positionHistory.get(hash);
    return entry ? entry.count : 0;
  }

  // ============================================
  // MATERIAL INSUFICIENTE
  // ============================================

  /**
   * Cuenta el material en el tablero
   */
  countMaterial(board: QuantumBoard): MaterialCount {
    const count: MaterialCount = {
      white: new Map(),
      black: new Map(),
    };

    // Inicializar contadores
    for (const type of Object.values(PieceType)) {
      count.white.set(type, 0);
      count.black.set(type, 0);
    }

    // Contar piezas activas
    for (const piece of board.getAllActivePieces()) {
      // Para piezas en superposición, contar con probabilidad > 0.5
      if (piece.isSuperposed) {
        const maxProb = Math.max(...piece.positions.map(p => piece.getProbability(p)));
        if (maxProb < 0.5) continue;
      }

      const colorCount = piece.color === Color.WHITE ? count.white : count.black;
      colorCount.set(piece.type, (colorCount.get(piece.type) || 0) + 1);
    }

    return count;
  }

  /**
   * Verifica si hay material insuficiente para dar mate
   */
  isInsufficientMaterial(board: QuantumBoard): boolean {
    const material = this.countMaterial(board);

    // Contar totales
    const whitePieces = this.getTotalPieces(material.white);
    const blackPieces = this.getTotalPieces(material.black);

    // Rey vs Rey
    if (whitePieces === 1 && blackPieces === 1) {
      return true;
    }

    // Rey vs Rey + Alfil
    if (whitePieces === 1 && blackPieces === 2) {
      if (material.black.get(PieceType.BISHOP) === 1) return true;
      if (material.black.get(PieceType.KNIGHT) === 1) return true;
    }
    if (blackPieces === 1 && whitePieces === 2) {
      if (material.white.get(PieceType.BISHOP) === 1) return true;
      if (material.white.get(PieceType.KNIGHT) === 1) return true;
    }

    // Rey + Alfil vs Rey + Alfil (mismo color)
    if (whitePieces === 2 && blackPieces === 2) {
      const whiteBishops = material.white.get(PieceType.BISHOP) || 0;
      const blackBishops = material.black.get(PieceType.BISHOP) || 0;
      
      if (whiteBishops === 1 && blackBishops === 1) {
        // Verificar si los alfiles están en casillas del mismo color
        const whiteBishopColor = this.getBishopSquareColor(board, Color.WHITE);
        const blackBishopColor = this.getBishopSquareColor(board, Color.BLACK);
        
        if (whiteBishopColor !== null && blackBishopColor !== null && 
            whiteBishopColor === blackBishopColor) {
          return true;
        }
      }
    }

    // Rey + 2 Caballos vs Rey (teóricamente tablas, pero no forzado)
    // No lo incluimos como insuficiente porque el mate es posible con ayuda del oponente

    return false;
  }

  /**
   * Obtiene el color de la casilla donde está el alfil
   */
  private getBishopSquareColor(board: QuantumBoard, color: Color): 'light' | 'dark' | null {
    for (const piece of board.getAllActivePieces()) {
      if (piece.type === PieceType.BISHOP && piece.color === color && !piece.isSuperposed) {
        const pos = piece.positions[0];
        return (pos.file + pos.rank) % 2 === 0 ? 'dark' : 'light';
      }
    }
    return null;
  }

  /**
   * Cuenta el total de piezas (excluyendo rey)
   */
  private getTotalPieces(material: Map<PieceType, number>): number {
    let total = 0;
    for (const [type, count] of material) {
      total += count;
    }
    return total;
  }

  // ============================================
  // VERIFICACIÓN DE TABLAS
  // ============================================

  /**
   * Verifica todas las condiciones de tablas automáticas
   */
  checkAutomaticDraw(board: QuantumBoard, currentTurn: Color): DrawReason | null {
    // 75 movimientos (automático)
    if (this.isSeventyFiveMoveRule()) {
      return {
        type: 'fifty-move',
        description: 'Tablas automáticas por regla de 75 movimientos',
        moveCount: 75
      };
    }

    // Quíntuple repetición (automático)
    if (this.isFivefoldRepetition()) {
      return {
        type: 'threefold-repetition',
        description: 'Tablas automáticas por quíntuple repetición',
        repetitionCount: 5
      };
    }

    // Material insuficiente
    if (this.isInsufficientMaterial(board)) {
      return {
        type: 'insufficient-material',
        description: 'Tablas por material insuficiente'
      };
    }

    return null;
  }

  /**
   * Verifica condiciones de tablas que se pueden reclamar
   */
  checkClaimableDraw(board: QuantumBoard, currentTurn: Color): DrawReason | null {
    // 50 movimientos (reclamable)
    if (this.isFiftyMoveRule()) {
      return {
        type: 'fifty-move',
        description: 'Se puede reclamar tablas por regla de 50 movimientos',
        moveCount: 50
      };
    }

    // Triple repetición (reclamable)
    if (this.isThreefoldRepetition()) {
      return {
        type: 'threefold-repetition',
        description: 'Se puede reclamar tablas por triple repetición',
        repetitionCount: 3
      };
    }

    return null;
  }

  // ============================================
  // GETTERS Y SETTERS
  // ============================================

  getFullMoveNumber(): number {
    return this.fullMoveNumber;
  }

  setFullMoveNumber(value: number): void {
    this.fullMoveNumber = value;
  }

  getPositionHistory(): Map<string, PositionHash> {
    return new Map(this.positionHistory);
  }

  /**
   * Obtiene información detallada del estado de las reglas
   */
  getStatus(): {
    halfMoveClock: number;
    fullMoveNumber: number;
    canClaimFiftyMove: boolean;
    canClaimThreefold: boolean;
    positionsRecorded: number;
  } {
    return {
      halfMoveClock: this.halfMoveClock,
      fullMoveNumber: this.fullMoveNumber,
      canClaimFiftyMove: this.isFiftyMoveRule(),
      canClaimThreefold: this.isThreefoldRepetition(),
      positionsRecorded: this.positionHistory.size
    };
  }
}

// ============================================
// FUNCIONES DE UTILIDAD
// ============================================

/**
 * Verifica si un material puede dar mate (análisis simple)
 */
export function canForceMate(material: MaterialCount): { white: boolean; black: boolean } {
  return {
    white: canColorForceMate(material.white),
    black: canColorForceMate(material.black)
  };
}

function canColorForceMate(pieces: Map<PieceType, number>): boolean {
  const queens = pieces.get(PieceType.QUEEN) || 0;
  const rooks = pieces.get(PieceType.ROOK) || 0;
  const bishops = pieces.get(PieceType.BISHOP) || 0;
  const knights = pieces.get(PieceType.KNIGHT) || 0;
  const pawns = pieces.get(PieceType.PAWN) || 0;

  // Cualquier peón puede coronar
  if (pawns > 0) return true;

  // Dama o torre pueden dar mate
  if (queens > 0 || rooks > 0) return true;

  // Dos alfiles pueden dar mate
  if (bishops >= 2) return true;

  // Alfil + caballo pueden dar mate
  if (bishops >= 1 && knights >= 1) return true;

  return false;
}

/**
 * Evalúa la ventaja material
 */
export function evaluateMaterialAdvantage(board: QuantumBoard): number {
  const pieceValues: Record<PieceType, number> = {
    [PieceType.PAWN]: 1,
    [PieceType.KNIGHT]: 3,
    [PieceType.BISHOP]: 3.25,
    [PieceType.ROOK]: 5,
    [PieceType.QUEEN]: 9,
    [PieceType.KING]: 0
  };

  let advantage = 0;

  for (const piece of board.getAllActivePieces()) {
    const value = pieceValues[piece.type];
    const multiplier = piece.color === Color.WHITE ? 1 : -1;
    
    // Considerar probabilidad en superposiciones
    let effectiveValue = value;
    if (piece.isSuperposed) {
      const avgProb = piece.positions.reduce((sum, p) => sum + piece.getProbability(p), 0) / piece.positions.length;
      effectiveValue = value * avgProb;
    }
    
    advantage += effectiveValue * multiplier;
  }

  return advantage;
}
