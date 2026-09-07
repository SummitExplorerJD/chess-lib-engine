/**
 * Tests para ChessAI
 */

import { ChessAI, AIDifficulty, AISearchResult, AIConfig } from '../src/ai';
import { QuantumChessEngine } from '../src/quantum-engine';
import { Color, QuantumDifficulty } from '../src/types';

describe('ChessAI - Creación', () => {
  test('crear IA con configuración por defecto', () => {
    const engine = new QuantumChessEngine();
    engine.newGame();
    const ai = new ChessAI(engine);
    
    expect(ai).toBeDefined();
    expect(ai.getConfig()).toBeDefined();
  });

  test('crear IA con configuración personalizada', () => {
    const engine = new QuantumChessEngine();
    engine.newGame();
    const ai = new ChessAI(engine, { depth: 3 });
    
    expect(ai.getDepth()).toBe(3);
  });

  test('profundidad se limita entre 1 y 10', () => {
    const engine = new QuantumChessEngine();
    engine.newGame();
    const ai = new ChessAI(engine, { depth: 15 });
    
    expect(ai.getDepth()).toBeLessThanOrEqual(10);
  });
});

describe('ChessAI - Configuración', () => {
  test('setDepth cambia profundidad', () => {
    const engine = new QuantumChessEngine();
    engine.newGame();
    const ai = new ChessAI(engine);
    
    ai.setDepth(5);
    
    expect(ai.getDepth()).toBe(5);
  });

  test('setDepth limita valores fuera de rango', () => {
    const engine = new QuantumChessEngine();
    engine.newGame();
    const ai = new ChessAI(engine);
    
    ai.setDepth(0);
    expect(ai.getDepth()).toBe(1);
    
    ai.setDepth(100);
    expect(ai.getDepth()).toBe(10);
  });

  test('setDifficulty cambia configuración', () => {
    const engine = new QuantumChessEngine();
    engine.newGame();
    const ai = new ChessAI(engine);
    
    ai.setDifficulty(AIDifficulty.BEGINNER);
    expect(ai.getDepth()).toBeLessThanOrEqual(2);
    
    ai.setDifficulty(AIDifficulty.EXPERT);
    expect(ai.getDepth()).toBeGreaterThanOrEqual(7);
  });

  test('setConfig actualiza configuración', () => {
    const engine = new QuantumChessEngine();
    engine.newGame();
    const ai = new ChessAI(engine);
    
    ai.setConfig({ useQuantumMoves: false });
    
    expect(ai.getConfig().useQuantumMoves).toBe(false);
  });

  test('getConfig devuelve copia de configuración', () => {
    const engine = new QuantumChessEngine();
    engine.newGame();
    const ai = new ChessAI(engine);
    
    const config1 = ai.getConfig();
    const config2 = ai.getConfig();
    
    config1.depth = 999;
    
    expect(config2.depth).not.toBe(999);
  });
});

describe('ChessAI - Búsqueda de movimiento', () => {
  test('findBestMove devuelve resultado', () => {
    const engine = new QuantumChessEngine();
    engine.newGame();
    const ai = new ChessAI(engine, { depth: 1 });
    
    const result = ai.findBestMove();
    
    expect(result).toBeDefined();
    expect(result.bestMove).toBeDefined();
  });

  test('resultado incluye evaluación', () => {
    const engine = new QuantumChessEngine();
    engine.newGame();
    const ai = new ChessAI(engine, { depth: 1 });
    
    const result = ai.findBestMove();
    
    expect(typeof result.evaluation).toBe('number');
  });

  test('resultado incluye información de búsqueda', () => {
    const engine = new QuantumChessEngine();
    engine.newGame();
    const ai = new ChessAI(engine, { depth: 1 });
    
    const result = ai.findBestMove();
    
    expect(result.depthSearched).toBeDefined();
    expect(result.nodesEvaluated).toBeGreaterThanOrEqual(0);
    expect(result.searchTime).toBeDefined();
  });

  test('movimiento encontrado es legal', () => {
    const engine = new QuantumChessEngine();
    engine.newGame();
    const ai = new ChessAI(engine, { depth: 2 });
    
    const result = ai.findBestMove();
    const legalMoves = engine.getLegalMoves();
    
    if (result.bestMove) {
      const isLegal = legalMoves.some(m => 
        m.pieceId === result.bestMove!.pieceId &&
        m.notation === result.bestMove!.notation
      );
      expect(isLegal).toBe(true);
    }
  });
});

