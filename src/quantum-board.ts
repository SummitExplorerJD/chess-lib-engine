/**
 * Tablero de ajedrez cuántico
 */

import {
  Color,
  PieceType,
  Position,
  EntanglementInfo,
  positionToNotation,
  notationToPosition,
  positionsEqual,
  isValidPosition
} from './types';
import { QuantumPiece, PieceFactory } from './quantum-piece';

export interface SquareInfo {
  pieces: Array<{
    piece: QuantumPiece;
    probability: number;
  }>;
  totalProbabilityWhite: number;
  totalProbabilityBlack: number;
}

// Información del último movimiento para en passant
export interface LastMoveInfo {
  pieceId: string;
  from: Position;
  to: Position;
  isPawnDoubleMove: boolean;
  // Campos adicionales para serialización
  pieceType?: PieceType;
  color?: Color;
  isDoublePush?: boolean; // Alias de isPawnDoubleMove
}

export class QuantumBoard {
  private pieces: Map<string, QuantumPiece>;
  private entanglements: EntanglementInfo[];
  private moveCount: number;
  private lastMove: LastMoveInfo | null;

  constructor() {
    this.pieces = new Map();
    this.entanglements = [];
    this.moveCount = 0;
    this.lastMove = null;
  }

  // Configurar posición inicial estándar
  setupInitialPosition(): void {
    this.pieces.clear();
    this.entanglements = [];
    this.moveCount = 0;
    this.lastMove = null;
    PieceFactory.resetCounter();

    // Piezas blancas
    this.addPiece(PieceType.ROOK, Color.WHITE, { file: 0, rank: 0 });
    this.addPiece(PieceType.KNIGHT, Color.WHITE, { file: 1, rank: 0 });
    this.addPiece(PieceType.BISHOP, Color.WHITE, { file: 2, rank: 0 });
    this.addPiece(PieceType.QUEEN, Color.WHITE, { file: 3, rank: 0 });
    this.addPiece(PieceType.KING, Color.WHITE, { file: 4, rank: 0 });
    this.addPiece(PieceType.BISHOP, Color.WHITE, { file: 5, rank: 0 });

    this.addPiece(PieceType.KNIGHT, Color.WHITE, { file: 6, rank: 0 });
    this.addPiece(PieceType.ROOK, Color.WHITE, { file: 7, rank: 0 });
    for (let file = 0; file < 8; file++) {
      this.addPiece(PieceType.PAWN, Color.WHITE, { file, rank: 1 });
    }

    // Piezas negras
    this.addPiece(PieceType.ROOK, Color.BLACK, { file: 0, rank: 7 });
    this.addPiece(PieceType.KNIGHT, Color.BLACK, { file: 1, rank: 7 });
    this.addPiece(PieceType.BISHOP, Color.BLACK, { file: 2, rank: 7 });
    this.addPiece(PieceType.QUEEN, Color.BLACK, { file: 3, rank: 7 });
    this.addPiece(PieceType.KING, Color.BLACK, { file: 4, rank: 7 });
    this.addPiece(PieceType.BISHOP, Color.BLACK, { file: 5, rank: 7 });
    this.addPiece(PieceType.KNIGHT, Color.BLACK, { file: 6, rank: 7 });
    this.addPiece(PieceType.ROOK, Color.BLACK, { file: 7, rank: 7 });
    for (let file = 0; file < 8; file++) {
      this.addPiece(PieceType.PAWN, Color.BLACK, { file, rank: 6 });
    }
  }

  // Agregar una pieza al tablero
  addPiece(type: PieceType, color: Color, position: Position): QuantumPiece {
    const piece = PieceFactory.createPiece(type, color, position);
    this.pieces.set(piece.id, piece);
    return piece;
  }

  // Registrar una pieza ya creada
  registerPiece(piece: QuantumPiece): void {
    this.pieces.set(piece.id, piece);
  }

  // Obtener pieza por ID
  getPiece(id: string): QuantumPiece | undefined {
    return this.pieces.get(id);
  }

  // Obtener todas las piezas activas de un color
  getPiecesByColor(color: Color): QuantumPiece[] {
    return Array.from(this.pieces.values())
      .filter(p => p.color === color && !p.captured);
  }

  // Obtener todas las piezas activas
  getAllActivePieces(): QuantumPiece[] {
    return Array.from(this.pieces.values()).filter(p => !p.captured);
  }

  // Obtener todas las piezas capturadas
  getCapturedPieces(): QuantumPiece[] {
    return Array.from(this.pieces.values()).filter(p => p.captured);
  }

