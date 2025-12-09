/**
 * Tests para QuantumPiece
 */

import { QuantumPiece, PieceFactory } from '../src/quantum-piece';
import { Color, PieceType, Position } from '../src/types';

describe('QuantumPiece - Creación', () => {
  test('crear pieza básica', () => {
    const piece = new QuantumPiece('wk1', PieceType.KING, Color.WHITE, { file: 4, rank: 0 });
    
    expect(piece.id).toBe('wk1');
    expect(piece.type).toBe(PieceType.KING);
    expect(piece.color).toBe(Color.WHITE);
  });

  test('pieza nueva no está en superposición', () => {
    const piece = new QuantumPiece('wq1', PieceType.QUEEN, Color.WHITE, { file: 3, rank: 0 });
    
    expect(piece.isSuperposed).toBe(false);
  });

  test('pieza nueva tiene una sola posición', () => {
    const pos: Position = { file: 0, rank: 0 };
    const piece = new QuantumPiece('wr1', PieceType.ROOK, Color.WHITE, pos);
    
    expect(piece.positions.length).toBe(1);
    expect(piece.positions[0]).toEqual(pos);
  });

  test('pieza nueva no está entrelazada', () => {
    const piece = new QuantumPiece('wn1', PieceType.KNIGHT, Color.WHITE, { file: 1, rank: 0 });
    
    expect(piece.isEntangled).toBe(false);
    expect(piece.entangledPieces.length).toBe(0);
  });

  test('pieza nueva no ha sido movida', () => {
    const piece = new QuantumPiece('wp1', PieceType.PAWN, Color.WHITE, { file: 0, rank: 1 });
    
    expect(piece.hasMoved).toBe(false);
  });

  test('pieza nueva no está capturada', () => {
    const piece = new QuantumPiece('wb1', PieceType.BISHOP, Color.WHITE, { file: 2, rank: 0 });
    
    expect(piece.captured).toBe(false);
  });
});

describe('QuantumPiece - Probabilidades', () => {
  test('pieza clásica tiene probabilidad 1 en su posición', () => {
    const pos: Position = { file: 4, rank: 4 };
    const piece = new QuantumPiece('test', PieceType.PAWN, Color.WHITE, pos);
    
    expect(piece.getProbability(pos)).toBe(1);
  });

  test('pieza tiene probabilidad 0 en otras posiciones', () => {
    const piece = new QuantumPiece('test', PieceType.PAWN, Color.WHITE, { file: 0, rank: 0 });
    
    expect(piece.getProbability({ file: 7, rank: 7 })).toBe(0);
  });

  test('canBeAt devuelve true para posición actual', () => {
    const pos: Position = { file: 3, rank: 3 };
    const piece = new QuantumPiece('test', PieceType.QUEEN, Color.BLACK, pos);
    
    expect(piece.canBeAt(pos)).toBe(true);
  });

  test('canBeAt devuelve false para otras posiciones', () => {
    const piece = new QuantumPiece('test', PieceType.QUEEN, Color.BLACK, { file: 3, rank: 3 });
    
    expect(piece.canBeAt({ file: 0, rank: 0 })).toBe(false);
  });
});

describe('QuantumPiece - Movimiento clásico', () => {
  test('movimiento clásico cambia posición', () => {
    const piece = new QuantumPiece('wp1', PieceType.PAWN, Color.WHITE, { file: 4, rank: 1 });
    
    piece.classicalMove({ file: 4, rank: 1 }, { file: 4, rank: 3 });
    
    expect(piece.positions.length).toBe(1);
    expect(piece.positions[0]).toEqual({ file: 4, rank: 3 });
  });

  test('movimiento clásico marca pieza como movida', () => {
    const piece = new QuantumPiece('wp1', PieceType.PAWN, Color.WHITE, { file: 4, rank: 1 });
    
    expect(piece.hasMoved).toBe(false);
    
    piece.classicalMove({ file: 4, rank: 1 }, { file: 4, rank: 2 });
    
    expect(piece.hasMoved).toBe(true);
  });

  test('movimiento desde posición inválida lanza error', () => {
    const piece = new QuantumPiece('wp1', PieceType.PAWN, Color.WHITE, { file: 4, rank: 1 });
    
    expect(() => {
      piece.classicalMove({ file: 0, rank: 0 }, { file: 0, rank: 1 });
    }).toThrow();
  });
});

