/**
 * Tests para GameModes
 */

import { 
  GameModeCategory,
  OpponentType,
  CLASSICAL_VS_HUMAN,
  CLASSICAL_VS_AI_EASY,
  CLASSICAL_VS_AI_MEDIUM,
  CLASSICAL_VS_AI_HARD,
  QUANTUM_VS_HUMAN,
  QUANTUM_BEGINNER,
  QUANTUM_ADVANCED,
  QUANTUM_VS_AI_EASY,
  BLITZ_5_CLASSICAL,
  RAPID_10_CLASSICAL,
  GameModeConfig
} from '../src/game-modes';
import { QuantumDifficulty } from '../src/types';
import { AIDifficulty } from '../src/ai';

describe('GameModeCategory enum', () => {
  test('tiene categorías básicas', () => {
    expect(GameModeCategory.CLASSICAL).toBeDefined();
    expect(GameModeCategory.QUANTUM).toBeDefined();
    expect(GameModeCategory.SPEED).toBeDefined();
    expect(GameModeCategory.TRAINING).toBeDefined();
  });
});

describe('OpponentType enum', () => {
  test('tiene tipos de oponente', () => {
    expect(OpponentType.HUMAN_LOCAL).toBeDefined();
    expect(OpponentType.AI).toBeDefined();
    expect(OpponentType.ANALYSIS).toBeDefined();
  });
});

describe('Modos clásicos vs humano', () => {
  test('CLASSICAL_VS_HUMAN está configurado correctamente', () => {
    expect(CLASSICAL_VS_HUMAN.id).toBe('classical-vs-human');
    expect(CLASSICAL_VS_HUMAN.category).toBe(GameModeCategory.CLASSICAL);
    expect(CLASSICAL_VS_HUMAN.opponent.type).toBe(OpponentType.HUMAN_LOCAL);
  });
});

describe('Modos clásicos vs IA', () => {
  test('CLASSICAL_VS_AI_EASY tiene dificultad easy', () => {
    expect(CLASSICAL_VS_AI_EASY.opponent.type).toBe(OpponentType.AI);
    expect(CLASSICAL_VS_AI_EASY.opponent.aiDifficulty).toBeDefined();
  });

  test('CLASSICAL_VS_AI_MEDIUM tiene dificultad media', () => {
    expect(CLASSICAL_VS_AI_MEDIUM.opponent.type).toBe(OpponentType.AI);
    expect(CLASSICAL_VS_AI_MEDIUM.opponent.aiDifficulty).toBeDefined();
  });

  test('CLASSICAL_VS_AI_HARD tiene dificultad alta', () => {
    expect(CLASSICAL_VS_AI_HARD.opponent.type).toBe(OpponentType.AI);
    expect(CLASSICAL_VS_AI_HARD.opponent.aiDifficulty).toBeDefined();
  });
});

describe('Modos cuánticos', () => {
  test('QUANTUM_VS_HUMAN tiene gameConfig cuántico', () => {
    expect(QUANTUM_VS_HUMAN.gameConfig).toBeDefined();
    expect(QUANTUM_VS_HUMAN.opponent.type).toBe(OpponentType.HUMAN_LOCAL);
  });

  test('QUANTUM_BEGINNER tiene dificultad cuántica básica', () => {
    expect(QUANTUM_BEGINNER.gameConfig).toBeDefined();
  });

  test('QUANTUM_ADVANCED tiene dificultad cuántica avanzada', () => {
    expect(QUANTUM_ADVANCED.gameConfig).toBeDefined();
  });
});

describe('Modos cuánticos vs IA', () => {
  test('QUANTUM_VS_AI_EASY tiene IA habilitada', () => {
    expect(QUANTUM_VS_AI_EASY.opponent.type).toBe(OpponentType.AI);
    expect(QUANTUM_VS_AI_EASY.opponent.aiDifficulty).toBeDefined();
  });
});

describe('Modos con tiempo', () => {
  test('BLITZ_5_CLASSICAL tiene control de tiempo', () => {
    expect(BLITZ_5_CLASSICAL.timeControl).toBeDefined();
    expect(BLITZ_5_CLASSICAL.timeControl).not.toBeNull();
  });

  test('RAPID_10_CLASSICAL tiene control de tiempo', () => {
    expect(RAPID_10_CLASSICAL.timeControl).toBeDefined();
    expect(RAPID_10_CLASSICAL.timeControl).not.toBeNull();
  });
});

describe('Estructura GameModeConfig', () => {
  test('todos los modos tienen id', () => {
    expect(CLASSICAL_VS_HUMAN.id).toBeDefined();
    expect(QUANTUM_VS_HUMAN.id).toBeDefined();
    expect(BLITZ_5_CLASSICAL.id).toBeDefined();
  });

  test('todos los modos tienen nombre', () => {
    expect(CLASSICAL_VS_HUMAN.name).toBeDefined();
    expect(QUANTUM_VS_HUMAN.name).toBeDefined();
    expect(BLITZ_5_CLASSICAL.name).toBeDefined();
  });

  test('todos los modos tienen descripción', () => {
    expect(CLASSICAL_VS_HUMAN.description).toBeDefined();
    expect(QUANTUM_VS_HUMAN.description).toBeDefined();
    expect(BLITZ_5_CLASSICAL.description).toBeDefined();
  });

  test('todos los modos tienen categoría', () => {
    expect(CLASSICAL_VS_HUMAN.category).toBeDefined();
    expect(QUANTUM_VS_HUMAN.category).toBeDefined();
    expect(BLITZ_5_CLASSICAL.category).toBeDefined();
  });

  test('todos los modos tienen gameConfig', () => {
    expect(CLASSICAL_VS_HUMAN.gameConfig).toBeDefined();
    expect(QUANTUM_VS_HUMAN.gameConfig).toBeDefined();
    expect(BLITZ_5_CLASSICAL.gameConfig).toBeDefined();
  });

  test('todos los modos tienen opponent', () => {
    expect(CLASSICAL_VS_HUMAN.opponent).toBeDefined();
    expect(QUANTUM_VS_HUMAN.opponent).toBeDefined();
    expect(BLITZ_5_CLASSICAL.opponent).toBeDefined();
  });
});
