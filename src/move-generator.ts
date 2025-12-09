/**
 * Generador de movimientos para ajedrez cuántico
 */

import {
  Color,
  PieceType,
  Position,
  Move,
  QuantumMoveType,
  isValidPosition,
  positionsEqual,
  positionToNotation
} from './types';
import { QuantumPiece } from './quantum-piece';
import { QuantumBoard } from './quantum-board';

export interface GeneratedMove extends Move {
  notation: string;
  isQuantum: boolean;
}

// Piezas a las que puede coronar un peón
const PROMOTION_PIECES = [PieceType.QUEEN, PieceType.ROOK, PieceType.BISHOP, PieceType.KNIGHT];

export class MoveGenerator {
  private board: QuantumBoard;

  constructor(board: QuantumBoard) {
    this.board = board;
  }

  // Actualizar referencia al tablero
  setBoard(board: QuantumBoard): void {
    this.board = board;
  }

  // Generar todos los movimientos legales para un color
  generateAllMoves(color: Color, includeQuantum: boolean = true): GeneratedMove[] {
    const moves: GeneratedMove[] = [];
    const pieces = this.board.getPiecesByColor(color);

    for (const piece of pieces) {
      // Movimientos clásicos desde cada posición posible
      for (const fromPos of piece.positions) {
        moves.push(...this.generateClassicalMoves(piece, fromPos));
        
        if (includeQuantum) {
          moves.push(...this.generateQuantumMoves(piece, fromPos));
        }
      }
    }

    return moves;
  }

  // Generar movimientos clásicos para una pieza
  generateClassicalMoves(piece: QuantumPiece, from: Position): GeneratedMove[] {
    switch (piece.type) {
      case PieceType.PAWN:
        return this.generatePawnMoves(piece, from);
      case PieceType.KNIGHT:
        return this.generateKnightMoves(piece, from);
      case PieceType.BISHOP:
        return this.generateBishopMoves(piece, from);
      case PieceType.ROOK:
        return this.generateRookMoves(piece, from);
      case PieceType.QUEEN:
        return this.generateQueenMoves(piece, from);
      case PieceType.KING:
        return this.generateKingMoves(piece, from);
      default:
        return [];
    }
  }

  // Generar movimientos cuánticos especiales
  generateQuantumMoves(piece: QuantumPiece, from: Position): GeneratedMove[] {
    const moves: GeneratedMove[] = [];

    // SPLIT: Dividir en superposición (si no está ya muy dividida)
    if (piece.positions.length < 3) {
      const splitMoves = this.generateSplitMoves(piece, from);
      moves.push(...splitMoves);
    }

    // ENTANGLE: Entrelazar con otra pieza del mismo color
    const entangleMoves = this.generateEntangleMoves(piece, from);
    moves.push(...entangleMoves);

    return moves;
  }

