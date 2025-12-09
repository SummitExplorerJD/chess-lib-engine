/**
 * Tests para QuantumBoard
 */

import { QuantumBoard } from '../src/quantum-board';
import { Color, PieceType, Position } from '../src/types';
import { PieceFactory } from '../src/quantum-piece';

describe('QuantumBoard - Creación', () => {
  test('crear tablero vacío', () => {
    const board = new QuantumBoard();
    
    expect(board).toBeDefined();
    expect(board.getAllActivePieces().length).toBe(0);
  });

  test('getMoveCount inicial es 0', () => {
    const board = new QuantumBoard();
    
    expect(board.getMoveCount()).toBe(0);
  });

  test('getLastMove inicial es null', () => {
    const board = new QuantumBoard();
    
    expect(board.getLastMove()).toBeNull();
  });
});

describe('QuantumBoard - Posición inicial', () => {
  test('setupInitialPosition crea 32 piezas', () => {
    const board = new QuantumBoard();
    board.setupInitialPosition();
    
    expect(board.getAllActivePieces().length).toBe(32);
  });

  test('posición inicial tiene 16 piezas blancas', () => {
    const board = new QuantumBoard();
    board.setupInitialPosition();
    
    expect(board.getPiecesByColor(Color.WHITE).length).toBe(16);
  });

  test('posición inicial tiene 16 piezas negras', () => {
    const board = new QuantumBoard();
    board.setupInitialPosition();
    
    expect(board.getPiecesByColor(Color.BLACK).length).toBe(16);
  });

  test('rey blanco está en e1', () => {
    const board = new QuantumBoard();
    board.setupInitialPosition();
    
    const king = board.getKing(Color.WHITE);
    
    expect(king).toBeDefined();
    expect(king!.positions[0]).toEqual({ file: 4, rank: 0 });
  });

  test('rey negro está en e8', () => {
    const board = new QuantumBoard();
    board.setupInitialPosition();
    
    const king = board.getKing(Color.BLACK);
    
    expect(king).toBeDefined();
    expect(king!.positions[0]).toEqual({ file: 4, rank: 7 });
  });
});

describe('QuantumBoard - Agregar piezas', () => {
  test('addPiece agrega una pieza', () => {
    const board = new QuantumBoard();
    
    board.addPiece(PieceType.QUEEN, Color.WHITE, { file: 3, rank: 0 });
    
    expect(board.getAllActivePieces().length).toBe(1);
  });

  test('addPiece retorna la pieza creada', () => {
    const board = new QuantumBoard();
    
    const piece = board.addPiece(PieceType.KNIGHT, Color.BLACK, { file: 1, rank: 7 });
    
    expect(piece.type).toBe(PieceType.KNIGHT);
    expect(piece.color).toBe(Color.BLACK);
  });

  test('registerPiece registra pieza existente', () => {
    const board = new QuantumBoard();
    PieceFactory.resetCounter();
    const piece = PieceFactory.createPiece(PieceType.ROOK, Color.WHITE, { file: 0, rank: 0 });
    
    board.registerPiece(piece);
    
    expect(board.getPiece(piece.id)).toBe(piece);
  });
});

describe('QuantumBoard - Obtener piezas', () => {
  let board: QuantumBoard;

  beforeEach(() => {
    board = new QuantumBoard();
    board.setupInitialPosition();
  });

  test('getPiece devuelve pieza por ID', () => {
    const pieces = board.getAllActivePieces();
    const pieceId = pieces[0].id;
    
    const piece = board.getPiece(pieceId);
    
    expect(piece).toBeDefined();
    expect(piece!.id).toBe(pieceId);
  });

  test('getPiece devuelve undefined para ID inexistente', () => {
    const piece = board.getPiece('nonexistent');
    
    expect(piece).toBeUndefined();
  });

  test('getPieceAt devuelve pieza en posición', () => {
    const piece = board.getPieceAt({ file: 4, rank: 0 });
    
    expect(piece).not.toBeNull();
    expect(piece!.type).toBe(PieceType.KING);
    expect(piece!.color).toBe(Color.WHITE);
  });

  test('getPieceAt devuelve null para casilla vacía', () => {
    const piece = board.getPieceAt({ file: 4, rank: 4 });
    
    expect(piece).toBeNull();
  });

  test('getPiecesAt devuelve array de piezas', () => {
    const pieces = board.getPiecesAt({ file: 0, rank: 0 });
    
    expect(pieces.length).toBe(1);
    expect(pieces[0].type).toBe(PieceType.ROOK);
  });
});

