/**
 * Tests para MoveGenerator
 */

import { MoveGenerator, GeneratedMove } from '../src/move-generator';
import { QuantumBoard } from '../src/quantum-board';
import { Color, PieceType, QuantumMoveType } from '../src/types';

describe('MoveGenerator - Creación', () => {
  test('crear generador con tablero', () => {
    const board = new QuantumBoard();
    const generator = new MoveGenerator(board);
    
    expect(generator).toBeDefined();
  });

  test('setBoard cambia referencia al tablero', () => {
    const board1 = new QuantumBoard();
    const board2 = new QuantumBoard();
    const generator = new MoveGenerator(board1);
    
    generator.setBoard(board2);
    
    // El generador debería funcionar con el nuevo tablero
    expect(generator).toBeDefined();
  });
});

describe('MoveGenerator - Movimientos de peón', () => {
  test('peón puede avanzar una casilla', () => {
    const board = new QuantumBoard();
    board.addPiece(PieceType.PAWN, Color.WHITE, { file: 4, rank: 1 });
    board.addPiece(PieceType.KING, Color.WHITE, { file: 4, rank: 0 });
    board.addPiece(PieceType.KING, Color.BLACK, { file: 4, rank: 7 });
    
    const generator = new MoveGenerator(board);
    const moves = generator.generateAllMoves(Color.WHITE, false);
    
    const pawnMoves = moves.filter(m => m.to && (m.to as any).file === 4 && (m.to as any).rank === 2);
    expect(pawnMoves.length).toBeGreaterThan(0);
  });

  test('peón puede avanzar dos casillas desde posición inicial', () => {
    const board = new QuantumBoard();
    board.addPiece(PieceType.PAWN, Color.WHITE, { file: 4, rank: 1 });
    board.addPiece(PieceType.KING, Color.WHITE, { file: 4, rank: 0 });
    board.addPiece(PieceType.KING, Color.BLACK, { file: 4, rank: 7 });
    
    const generator = new MoveGenerator(board);
    const moves = generator.generateAllMoves(Color.WHITE, false);
    
    const doublePush = moves.filter(m => m.to && (m.to as any).file === 4 && (m.to as any).rank === 3);
    expect(doublePush.length).toBeGreaterThan(0);
  });

  test('peón puede capturar en diagonal', () => {
    const board = new QuantumBoard();
    board.addPiece(PieceType.PAWN, Color.WHITE, { file: 4, rank: 4 });
    board.addPiece(PieceType.PAWN, Color.BLACK, { file: 5, rank: 5 });
    board.addPiece(PieceType.KING, Color.WHITE, { file: 4, rank: 0 });
    board.addPiece(PieceType.KING, Color.BLACK, { file: 4, rank: 7 });
    
    const generator = new MoveGenerator(board);
    const moves = generator.generateAllMoves(Color.WHITE, false);
    
    const captures = moves.filter(m => m.capturedPieceId !== undefined);
    expect(captures.length).toBeGreaterThan(0);
  });
});

describe('MoveGenerator - Movimientos de caballo', () => {
  test('caballo tiene 8 movimientos desde el centro', () => {
    const board = new QuantumBoard();
    board.addPiece(PieceType.KNIGHT, Color.WHITE, { file: 4, rank: 4 });
    board.addPiece(PieceType.KING, Color.WHITE, { file: 0, rank: 0 });
    board.addPiece(PieceType.KING, Color.BLACK, { file: 7, rank: 7 });
    
    const generator = new MoveGenerator(board);
    const moves = generator.generateAllMoves(Color.WHITE, false);
    
    const knightMoves = moves.filter(m => m.pieceId.includes('n') || m.pieceId.includes('k'));
    // Debería tener 8 movimientos de caballo + movimientos de rey
    expect(knightMoves.length).toBeGreaterThanOrEqual(8);
  });

  test('caballo tiene menos movimientos en esquina', () => {
    const board = new QuantumBoard();
    board.addPiece(PieceType.KNIGHT, Color.WHITE, { file: 0, rank: 0 });
    board.addPiece(PieceType.KING, Color.WHITE, { file: 4, rank: 0 });
    board.addPiece(PieceType.KING, Color.BLACK, { file: 4, rank: 7 });
    
    const generator = new MoveGenerator(board);
    const moves = generator.generateAllMoves(Color.WHITE, false);
    
    // Caballo en esquina solo tiene 2 movimientos
    const knightPiece = board.getAllActivePieces().find(p => p.type === PieceType.KNIGHT);
    const knightMoves = moves.filter(m => m.pieceId === knightPiece?.id);
    expect(knightMoves.length).toBe(2);
  });
});

describe('MoveGenerator - Movimientos de alfil', () => {
  test('alfil se mueve en diagonal', () => {
    const board = new QuantumBoard();
    board.addPiece(PieceType.BISHOP, Color.WHITE, { file: 4, rank: 4 });
    board.addPiece(PieceType.KING, Color.WHITE, { file: 0, rank: 0 });
    board.addPiece(PieceType.KING, Color.BLACK, { file: 7, rank: 7 });
    
    const generator = new MoveGenerator(board);
    const moves = generator.generateAllMoves(Color.WHITE, false);
    
    const bishopPiece = board.getAllActivePieces().find(p => p.type === PieceType.BISHOP);
    const bishopMoves = moves.filter(m => m.pieceId === bishopPiece?.id);
    expect(bishopMoves.length).toBeGreaterThan(0);
  });
});