  // Obtener piezas capturadas por color
  getCapturedPiecesByColor(color: Color): QuantumPiece[] {
    return Array.from(this.pieces.values())
      .filter(p => p.color === color && p.captured);
  }

  // Obtener información de una casilla
  getSquareInfo(position: Position): SquareInfo {
    const info: SquareInfo = {
      pieces: [],
      totalProbabilityWhite: 0,
      totalProbabilityBlack: 0
    };

    for (const piece of this.pieces.values()) {
      if (piece.captured) continue;
      
      const probability = piece.getProbability(position);
      if (probability > 0) {
        info.pieces.push({ piece, probability });
        if (piece.color === Color.WHITE) {
          info.totalProbabilityWhite += probability;
        } else {
          info.totalProbabilityBlack += probability;
        }
      }
    }

    return info;
  }

  // Obtener piezas que pueden estar en una posición
  getPiecesAt(position: Position): QuantumPiece[] {
    return Array.from(this.pieces.values())
      .filter(p => !p.captured && p.canBeAt(position));
  }

  // Obtener la primera pieza en una posición (para verificaciones simples)
  getPieceAt(position: Position): QuantumPiece | null {
    const pieces = this.getPiecesAt(position);
    return pieces.length > 0 ? pieces[0] : null;
  }

  // Verificar si hay una pieza enemiga en una posición (con probabilidad)
  hasEnemyPieceAt(position: Position, friendlyColor: Color): { has: boolean; probability: number } {
    const squareInfo = this.getSquareInfo(position);
    const enemyProbability = friendlyColor === Color.WHITE 
      ? squareInfo.totalProbabilityBlack 
      : squareInfo.totalProbabilityWhite;
    
    return {
      has: enemyProbability > 0,
      probability: enemyProbability
    };
  }

  // Verificar si hay una pieza amiga en una posición (con probabilidad)
  hasFriendlyPieceAt(position: Position, color: Color): { has: boolean; probability: number } {
    const squareInfo = this.getSquareInfo(position);
    const friendlyProbability = color === Color.WHITE 
      ? squareInfo.totalProbabilityWhite 
      : squareInfo.totalProbabilityBlack;
    
    return {
      has: friendlyProbability > 0,
      probability: friendlyProbability
    };
  }

  // Capturar una pieza
  capturePiece(pieceId: string): void {
    const piece = this.pieces.get(pieceId);
    if (piece) {
      piece.markCaptured();
      
      // Remover entrelazamientos
      this.entanglements = this.entanglements.filter(
        e => !e.pieceIds.includes(pieceId)
      );
      
      // Notificar a piezas entrelazadas
      for (const entangledId of piece.entangledPieces) {
        const entangledPiece = this.pieces.get(entangledId);
        if (entangledPiece) {
          entangledPiece.disentangleFrom(pieceId);
        }
      }
    }
  }

  // Crear entrelazamiento entre dos piezas
  createEntanglement(pieceId1: string, pieceId2: string, correlation: 'same' | 'opposite'): boolean {
    const piece1 = this.pieces.get(pieceId1);
    const piece2 = this.pieces.get(pieceId2);

    if (!piece1 || !piece2 || piece1.captured || piece2.captured) {
      return false;
    }

    piece1.entangleWith(pieceId2);
    piece2.entangleWith(pieceId1);

    this.entanglements.push({
      pieceIds: [pieceId1, pieceId2],
      correlation,
      createdAtMove: this.moveCount
    });

    return true;
  }

  // Colapsar una pieza y manejar entrelazamientos
  collapsePiece(pieceId: string): Position | null {
    const piece = this.pieces.get(pieceId);
    if (!piece || piece.captured) return null;

    const collapsedPosition = piece.collapse();
    if (!collapsedPosition) return null;

    // Manejar colapsos de piezas entrelazadas
    for (const entanglement of this.entanglements) {
      if (entanglement.pieceIds.includes(pieceId)) {
        const otherPieceId = entanglement.pieceIds.find(id => id !== pieceId);
        if (otherPieceId) {
          const otherPiece = this.pieces.get(otherPieceId);
          if (otherPiece && !otherPiece.captured && otherPiece.isSuperposed) {
            // Colapsar basándose en correlación
            this.handleEntangledCollapse(otherPiece, collapsedPosition, entanglement.correlation);
          }
        }
      }
    }

    return collapsedPosition;
  }