describe('QuantumPiece - Split (Superposición)', () => {
  test('split crea superposición', () => {
    const piece = new QuantumPiece('wn1', PieceType.KNIGHT, Color.WHITE, { file: 1, rank: 0 });
    
    piece.split({ file: 1, rank: 0 }, [{ file: 2, rank: 2 }, { file: 0, rank: 2 }]);
    
    expect(piece.isSuperposed).toBe(true);
    expect(piece.positions.length).toBe(2);
  });

  test('split divide probabilidades', () => {
    const piece = new QuantumPiece('wn1', PieceType.KNIGHT, Color.WHITE, { file: 1, rank: 0 });
    
    piece.split({ file: 1, rank: 0 }, [{ file: 2, rank: 2 }, { file: 0, rank: 2 }]);
    
    // La suma de probabilidades debe ser aproximadamente 1
    const totalProb = piece.getProbability({ file: 2, rank: 2 }) + 
                      piece.getProbability({ file: 0, rank: 2 });
    
    expect(totalProb).toBeCloseTo(1, 5);
  });

  test('split a 3 posiciones', () => {
    const piece = new QuantumPiece('wn1', PieceType.KNIGHT, Color.WHITE, { file: 1, rank: 0 });
    
    piece.split({ file: 1, rank: 0 }, [
      { file: 2, rank: 2 }, 
      { file: 0, rank: 2 },
      { file: 3, rank: 1 }
    ]);
    
    expect(piece.positions.length).toBe(3);
  });

  test('split marca pieza como movida', () => {
    const piece = new QuantumPiece('wn1', PieceType.KNIGHT, Color.WHITE, { file: 1, rank: 0 });
    
    piece.split({ file: 1, rank: 0 }, [{ file: 2, rank: 2 }, { file: 0, rank: 2 }]);
    
    expect(piece.hasMoved).toBe(true);
  });
});

describe('QuantumPiece - Collapse', () => {
  test('collapse devuelve una posición', () => {
    const piece = new QuantumPiece('wn1', PieceType.KNIGHT, Color.WHITE, { file: 1, rank: 0 });
    piece.split({ file: 1, rank: 0 }, [{ file: 2, rank: 2 }, { file: 0, rank: 2 }]);
    
    const result = piece.collapse();
    
    expect(result).not.toBeNull();
    expect(piece.isSuperposed).toBe(false);
    expect(piece.positions.length).toBe(1);
  });

  test('después del collapse la pieza está en la posición colapsada', () => {
    const piece = new QuantumPiece('wn1', PieceType.KNIGHT, Color.WHITE, { file: 1, rank: 0 });
    piece.split({ file: 1, rank: 0 }, [{ file: 2, rank: 2 }, { file: 0, rank: 2 }]);
    
    const result = piece.collapse();
    
    expect(piece.positions[0]).toEqual(result);
    expect(piece.getProbability(result!)).toBe(1);
  });
});

describe('QuantumPiece - Entrelazamiento', () => {
  test('entangleWith agrega pieza entrelazada', () => {
    const piece = new QuantumPiece('wp1', PieceType.PAWN, Color.WHITE, { file: 0, rank: 1 });
    
    piece.entangleWith('wp2');
    
    expect(piece.isEntangled).toBe(true);
    expect(piece.entangledPieces).toContain('wp2');
  });

  test('disentangleFrom elimina entrelazamiento', () => {
    const piece = new QuantumPiece('wp1', PieceType.PAWN, Color.WHITE, { file: 0, rank: 1 });
    piece.entangleWith('wp2');
    
    piece.disentangleFrom('wp2');
    
    expect(piece.isEntangled).toBe(false);
    expect(piece.entangledPieces.length).toBe(0);
  });
});

describe('QuantumPiece - Captura', () => {
  test('markCaptured marca la pieza como capturada', () => {
    const piece = new QuantumPiece('bp1', PieceType.PAWN, Color.BLACK, { file: 0, rank: 6 });
    
    piece.markCaptured();
    
    expect(piece.captured).toBe(true);
  });

  test('markCaptured elimina entrelazamientos', () => {
    const piece = new QuantumPiece('bp1', PieceType.PAWN, Color.BLACK, { file: 0, rank: 6 });
    piece.entangleWith('bp2');
    
    piece.markCaptured();
    
    expect(piece.isEntangled).toBe(false);
  });
});