describe('MoveGenerator - Movimientos de torre', () => {
  test('torre se mueve en línea recta', () => {
    const board = new QuantumBoard();
    board.addPiece(PieceType.ROOK, Color.WHITE, { file: 4, rank: 4 });
    board.addPiece(PieceType.KING, Color.WHITE, { file: 0, rank: 0 });
    board.addPiece(PieceType.KING, Color.BLACK, { file: 7, rank: 7 });
    
    const generator = new MoveGenerator(board);
    const moves = generator.generateAllMoves(Color.WHITE, false);
    
    const rookPiece = board.getAllActivePieces().find(p => p.type === PieceType.ROOK);
    const rookMoves = moves.filter(m => m.pieceId === rookPiece?.id);
    expect(rookMoves.length).toBeGreaterThan(0);
  });
});

describe('MoveGenerator - Movimientos de dama', () => {
  test('dama combina movimientos de torre y alfil', () => {
    const board = new QuantumBoard();
    board.addPiece(PieceType.QUEEN, Color.WHITE, { file: 4, rank: 4 });
    board.addPiece(PieceType.KING, Color.WHITE, { file: 0, rank: 0 });
    board.addPiece(PieceType.KING, Color.BLACK, { file: 7, rank: 7 });
    
    const generator = new MoveGenerator(board);
    const moves = generator.generateAllMoves(Color.WHITE, false);
    
    const queenPiece = board.getAllActivePieces().find(p => p.type === PieceType.QUEEN);
    const queenMoves = moves.filter(m => m.pieceId === queenPiece?.id);
    // Dama en centro vacío debería tener ~27 movimientos
    expect(queenMoves.length).toBeGreaterThan(20);
  });
});

describe('MoveGenerator - Movimientos de rey', () => {
  test('rey se mueve una casilla', () => {
    const board = new QuantumBoard();
    board.addPiece(PieceType.KING, Color.WHITE, { file: 4, rank: 4 });
    board.addPiece(PieceType.KING, Color.BLACK, { file: 0, rank: 7 });
    
    const generator = new MoveGenerator(board);
    const moves = generator.generateAllMoves(Color.WHITE, false);
    
    // Rey en centro tiene 8 movimientos
    expect(moves.length).toBe(8);
  });
});

describe('MoveGenerator - Movimientos cuánticos', () => {
  test('generateAllMoves incluye movimientos cuánticos', () => {
    const board = new QuantumBoard();
    board.addPiece(PieceType.KNIGHT, Color.WHITE, { file: 1, rank: 0 });
    board.addPiece(PieceType.KING, Color.WHITE, { file: 4, rank: 0 });
    board.addPiece(PieceType.KING, Color.BLACK, { file: 4, rank: 7 });
    
    const generator = new MoveGenerator(board);
    const moves = generator.generateAllMoves(Color.WHITE, true);
    
    const quantumMoves = moves.filter(m => m.isQuantum || m.type === QuantumMoveType.SPLIT);
    expect(quantumMoves.length).toBeGreaterThan(0);
  });

  test('movimientos clásicos tienen isQuantum=false', () => {
    const board = new QuantumBoard();
    board.addPiece(PieceType.PAWN, Color.WHITE, { file: 4, rank: 1 });
    board.addPiece(PieceType.KING, Color.WHITE, { file: 4, rank: 0 });
    board.addPiece(PieceType.KING, Color.BLACK, { file: 4, rank: 7 });
    
    const generator = new MoveGenerator(board);
    const moves = generator.generateAllMoves(Color.WHITE, false);
    
    const classicalMoves = moves.filter(m => !m.isQuantum);
    expect(classicalMoves.length).toBeGreaterThan(0);
  });
});

describe('MoveGenerator - Posición inicial', () => {
  test('blancas tienen 20 movimientos clásicos en posición inicial', () => {
    const board = new QuantumBoard();
    board.setupInitialPosition();
    
    const generator = new MoveGenerator(board);
    const moves = generator.generateAllMoves(Color.WHITE, false);
    
    expect(moves.length).toBe(20);
  });

  test('negras tienen 20 movimientos clásicos en posición inicial', () => {
    const board = new QuantumBoard();
    board.setupInitialPosition();
    
    const generator = new MoveGenerator(board);
    const moves = generator.generateAllMoves(Color.BLACK, false);
    
    expect(moves.length).toBe(20);
  });
});

describe('MoveGenerator - Notación', () => {
  test('movimientos tienen notación', () => {
    const board = new QuantumBoard();
    board.setupInitialPosition();
    
    const generator = new MoveGenerator(board);
    const moves = generator.generateAllMoves(Color.WHITE, false);
    
    for (const move of moves) {
      expect(move.notation).toBeDefined();
      expect(move.notation.length).toBeGreaterThan(0);
    }
  });
});