describe('QuantumBoard - Información de casillas', () => {
  test('getSquareInfo para casilla ocupada', () => {
    const board = new QuantumBoard();
    board.setupInitialPosition();
    
    const info = board.getSquareInfo({ file: 4, rank: 0 });
    
    expect(info.pieces.length).toBe(1);
    expect(info.totalProbabilityWhite).toBe(1);
    expect(info.totalProbabilityBlack).toBe(0);
  });

  test('getSquareInfo para casilla vacía', () => {
    const board = new QuantumBoard();
    board.setupInitialPosition();
    
    const info = board.getSquareInfo({ file: 4, rank: 4 });
    
    expect(info.pieces.length).toBe(0);
    expect(info.totalProbabilityWhite).toBe(0);
    expect(info.totalProbabilityBlack).toBe(0);
  });

  test('hasEnemyPieceAt detecta pieza enemiga', () => {
    const board = new QuantumBoard();
    board.setupInitialPosition();
    
    const result = board.hasEnemyPieceAt({ file: 4, rank: 7 }, Color.WHITE);
    
    expect(result.has).toBe(true);
    expect(result.probability).toBe(1);
  });

  test('hasFriendlyPieceAt detecta pieza amiga', () => {
    const board = new QuantumBoard();
    board.setupInitialPosition();
    
    const result = board.hasFriendlyPieceAt({ file: 4, rank: 0 }, Color.WHITE);
    
    expect(result.has).toBe(true);
    expect(result.probability).toBe(1);
  });
});

describe('QuantumBoard - Capturas', () => {
  test('capturePiece marca pieza como capturada', () => {
    const board = new QuantumBoard();
    const piece = board.addPiece(PieceType.PAWN, Color.WHITE, { file: 0, rank: 1 });
    
    board.capturePiece(piece.id);
    
    expect(piece.captured).toBe(true);
  });

  test('getCapturedPieces devuelve piezas capturadas', () => {
    const board = new QuantumBoard();
    const piece = board.addPiece(PieceType.PAWN, Color.WHITE, { file: 0, rank: 1 });
    
    board.capturePiece(piece.id);
    
    expect(board.getCapturedPieces().length).toBe(1);
    expect(board.getAllActivePieces().length).toBe(0);
  });

  test('getCapturedPiecesByColor filtra por color', () => {
    const board = new QuantumBoard();
    board.addPiece(PieceType.PAWN, Color.WHITE, { file: 0, rank: 1 });
    const blackPiece = board.addPiece(PieceType.PAWN, Color.BLACK, { file: 0, rank: 6 });
    
    board.capturePiece(blackPiece.id);
    
    expect(board.getCapturedPiecesByColor(Color.BLACK).length).toBe(1);
    expect(board.getCapturedPiecesByColor(Color.WHITE).length).toBe(0);
  });
});

describe('QuantumBoard - Entrelazamientos', () => {
  test('createEntanglement crea entrelazamiento', () => {
    const board = new QuantumBoard();
    const piece1 = board.addPiece(PieceType.KNIGHT, Color.WHITE, { file: 1, rank: 0 });
    const piece2 = board.addPiece(PieceType.KNIGHT, Color.WHITE, { file: 6, rank: 0 });
    
    const result = board.createEntanglement(piece1.id, piece2.id, 'same');
    
    expect(result).toBe(true);
    expect(piece1.isEntangled).toBe(true);
    expect(piece2.isEntangled).toBe(true);
  });

  test('getEntanglements devuelve lista de entrelazamientos', () => {
    const board = new QuantumBoard();
    const piece1 = board.addPiece(PieceType.KNIGHT, Color.WHITE, { file: 1, rank: 0 });
    const piece2 = board.addPiece(PieceType.KNIGHT, Color.WHITE, { file: 6, rank: 0 });
    
    board.createEntanglement(piece1.id, piece2.id, 'opposite');
    
    const entanglements = board.getEntanglements();
    
    expect(entanglements.length).toBe(1);
    expect(entanglements[0].correlation).toBe('opposite');
  });
});

