/**
 * Clase para representar una pieza de ajedrez cuántico
 */

import { Color, PieceType, Position, positionToNotation } from './types';
import { QuantumState, Complex } from './quantum-state';

export class QuantumPiece {
  readonly id: string;
  readonly type: PieceType;
  readonly color: Color;
  private state: QuantumState;
  private _entangledWith: Set<string>;
  private _captured: boolean;
  private _hasMoved: boolean;

  constructor(
    id: string,
    type: PieceType,
    color: Color,
    initialPosition: Position
  ) {
    this.id = id;
    this.type = type;
    this.color = color;
    this.state = QuantumState.classical(initialPosition);
    this._entangledWith = new Set();
    this._captured = false;
    this._hasMoved = false;
  }

  // Getters
  get quantumState(): QuantumState {
    return this.state;
  }

  get positions(): Position[] {
    return this.state.getPositions();
  }

  get isSuperposed(): boolean {
    return !this.state.isClassical();
  }

  get isEntangled(): boolean {
    return this._entangledWith.size > 0;
  }

  get entangledPieces(): string[] {
    return Array.from(this._entangledWith);
  }

  get captured(): boolean {
    return this._captured;
  }

  get hasMoved(): boolean {
    return this._hasMoved;
  }

  // Obtener probabilidad de estar en una posición
  getProbability(position: Position): number {
    return this.state.getProbability(position);
  }

  // Verificar si puede estar en una posición
  canBeAt(position: Position): boolean {
    return this.state.hasPosition(position);
  }

  // Mover de forma clásica
  classicalMove(from: Position, to: Position): void {
    if (!this.state.hasPosition(from)) {
      throw new Error(`La pieza ${this.id} no está en la posición ${positionToNotation(from)}`);
    }
    
    const amplitude = this.state.getAmplitude(from);
    this.state.removePosition(from);
    this.state.setComponent(to, amplitude);
    this.state.normalize();
    this._hasMoved = true;
  }

  // Dividir en superposición (movimiento cuántico SPLIT)
  split(from: Position, toPositions: Position[]): void {
    if (!this.state.hasPosition(from)) {
      throw new Error(`La pieza ${this.id} no está en la posición ${positionToNotation(from)}`);
    }

    const originalAmplitude = this.state.getAmplitude(from);
    this.state.removePosition(from);

    // Dividir la amplitud entre las nuevas posiciones
    const splitAmplitude = originalAmplitude.scale(1 / Math.sqrt(toPositions.length));
    
    for (const pos of toPositions) {
      const existingAmplitude = this.state.getAmplitude(pos);
      this.state.setComponent(pos, existingAmplitude.add(splitAmplitude));
    }
    
    this.state.normalize();
    this._hasMoved = true;
  }

  // Fusionar estados (si es posible)
  merge(positions: Position[], targetPosition: Position): void {
    let totalAmplitude = new Complex(0, 0);
    
    for (const pos of positions) {
      if (this.state.hasPosition(pos)) {
        totalAmplitude = totalAmplitude.add(this.state.getAmplitude(pos));
        this.state.removePosition(pos);
      }
    }
    
    if (totalAmplitude.magnitudeSquared() > 0) {
      this.state.setComponent(targetPosition, totalAmplitude);
      this.state.normalize();
    }
    this._hasMoved = true;
  }

  // Colapsar el estado cuántico
  collapse(): Position | null {
    const collapsedPosition = this.state.collapse();
    return collapsedPosition;
  }

  // Medir en una posición específica (colapso parcial)
  measureAt(position: Position): boolean {
    if (!this.state.hasPosition(position)) {
      return false;
    }

    const probability = this.state.getProbability(position);
    const found = Math.random() < probability;

    if (found) {
      // Colapsar a esta posición
      this.state = QuantumState.classical(position);
    } else {
      // Remover esta posición del estado
      this.state.removePosition(position);
    }

    return found;
  }

  // Entrelazar con otra pieza
  entangleWith(otherPieceId: string): void {
    this._entangledWith.add(otherPieceId);
  }

  // DesEntrelazar de otra pieza
  disentangleFrom(otherPieceId: string): void {
    this._entangledWith.delete(otherPieceId);
  }

  // Marcar como capturada
  markCaptured(): void {
    this._captured = true;
    this._entangledWith.clear();
  }

  // Obtener símbolo de la pieza
  getSymbol(): string {
    const symbols: Record<Color, Record<PieceType, string>> = {
      [Color.WHITE]: {
        [PieceType.KING]: '♔',
        [PieceType.QUEEN]: '♕',
        [PieceType.ROOK]: '♖',
        [PieceType.BISHOP]: '♗',
        [PieceType.KNIGHT]: '♘',
        [PieceType.PAWN]: '♙'
      },
      [Color.BLACK]: {
        [PieceType.KING]: '♚',
        [PieceType.QUEEN]: '♛',
        [PieceType.ROOK]: '♜',
        [PieceType.BISHOP]: '♝',
        [PieceType.KNIGHT]: '♞',
        [PieceType.PAWN]: '♟'
      }
    };
    return symbols[this.color][this.type];
  }

  // Obtener notación FEN de la pieza
  getFENChar(): string {
    const chars: Record<PieceType, string> = {
      [PieceType.KING]: 'k',
      [PieceType.QUEEN]: 'q',
      [PieceType.ROOK]: 'r',
      [PieceType.BISHOP]: 'b',
      [PieceType.KNIGHT]: 'n',
      [PieceType.PAWN]: 'p'
    };
    const char = chars[this.type];
    return this.color === Color.WHITE ? char.toUpperCase() : char;
  }

  // Clonar la pieza
  clone(): QuantumPiece {
    const cloned = new QuantumPiece(
      this.id,
      this.type,
      this.color,
      { file: 0, rank: 0 } // Temporal
    );
    cloned.state = this.state.clone();
    cloned._entangledWith = new Set(this._entangledWith);
    cloned._captured = this._captured;
    cloned._hasMoved = this._hasMoved;
    return cloned;
  }

  // Información para debug
  toString(): string {
    const positions = this.positions.map(p => 
      `${positionToNotation(p)}(${(this.getProbability(p) * 100).toFixed(1)}%)`
    ).join(', ');
    
    let info = `${this.getSymbol()} ${this.id}: ${positions}`;
    if (this.isEntangled) {
      info += ` [entangled: ${this.entangledPieces.join(', ')}]`;
    }
    return info;
  }
}

/**
 * Factory para crear piezas con IDs únicos
 */
export class PieceFactory {
  private static pieceCounter = 0;

  static createPiece(type: PieceType, color: Color, position: Position): QuantumPiece {
    const id = `${color[0]}${type[0]}${this.pieceCounter++}`;
    return new QuantumPiece(id, type, color, position);
  }

  static createPieceWithId(id: string, type: PieceType, color: Color, position: Position): QuantumPiece {
    return new QuantumPiece(id, type, color, position);
  }

  static resetCounter(): void {
    this.pieceCounter = 0;
  }
}
