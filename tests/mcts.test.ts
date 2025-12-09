/**
 * Tests para MCTS (Monte Carlo Tree Search)
 */

import { MonteCarloTreeSearch, ParallelMCTS, MCTSWithRAVE } from '../src/mcts';
import { QuantumChessEngine } from '../src/quantum-engine';

describe('MonteCarloTreeSearch - Creación', () => {
  test('crear MCTS con configuración por defecto', () => {
    const mcts = new MonteCarloTreeSearch();
    
    expect(mcts).toBeDefined();
  });

  test('crear MCTS con configuración personalizada', () => {
    const mcts = new MonteCarloTreeSearch({
      explorationConstant: 1.4,
      maxIterations: 1000,
      maxTime: 1000
    });
    
    expect(mcts).toBeDefined();
  });
});

describe('MonteCarloTreeSearch - Búsqueda', () => {
  test('findBestMove devuelve resultado', () => {
    const engine = new QuantumChessEngine();
    engine.newGame();
    const mcts = new MonteCarloTreeSearch({
      maxIterations: 100,
      maxTime: 500
    });
    
    const result = mcts.findBestMove(engine);
    
    expect(result).toBeDefined();
    expect(result.totalSimulations).toBeGreaterThanOrEqual(0);
  });

  test('resultado tiene estructura correcta', () => {
    const engine = new QuantumChessEngine();
    engine.newGame();
    const mcts = new MonteCarloTreeSearch({
      maxIterations: 50,
      maxTime: 200
    });
    
    const result = mcts.findBestMove(engine);
    
    expect(result.rootVisits).toBeDefined();
    expect(result.winRate).toBeDefined();
    expect(result.confidence).toBeDefined();
    expect(result.principalVariation).toBeDefined();
  });

  test('encuentra movimiento en posición inicial', () => {
    const engine = new QuantumChessEngine();
    engine.newGame();
    const mcts = new MonteCarloTreeSearch({
      maxIterations: 200,
      maxTime: 1000
    });
    
    const result = mcts.findBestMove(engine);
    
    // Debería encontrar al menos un movimiento
    expect(result.bestMove !== null || result.totalSimulations === 0).toBe(true);
  });
});

describe('MonteCarloTreeSearch - Estadísticas', () => {
  test('acumula simulaciones', () => {
    const engine = new QuantumChessEngine();
    engine.newGame();
    const mcts = new MonteCarloTreeSearch({
      maxIterations: 100,
      maxTime: 500
    });
    
    const result = mcts.findBestMove(engine);
    
    expect(result.totalSimulations).toBeGreaterThan(0);
  });

  test('winRate está entre 0 y 1', () => {
    const engine = new QuantumChessEngine();
    engine.newGame();
    const mcts = new MonteCarloTreeSearch({
      maxIterations: 100,
      maxTime: 500
    });
    
    const result = mcts.findBestMove(engine);
    
    expect(result.winRate).toBeGreaterThanOrEqual(0);
    expect(result.winRate).toBeLessThanOrEqual(1);
  });
});

describe('ParallelMCTS - Creación', () => {
  test('crear ParallelMCTS', () => {
    const pmcts = new ParallelMCTS({
      numWorkers: 2
    });
    
    expect(pmcts).toBeDefined();
  });
});

describe('MCTSWithRAVE - Creación', () => {
  test('crear MCTSWithRAVE', () => {
    const mcts = new MCTSWithRAVE();
    
    expect(mcts).toBeDefined();
  });

  test('MCTSWithRAVE hereda de MonteCarloTreeSearch', () => {
    const mcts = new MCTSWithRAVE();
    
    expect(mcts).toBeInstanceOf(MonteCarloTreeSearch);
  });
});

describe('MCTS - Configuración', () => {
  test('respeta maxIterations', () => {
    const engine = new QuantumChessEngine();
    engine.newGame();
    const maxIter = 50;
    const mcts = new MonteCarloTreeSearch({
      maxIterations: maxIter,
      maxTime: 10000 // Alto para que no sea limitante
    });
    
    const result = mcts.findBestMove(engine);
    
    // Las iteraciones no deberían exceder maxIterations significativamente
    expect(result.totalSimulations).toBeLessThanOrEqual(maxIter + 10);
  });
});