describe('QuantumBoard - Colapso', () => {
  test('collapsePiece colapsa pieza en superposición', () => {
    const board = new QuantumBoard();
    const knight = board.addPiece(PieceType.KNIGHT, Color.WHITE, { file: 1, rank: 0 });
    
    // Poner en superposición
    knight.split({ file: 1, rank: 0 }, [{ file: 2, rank: 2 }, { file: 0, rank: 2 }]);
    expect(knight.isSuperposed).toBe(true);
    
    const result = board.collapsePiece(knight.id);
    
    expect(result).not.toBeNull();
    expect(knight.isSuperposed).toBe(false);
  });
});

describe('QuantumBoard - Promoción', () => {
  test('promotePawn promociona peón', () => {
    const board = new QuantumBoard();
    const pawn = board.addPiece(PieceType.PAWN, Color.WHITE, { file: 0, rank: 6 });
    pawn.classicalMove({ file: 0, rank: 6 }, { file: 0, rank: 7 });
    
    const promotedPiece = board.promotePawn(pawn.id, PieceType.QUEEN, { file: 0, rank: 7 });
    
    expect(promotedPiece).not.toBeNull();
    expect(promotedPiece!.type).toBe(PieceType.QUEEN);
    expect(pawn.captured).toBe(true);
  });

  test('promotePawn devuelve null para pieza no peón', () => {
    const board = new QuantumBoard();
    const knight = board.addPiece(PieceType.KNIGHT, Color.WHITE, { file: 1, rank: 0 });
    
    const result = board.promotePawn(knight.id, PieceType.QUEEN, { file: 1, rank: 0 });
    
    expect(result).toBeNull();
  });
});

describe('QuantumBoard - Movimientos', () => {
  test('setLastMove y getLastMove', () => {
    const board = new QuantumBoard();
    const pawn = board.addPiece(PieceType.PAWN, Color.WHITE, { file: 4, rank: 1 });
    
    board.setLastMove({
      pieceId: pawn.id,
      from: { file: 4, rank: 1 },
      to: { file: 4, rank: 3 },
      isPawnDoubleMove: true
    });
    
    const lastMove = board.getLastMove();
    
    expect(lastMove).not.toBeNull();
    expect(lastMove!.isPawnDoubleMove).toBe(true);
  });

  test('incrementMoveCount incrementa contador', () => {
    const board = new QuantumBoard();
    
    expect(board.getMoveCount()).toBe(0);
    
    board.incrementMoveCount();
    
    expect(board.getMoveCount()).toBe(1);
  });
});

describe('QuantumBoard - Clone', () => {
  test('clone crea copia independiente', () => {
    const board = new QuantumBoard();
    board.setupInitialPosition();
    
    const cloned = board.clone();
    
    expect(cloned.getAllActivePieces().length).toBe(board.getAllActivePieces().length);
  });

  test('modificar clone no afecta original', () => {
    const board = new QuantumBoard();
    board.setupInitialPosition();
    
    const cloned = board.clone();
    const pieces = cloned.getAllActivePieces();
    cloned.capturePiece(pieces[0].id);
    
    expect(board.getAllActivePieces().length).toBe(32);
    expect(cloned.getAllActivePieces().length).toBe(31);
  });
});

describe('QuantumBoard - toString', () => {
  test('toString genera representación de tablero', () => {
    const board = new QuantumBoard();
    board.setupInitialPosition();
    
    const str = board.toString();
    
    expect(str).toContain('a b c d e f g h');
    expect(str.length).toBeGreaterThan(0);
  });

  test('toDetailedString muestra piezas con probabilidades', () => {
    const board = new QuantumBoard();
    board.addPiece(PieceType.KING, Color.WHITE, { file: 4, rank: 0 });
    
    const str = board.toDetailedString();
    
    expect(str).toContain('Estado cuántico');
  });
});