  // Movimientos de peón
  private generatePawnMoves(piece: QuantumPiece, from: Position): GeneratedMove[] {
    const moves: GeneratedMove[] = [];
    const direction = piece.color === Color.WHITE ? 1 : -1;
    const startRank = piece.color === Color.WHITE ? 1 : 6;
    const promotionRank = piece.color === Color.WHITE ? 7 : 0;

    // Avance simple
    const oneStep: Position = { file: from.file, rank: from.rank + direction };
    if (isValidPosition(oneStep)) {
      const blockingPieces = this.board.getPiecesAt(oneStep);
      if (blockingPieces.length === 0) {
        // Verificar si es coronación
        if (oneStep.rank === promotionRank) {
          moves.push(...this.createPromotionMoves(piece, from, oneStep));
        } else {
          moves.push(this.createClassicalMove(piece, from, oneStep));
        }

        // Avance doble desde posición inicial
        if (from.rank === startRank) {
          const twoStep: Position = { file: from.file, rank: from.rank + 2 * direction };
          const blockingPieces2 = this.board.getPiecesAt(twoStep);
          if (blockingPieces2.length === 0) {
            moves.push(this.createPawnDoubleMove(piece, from, twoStep));
          }
        }
      }
    }

    // Capturas diagonales
    for (const fileOffset of [-1, 1]) {
      const capturePos: Position = { 
        file: from.file + fileOffset, 
        rank: from.rank + direction 
      };
      
      if (isValidPosition(capturePos)) {
        const { has: hasEnemy, probability } = this.board.hasEnemyPieceAt(capturePos, piece.color);
        if (hasEnemy) {
          const enemyPieces = this.board.getPiecesAt(capturePos)
            .filter(p => p.color !== piece.color);
          
          for (const enemy of enemyPieces) {
            // Verificar si es coronación con captura
            if (capturePos.rank === promotionRank) {
              moves.push(...this.createPromotionMoves(piece, from, capturePos, enemy, probability));
            } else {
              moves.push(this.createCaptureMove(piece, from, capturePos, enemy, probability));
            }
          }
        }
      }
    }

    // Captura al paso (en passant)
    const enPassantMoves = this.generateEnPassantMoves(piece, from);
    moves.push(...enPassantMoves);

    return moves;
  }

  // Generar movimientos de captura al paso
  private generateEnPassantMoves(piece: QuantumPiece, from: Position): GeneratedMove[] {
    const moves: GeneratedMove[] = [];
    const lastMove = this.board.getLastMove();
    
    if (!lastMove || !lastMove.isPawnDoubleMove) {
      return moves;
    }

    // Verificar si el peón enemigo está al lado
    const direction = piece.color === Color.WHITE ? 1 : -1;
    const enPassantRank = piece.color === Color.WHITE ? 4 : 3;
    
    if (from.rank !== enPassantRank) {
      return moves;
    }

    // Verificar si el último movimiento fue un peón enemigo avanzando dos casillas
    const enemyPawn = this.board.getPiece(lastMove.pieceId);
    if (!enemyPawn || enemyPawn.color === piece.color || enemyPawn.type !== PieceType.PAWN) {
      return moves;
    }

    // Verificar si está adyacente
    if (Math.abs(lastMove.to.file - from.file) === 1 && lastMove.to.rank === from.rank) {
      const capturePos: Position = { 
        file: lastMove.to.file, 
        rank: from.rank + direction 
      };
      
      const prob = enemyPawn.getProbability(lastMove.to);
      
      moves.push({
        type: prob < 1 ? QuantumMoveType.QUANTUM_CAPTURE : QuantumMoveType.CLASSICAL,
        pieceId: piece.id,
        from,
        to: capturePos,
        capturedPieceId: enemyPawn.id,
        probability: prob,
        isEnPassant: true,
        enPassantCapturePos: lastMove.to,
        notation: `${positionToNotation(from)}x${positionToNotation(capturePos)} e.p.`,
        isQuantum: prob < 1
      });
    }

    return moves;
  }

  // Crear movimientos de coronación
  private createPromotionMoves(
    piece: QuantumPiece, 
    from: Position, 
    to: Position, 
    capturedPiece?: QuantumPiece,
    captureProb?: number
  ): GeneratedMove[] {
    const moves: GeneratedMove[] = [];
    
    for (const promotionType of PROMOTION_PIECES) {
      const pieceChar = this.getPieceNotation(promotionType);
      const captureSymbol = capturedPiece ? 'x' : '-';
      const notation = `${positionToNotation(from)}${captureSymbol}${positionToNotation(to)}=${pieceChar}`;
      
      const move: GeneratedMove = {
        type: capturedPiece && captureProb && captureProb < 1 
          ? QuantumMoveType.QUANTUM_CAPTURE 
          : QuantumMoveType.CLASSICAL,
        pieceId: piece.id,
        from,
        to,
        isPromotion: true,
        promotionPiece: promotionType,
        notation,
        isQuantum: capturedPiece ? (captureProb ?? 1) < 1 : false
      };
      
      if (capturedPiece) {
        move.capturedPieceId = capturedPiece.id;
        move.probability = captureProb;
      }
      
      moves.push(move);
    }
    
    return moves;
  }