  // Manejar colapso de pieza entrelazada
  private handleEntangledCollapse(
    piece: QuantumPiece,
    triggerPosition: Position,
    correlation: 'same' | 'opposite'
  ): void {
    const positions = piece.positions;
    
    if (correlation === 'same') {
      // Intentar colapsar cerca de la posición del trigger
      const nearestPos = positions.reduce((nearest, pos) => {
        const distToNearest = Math.abs(nearest.file - triggerPosition.file) + 
                              Math.abs(nearest.rank - triggerPosition.rank);
        const distToPos = Math.abs(pos.file - triggerPosition.file) + 
                         Math.abs(pos.rank - triggerPosition.rank);
        return distToPos < distToNearest ? pos : nearest;
      });
      piece.measureAt(nearestPos);
    } else {
      // Colapsar lejos de la posición del trigger
      const farthestPos = positions.reduce((farthest, pos) => {
        const distToFarthest = Math.abs(farthest.file - triggerPosition.file) + 
                               Math.abs(farthest.rank - triggerPosition.rank);
        const distToPos = Math.abs(pos.file - triggerPosition.file) + 
                         Math.abs(pos.rank - triggerPosition.rank);
        return distToPos > distToFarthest ? pos : farthest;
      });
      piece.measureAt(farthestPos);
    }
  }

  // Obtener el rey de un color
  getKing(color: Color): QuantumPiece | undefined {
    return Array.from(this.pieces.values())
      .find(p => p.type === PieceType.KING && p.color === color && !p.captured);
  }

  // Registrar último movimiento (para en passant)
  setLastMove(info: LastMoveInfo): void {
    this.lastMove = info;
  }

  // Obtener último movimiento
  getLastMove(): LastMoveInfo | null {
    return this.lastMove;
  }

  // Promocionar un peón a otra pieza
  promotePawn(pawnId: string, newType: PieceType, position: Position): QuantumPiece | null {
    const pawn = this.pieces.get(pawnId);
    if (!pawn || pawn.type !== PieceType.PAWN || pawn.captured) {
      return null;
    }

    // Crear nueva pieza en la posición del peón
    const promotedPiece = PieceFactory.createPiece(newType, pawn.color, position);
    
    // Remover el peón
    pawn.markCaptured();
    
    // Agregar la nueva pieza
    this.pieces.set(promotedPiece.id, promotedPiece);
    
    return promotedPiece;
  }

  // Incrementar contador de movimientos
  incrementMoveCount(): void {
    this.moveCount++;
  }

  // Obtener número de movimientos
  getMoveCount(): number {
    return this.moveCount;
  }

  // Obtener entrelazamientos activos
  getEntanglements(): EntanglementInfo[] {
    return [...this.entanglements];
  }

  // Renderizar tablero como string (para debug)
  toString(): string {
    const board: string[][] = Array(8).fill(null).map(() => Array(8).fill('·'));
    
    for (const piece of this.pieces.values()) {
      if (piece.captured) continue;
      
      for (const pos of piece.positions) {
        const current = board[7 - pos.rank][pos.file];
        const prob = piece.getProbability(pos);
        const symbol = piece.getSymbol();
        
        if (current === '·') {
          board[7 - pos.rank][pos.file] = prob < 1 ? `${symbol}~` : symbol;
        } else {
          board[7 - pos.rank][pos.file] = '⊕'; // Superposición múltiple
        }
      }
    }

    let result = '  a b c d e f g h\n';
    for (let rank = 7; rank >= 0; rank--) {
      result += `${rank + 1} `;
      for (let file = 0; file < 8; file++) {
        result += board[7 - rank][file] + ' ';
      }
      result += `${rank + 1}\n`;
    }
    result += '  a b c d e f g h';
    
    return result;
  }

  // Renderizar tablero con probabilidades detalladas
  toDetailedString(): string {
    let result = 'Estado cuántico del tablero:\n\n';
    
    for (const piece of this.pieces.values()) {
      if (piece.captured) continue;
      result += piece.toString() + '\n';
    }

    if (this.entanglements.length > 0) {
      result += '\nEntrelazamientos:\n';
      for (const e of this.entanglements) {
        result += `  ${e.pieceIds[0]} <-> ${e.pieceIds[1]} (${e.correlation})\n`;
      }
    }

    return result;
  }

  // Clonar el tablero
  clone(): QuantumBoard {
    const cloned = new QuantumBoard();
    
    for (const [id, piece] of this.pieces) {
      cloned.pieces.set(id, piece.clone());
    }
    
    cloned.entanglements = this.entanglements.map(e => ({
      ...e,
      pieceIds: [...e.pieceIds] as [string, string]
    }));
    
    cloned.moveCount = this.moveCount;
    
    return cloned;
  }
}