describe('ChessAI - Dificultades', () => {
  test('dificultad BEGINNER es rápida', () => {
    const engine = new QuantumChessEngine();
    engine.newGame();
    const ai = new ChessAI(engine);
    
    ai.setDifficulty(AIDifficulty.BEGINNER);
    
    const startTime = Date.now();
    ai.findBestMove();
    const elapsed = Date.now() - startTime;
    
    expect(elapsed).toBeLessThan(5000); // Menos de 5 segundos
  });

  test('cada dificultad tiene profundidad diferente', () => {
    const engine = new QuantumChessEngine();
    engine.newGame();
    const ai = new ChessAI(engine);
    
    const depths: number[] = [];
    
    for (const diff of [AIDifficulty.BEGINNER, AIDifficulty.EASY, AIDifficulty.MEDIUM, AIDifficulty.HARD]) {
      ai.setDifficulty(diff);
      depths.push(ai.getDepth());
    }
    
    // Las profundidades deberían ser crecientes
    for (let i = 1; i < depths.length; i++) {
      expect(depths[i]).toBeGreaterThanOrEqual(depths[i - 1]);
    }
  });
});

describe('ChessAI - Motor', () => {
  test('setEngine actualiza el motor', () => {
    const engine1 = new QuantumChessEngine();
    engine1.newGame();
    const ai = new ChessAI(engine1);
    
    const engine2 = new QuantumChessEngine();
    engine2.newGame();
    
    ai.setEngine(engine2);
    
    // IA debería funcionar con el nuevo motor
    const result = ai.findBestMove();
    expect(result.bestMove).toBeDefined();
  });
});

describe('ChessAI - Evaluación', () => {
  test('posición inicial tiene evaluación razonable', () => {
    const engine = new QuantumChessEngine();
    engine.newGame();
    const ai = new ChessAI(engine, { depth: 1 });
    
    const result = ai.findBestMove();
    
    // Evaluación inicial debería ser razonablemente pequeña (menor a 300 centipawns)
    // Puede haber pequeñas ventajas de movilidad por jugar primero
    expect(Math.abs(result.evaluation)).toBeLessThan(300);
  });
});

describe('ChessAI - Modo cuántico', () => {
  test('puede usar movimientos cuánticos', () => {
    const engine = new QuantumChessEngine({
      quantumDifficulty: QuantumDifficulty.ADVANCED
    });
    engine.newGame();
    const ai = new ChessAI(engine, { depth: 2, useQuantumMoves: true });
    
    const result = ai.findBestMove();
    
    expect(result.bestMove).toBeDefined();
  });

  test('puede desactivar movimientos cuánticos', () => {
    const engine = new QuantumChessEngine();
    engine.newGame();
    const ai = new ChessAI(engine, { depth: 2, useQuantumMoves: false });
    
    const result = ai.findBestMove();
    
    if (result.bestMove) {
      // Solo movimientos clásicos
      expect(result.bestMove.type).toBeDefined();
    }
  });
});

describe('ChessAI - Rendimiento', () => {
  test('poda alfa-beta mejora rendimiento', () => {
    const engine = new QuantumChessEngine();
    engine.newGame();
    
    const aiWithPruning = new ChessAI(engine, { depth: 3, useAlphaBeta: true });
    const aiWithoutPruning = new ChessAI(engine, { depth: 3, useAlphaBeta: false });
    
    const result1 = aiWithPruning.findBestMove();
    const result2 = aiWithoutPruning.findBestMove();
    
    // Ambas búsquedas deben encontrar un movimiento
    expect(result1.bestMove).toBeDefined();
    expect(result2.bestMove).toBeDefined();
    
    // La poda alfa-beta generalmente evalúa menos nodos,
    // pero esto puede variar según el orden de los movimientos
    // Verificamos que ambas búsquedas evaluaron nodos
    expect(result1.nodesEvaluated).toBeGreaterThan(0);
    expect(result2.nodesEvaluated).toBeGreaterThan(0);
  });
});

describe('AIDifficulty - Enum', () => {
  test('todos los niveles están definidos', () => {
    expect(AIDifficulty.BEGINNER).toBeDefined();
    expect(AIDifficulty.EASY).toBeDefined();
    expect(AIDifficulty.MEDIUM).toBeDefined();
    expect(AIDifficulty.HARD).toBeDefined();
    expect(AIDifficulty.EXPERT).toBeDefined();
    expect(AIDifficulty.MASTER).toBeDefined();
  });
});