  // Crear movimiento de peón doble (para tracking de en passant)
  private createPawnDoubleMove(piece: QuantumPiece, from: Position, to: Position): GeneratedMove {
    return {
      type: QuantumMoveType.CLASSICAL,
      pieceId: piece.id,
      from,
      to,
      notation: `${piece.getFENChar()}${positionToNotation(from)}-${positionToNotation(to)}`,
      isQuantum: false
    };
  }

  // Obtener notación de pieza para coronación
  private getPieceNotation(type: PieceType): string {
    const notations: Record<PieceType, string> = {
      [PieceType.KING]: 'K',
      [PieceType.QUEEN]: 'Q',
      [PieceType.ROOK]: 'R',
      [PieceType.BISHOP]: 'B',
      [PieceType.KNIGHT]: 'N',
      [PieceType.PAWN]: 'P'
    };
    return notations[type];
  }

  // Movimientos de caballo
  private generateKnightMoves(piece: QuantumPiece, from: Position): GeneratedMove[] {
    const moves: GeneratedMove[] = [];
    const offsets = [
      { file: 1, rank: 2 }, { file: 2, rank: 1 },
      { file: 2, rank: -1 }, { file: 1, rank: -2 },
      { file: -1, rank: -2 }, { file: -2, rank: -1 },
      { file: -2, rank: 1 }, { file: -1, rank: 2 }
    ];

    for (const offset of offsets) {
      const to: Position = { 
        file: from.file + offset.file, 
        rank: from.rank + offset.rank 
      };
      
      if (isValidPosition(to)) {
        moves.push(...this.generateMoveOrCapture(piece, from, to));
      }
    }

    return moves;
  }

  // Movimientos de alfil
  private generateBishopMoves(piece: QuantumPiece, from: Position): GeneratedMove[] {
    return this.generateSlidingMoves(piece, from, [
      { file: 1, rank: 1 }, { file: 1, rank: -1 },
      { file: -1, rank: 1 }, { file: -1, rank: -1 }
    ]);
  }

  // Movimientos de torre
  private generateRookMoves(piece: QuantumPiece, from: Position): GeneratedMove[] {
    return this.generateSlidingMoves(piece, from, [
      { file: 0, rank: 1 }, { file: 0, rank: -1 },
      { file: 1, rank: 0 }, { file: -1, rank: 0 }
    ]);
  }

  // Movimientos de reina
  private generateQueenMoves(piece: QuantumPiece, from: Position): GeneratedMove[] {
    return this.generateSlidingMoves(piece, from, [
      { file: 0, rank: 1 }, { file: 0, rank: -1 },
      { file: 1, rank: 0 }, { file: -1, rank: 0 },
      { file: 1, rank: 1 }, { file: 1, rank: -1 },
      { file: -1, rank: 1 }, { file: -1, rank: -1 }
    ]);
  }