describe('QuantumPiece - Símbolos', () => {
  test('getSymbol devuelve símbolo correcto para blancas', () => {
    const king = new QuantumPiece('wk', PieceType.KING, Color.WHITE, { file: 4, rank: 0 });
    expect(king.getSymbol()).toBe('♔');
    
    const queen = new QuantumPiece('wq', PieceType.QUEEN, Color.WHITE, { file: 3, rank: 0 });
    expect(queen.getSymbol()).toBe('♕');
  });

  test('getSymbol devuelve símbolo correcto para negras', () => {
    const king = new QuantumPiece('bk', PieceType.KING, Color.BLACK, { file: 4, rank: 7 });
    expect(king.getSymbol()).toBe('♚');
    
    const queen = new QuantumPiece('bq', PieceType.QUEEN, Color.BLACK, { file: 3, rank: 7 });
    expect(queen.getSymbol()).toBe('♛');
  });

  test('getFENChar devuelve carácter FEN correcto', () => {
    const whiteKing = new QuantumPiece('wk', PieceType.KING, Color.WHITE, { file: 4, rank: 0 });
    expect(whiteKing.getFENChar()).toBe('K');
    
    const blackKing = new QuantumPiece('bk', PieceType.KING, Color.BLACK, { file: 4, rank: 7 });
    expect(blackKing.getFENChar()).toBe('k');
  });
});

describe('QuantumPiece - Clone', () => {
  test('clone crea copia independiente', () => {
    const original = new QuantumPiece('wp1', PieceType.PAWN, Color.WHITE, { file: 0, rank: 1 });
    const cloned = original.clone();
    
    expect(cloned.id).toBe(original.id);
    expect(cloned.type).toBe(original.type);
    expect(cloned.color).toBe(original.color);
    expect(cloned.positions).toEqual(original.positions);
  });

  test('modificar clone no afecta original', () => {
    const original = new QuantumPiece('wp1', PieceType.PAWN, Color.WHITE, { file: 0, rank: 1 });
    const cloned = original.clone();
    
    cloned.classicalMove({ file: 0, rank: 1 }, { file: 0, rank: 2 });
    
    expect(original.positions[0]).toEqual({ file: 0, rank: 1 });
    expect(cloned.positions[0]).toEqual({ file: 0, rank: 2 });
  });

  test('clone preserva estado de superposición', () => {
    const original = new QuantumPiece('wn1', PieceType.KNIGHT, Color.WHITE, { file: 1, rank: 0 });
    original.split({ file: 1, rank: 0 }, [{ file: 2, rank: 2 }, { file: 0, rank: 2 }]);
    
    const cloned = original.clone();
    
    expect(cloned.isSuperposed).toBe(original.isSuperposed);
    expect(cloned.positions.length).toBe(original.positions.length);
  });
});

describe('PieceFactory', () => {
  beforeEach(() => {
    PieceFactory.resetCounter();
  });

  test('createPiece crea pieza con ID único', () => {
    const piece1 = PieceFactory.createPiece(PieceType.PAWN, Color.WHITE, { file: 0, rank: 1 });
    const piece2 = PieceFactory.createPiece(PieceType.PAWN, Color.WHITE, { file: 1, rank: 1 });
    
    expect(piece1.id).not.toBe(piece2.id);
  });

  test('createPieceWithId crea pieza con ID específico', () => {
    const piece = PieceFactory.createPieceWithId('custom-id', PieceType.QUEEN, Color.BLACK, { file: 3, rank: 7 });
    
    expect(piece.id).toBe('custom-id');
  });

  test('resetCounter reinicia el contador', () => {
    PieceFactory.createPiece(PieceType.PAWN, Color.WHITE, { file: 0, rank: 1 });
    PieceFactory.createPiece(PieceType.PAWN, Color.WHITE, { file: 1, rank: 1 });
    PieceFactory.resetCounter();
    const piece = PieceFactory.createPiece(PieceType.PAWN, Color.WHITE, { file: 2, rank: 1 });
    
    expect(piece.id).toContain('0');
  });
});
