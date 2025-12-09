/**
 * Tests para Types
 */

import { 
  Color, 
  PieceType, 
  Position,
  QuantumDifficulty,
  GameMode,
  positionToNotation,
  notationToPosition,
  isValidPosition,
  positionsEqual
} from '../src/types';

describe('Color enum', () => {
  test('contiene WHITE y BLACK', () => {
    expect(Color.WHITE).toBe('white');
    expect(Color.BLACK).toBe('black');
  });
});

describe('PieceType enum', () => {
  test('contiene todos los tipos de piezas', () => {
    expect(PieceType.KING).toBe('king');
    expect(PieceType.QUEEN).toBe('queen');
    expect(PieceType.ROOK).toBe('rook');
    expect(PieceType.BISHOP).toBe('bishop');
    expect(PieceType.KNIGHT).toBe('knight');
    expect(PieceType.PAWN).toBe('pawn');
  });
});

describe('QuantumDifficulty enum', () => {
  test('contiene todos los niveles', () => {
    expect(QuantumDifficulty.CLASSICAL).toBeDefined();
    expect(QuantumDifficulty.BEGINNER).toBeDefined();
    expect(QuantumDifficulty.INTERMEDIATE).toBeDefined();
    expect(QuantumDifficulty.ADVANCED).toBeDefined();
    expect(QuantumDifficulty.EXPERT).toBeDefined();
  });
});

describe('GameMode enum', () => {
  test('contiene todos los modos', () => {
    expect(GameMode.STANDARD).toBeDefined();
    expect(GameMode.QUANTUM_ONLY).toBeDefined();
    expect(GameMode.TUTORIAL).toBeDefined();
    expect(GameMode.PUZZLE).toBeDefined();
    expect(GameMode.ANALYSIS).toBeDefined();
  });
});

describe('positionToNotation', () => {
  test('convierte posición a notación', () => {
    expect(positionToNotation({ file: 0, rank: 0 })).toBe('a1');
    expect(positionToNotation({ file: 4, rank: 3 })).toBe('e4');
    expect(positionToNotation({ file: 7, rank: 7 })).toBe('h8');
  });

  test('convierte todas las esquinas', () => {
    expect(positionToNotation({ file: 0, rank: 0 })).toBe('a1');
    expect(positionToNotation({ file: 7, rank: 0 })).toBe('h1');
    expect(positionToNotation({ file: 0, rank: 7 })).toBe('a8');
    expect(positionToNotation({ file: 7, rank: 7 })).toBe('h8');
  });
});

describe('notationToPosition', () => {
  test('convierte notación a posición', () => {
    expect(notationToPosition('a1')).toEqual({ file: 0, rank: 0 });
    expect(notationToPosition('e4')).toEqual({ file: 4, rank: 3 });
    expect(notationToPosition('h8')).toEqual({ file: 7, rank: 7 });
  });

  test('es inversa de positionToNotation', () => {
    const pos = { file: 3, rank: 5 };
    const notation = positionToNotation(pos);
    const result = notationToPosition(notation);
    
    expect(result).toEqual(pos);
  });
});

describe('isValidPosition', () => {
  test('acepta posiciones válidas', () => {
    expect(isValidPosition({ file: 0, rank: 0 })).toBe(true);
    expect(isValidPosition({ file: 4, rank: 4 })).toBe(true);
    expect(isValidPosition({ file: 7, rank: 7 })).toBe(true);
  });

  test('rechaza posiciones fuera del tablero', () => {
    expect(isValidPosition({ file: -1, rank: 0 })).toBe(false);
    expect(isValidPosition({ file: 0, rank: -1 })).toBe(false);
    expect(isValidPosition({ file: 8, rank: 0 })).toBe(false);
    expect(isValidPosition({ file: 0, rank: 8 })).toBe(false);
  });
});

describe('positionsEqual', () => {
  test('posiciones iguales retornan true', () => {
    expect(positionsEqual({ file: 0, rank: 0 }, { file: 0, rank: 0 })).toBe(true);
    expect(positionsEqual({ file: 4, rank: 4 }, { file: 4, rank: 4 })).toBe(true);
  });

  test('posiciones diferentes retornan false', () => {
    expect(positionsEqual({ file: 0, rank: 0 }, { file: 1, rank: 0 })).toBe(false);
    expect(positionsEqual({ file: 0, rank: 0 }, { file: 0, rank: 1 })).toBe(false);
    expect(positionsEqual({ file: 3, rank: 4 }, { file: 4, rank: 3 })).toBe(false);
  });
});