  // Movimientos de rey
  private generateKingMoves(piece: QuantumPiece, from: Position): GeneratedMove[] {
    const moves: GeneratedMove[] = [];
    
    for (let fileOffset = -1; fileOffset <= 1; fileOffset++) {
      for (let rankOffset = -1; rankOffset <= 1; rankOffset++) {
        if (fileOffset === 0 && rankOffset === 0) continue;
        
        const to: Position = { 
          file: from.file + fileOffset, 
          rank: from.rank + rankOffset 
        };
        
        if (isValidPosition(to)) {
          moves.push(...this.generateMoveOrCapture(piece, from, to));
        }
      }
    }

    // Enroque
    if (!piece.hasMoved && piece.positions.length === 1) {
      const rank = piece.color === Color.WHITE ? 0 : 7;
      
      // Enroque corto (kingside)
      if (this.canCastle(piece.color, true)) {
        const rookFrom: Position = { file: 7, rank };
        const rookTo: Position = { file: 5, rank };
        
        moves.push({
          type: QuantumMoveType.CLASSICAL,
          pieceId: piece.id,
          from,
          to: { file: 6, rank },
          isCastling: true,
          castlingRookFrom: rookFrom,
          castlingRookTo: rookTo,
          notation: 'O-O',
          isQuantum: false
        });
      }
      
      // Enroque largo (queenside)
      if (this.canCastle(piece.color, false)) {
        const rookFrom: Position = { file: 0, rank };
        const rookTo: Position = { file: 3, rank };
        
        moves.push({
          type: QuantumMoveType.CLASSICAL,
          pieceId: piece.id,
          from,
          to: { file: 2, rank },
          isCastling: true,
          castlingRookFrom: rookFrom,
          castlingRookTo: rookTo,
          notation: 'O-O-O',
          isQuantum: false
        });
      }
    }

    return moves;
  }

  // Movimientos deslizantes (alfil, torre, reina)
  private generateSlidingMoves(
    piece: QuantumPiece, 
    from: Position, 
    directions: Array<{ file: number; rank: number }>
  ): GeneratedMove[] {
    const moves: GeneratedMove[] = [];

    for (const dir of directions) {
      let current = { file: from.file + dir.file, rank: from.rank + dir.rank };
      
      while (isValidPosition(current)) {
        const piecesAtSquare = this.board.getPiecesAt(current);
        const friendlyPieces = piecesAtSquare.filter(p => p.color === piece.color);
        const enemyPieces = piecesAtSquare.filter(p => p.color !== piece.color);

        // En ajedrez cuántico, podemos "atravesar" casillas con probabilidad
        const friendlyProb = friendlyPieces.reduce(
          (sum, p) => sum + p.getProbability(current), 0
        );

        if (friendlyProb < 1) {
          // Puede moverse aquí (parcialmente o totalmente)
          if (enemyPieces.length > 0) {
            for (const enemy of enemyPieces) {
              const prob = enemy.getProbability(current);
              moves.push(this.createCaptureMove(piece, from, current, enemy, prob));
            }
          }
          
          if (piecesAtSquare.length === 0) {
            moves.push(this.createClassicalMove(piece, from, current));
          }
        }

        // Si hay probabilidad total de pieza, detener
        const totalProb = piecesAtSquare.reduce(
          (sum, p) => sum + p.getProbability(current), 0
        );
        if (totalProb >= 0.99) break;

        current = { 
          file: current.file + dir.file, 
          rank: current.rank + dir.rank 
        };
      }
    }

    return moves;
  }

  // Generar movimiento o captura en una casilla
  private generateMoveOrCapture(
    piece: QuantumPiece, 
    from: Position, 
    to: Position
  ): GeneratedMove[] {
    const moves: GeneratedMove[] = [];
    const piecesAtSquare = this.board.getPiecesAt(to);
    const friendlyPieces = piecesAtSquare.filter(p => p.color === piece.color);
    const enemyPieces = piecesAtSquare.filter(p => p.color !== piece.color);

    const friendlyProb = friendlyPieces.reduce(
      (sum, p) => sum + p.getProbability(to), 0
    );

    if (friendlyProb < 1) {
      if (enemyPieces.length > 0) {
        for (const enemy of enemyPieces) {
          const prob = enemy.getProbability(to);
          moves.push(this.createCaptureMove(piece, from, to, enemy, prob));
        }
      }
      
      if (piecesAtSquare.length === 0) {
        moves.push(this.createClassicalMove(piece, from, to));
      } else if (friendlyProb < 1 && enemyPieces.length === 0) {
        // Puede moverse a casilla con pieza amiga en superposición
        moves.push(this.createClassicalMove(piece, from, to));
      }
    }

    return moves;
  }

  // Generar movimientos SPLIT (dividir en superposición)
  private generateSplitMoves(piece: QuantumPiece, from: Position): GeneratedMove[] {
    const moves: GeneratedMove[] = [];
    
    // Obtener movimientos clásicos posibles
    const classicalMoves = this.generateClassicalMoves(piece, from)
      .filter(m => m.type === QuantumMoveType.CLASSICAL);
    
    // Generar splits en pares de destinos
    for (let i = 0; i < classicalMoves.length; i++) {
      for (let j = i + 1; j < classicalMoves.length; j++) {
        const to1 = classicalMoves[i].to as Position;
        const to2 = classicalMoves[j].to as Position;
        
        moves.push({
          type: QuantumMoveType.SPLIT,
          pieceId: piece.id,
          from,
          to: [to1, to2],
          notation: `${positionToNotation(from)}^${positionToNotation(to1)}/${positionToNotation(to2)}`,
          isQuantum: true
        });
      }
    }

    return moves;
  }

  // Generar movimientos de entrelazamiento
  private generateEntangleMoves(piece: QuantumPiece, from: Position): GeneratedMove[] {
    const moves: GeneratedMove[] = [];
    
    if (piece.isEntangled) return moves; // Ya está entrelazada

    // Buscar piezas del mismo color que puedan entrelazarse
    const friendlyPieces = this.board.getPiecesByColor(piece.color)
      .filter(p => p.id !== piece.id && !p.isEntangled && p.isSuperposed);

    for (const other of friendlyPieces) {
      moves.push({
        type: QuantumMoveType.ENTANGLE,
        pieceId: piece.id,
        from,
        to: from, // No se mueve
        entangledPieceId: other.id,
        notation: `${piece.id}⊗${other.id}`,
        isQuantum: true
      });
    }

    return moves;
  }

  // Verificar si se puede enrocar
  private canCastle(color: Color, kingSide: boolean): boolean {
    const rank = color === Color.WHITE ? 0 : 7;
    const rookFile = kingSide ? 7 : 0;
    
    // Buscar torre
    const rooks = this.board.getPiecesByColor(color)
      .filter(p => p.type === PieceType.ROOK && !p.hasMoved);
    
    const rook = rooks.find(r => r.canBeAt({ file: rookFile, rank }));
    if (!rook) return false;

    // Verificar casillas vacías
    const files = kingSide ? [5, 6] : [1, 2, 3];
    for (const file of files) {
      const pieces = this.board.getPiecesAt({ file, rank });
      if (pieces.length > 0) return false;
    }

    return true;
  }

  // Crear movimiento clásico
  private createClassicalMove(piece: QuantumPiece, from: Position, to: Position): GeneratedMove {
    const notation = `${piece.getFENChar()}${positionToNotation(from)}-${positionToNotation(to)}`;
    return {
      type: QuantumMoveType.CLASSICAL,
      pieceId: piece.id,
      from,
      to,
      notation,
      isQuantum: false
    };
  }

  // Crear movimiento de captura
  private createCaptureMove(
    piece: QuantumPiece, 
    from: Position, 
    to: Position, 
    captured: QuantumPiece,
    probability: number
  ): GeneratedMove {
    const notation = `${piece.getFENChar()}${positionToNotation(from)}x${positionToNotation(to)}`;
    return {
      type: probability < 1 ? QuantumMoveType.QUANTUM_CAPTURE : QuantumMoveType.CLASSICAL,
      pieceId: piece.id,
      from,
      to,
      capturedPieceId: captured.id,
      probability,
      notation: probability < 1 ? `${notation}?` : notation,
      isQuantum: probability < 1
    };
  }

  // Crear movimiento de medición
  createMeasureMove(piece: QuantumPiece, position: Position): GeneratedMove {
    return {
      type: QuantumMoveType.MEASURE,
      pieceId: piece.id,
      from: position,
      to: position,
      notation: `M(${piece.id}@${positionToNotation(position)})`,
      isQuantum: true
    };
  }
}
