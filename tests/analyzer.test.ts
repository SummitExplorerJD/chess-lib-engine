/**
 * Tests para GameAnalyzer
 */

import { 
  GameAnalyzer,
  PositionEvaluation,
  MoveAnalysis,
  Threat,
  quickEvaluate,
  formatScore,
  createAnalyzer
} from '../src/analyzer';
import { QuantumChessEngine } from '../src/quantum-engine';
import { QuantumBoard } from '../src/quantum-board';
import { Color, PieceType } from '../src/types';

describe('GameAnalyzer - Creación', () => {
  test('crear analizador con tablero', () => {
    const board = new QuantumBoard();
    board.setupInitialPosition();
    const analyzer = new GameAnalyzer(board);
    
    expect(analyzer).toBeDefined();
  });

  test('createAnalyzer helper function', () => {
    const engine = new QuantumChessEngine();
    engine.newGame();
    
    const analyzer = createAnalyzer(engine);
    
    expect(analyzer).toBeDefined();
  });
});

describe('GameAnalyzer - Evaluación de posición', () => {
  test('evaluar posición inicial', () => {
    const board = new QuantumBoard();
    board.setupInitialPosition();
    const analyzer = new GameAnalyzer(board);
    
    const evaluation = analyzer.evaluatePosition(Color.WHITE);
    
    expect(evaluation).toBeDefined();
    expect(evaluation.score).toBeDefined();
    expect(typeof evaluation.score).toBe('number');
  });

  test('evaluación inicial es cercana a 0', () => {
    const board = new QuantumBoard();
    board.setupInitialPosition();
    const analyzer = new GameAnalyzer(board);
    
    const evaluation = analyzer.evaluatePosition(Color.WHITE);
    
    // Posición inicial debería ser aproximadamente igual
    expect(Math.abs(evaluation.score)).toBeLessThan(100);
  });

  test('evaluación incluye desglose', () => {
    const board = new QuantumBoard();
    board.setupInitialPosition();
    const analyzer = new GameAnalyzer(board);
    
    const evaluation = analyzer.evaluatePosition(Color.WHITE);
    
    expect(evaluation.breakdown).toBeDefined();
    expect(evaluation.breakdown.material).toBeDefined();
    expect(evaluation.breakdown.position).toBeDefined();
    expect(evaluation.breakdown.mobility).toBeDefined();
  });
});

describe('GameAnalyzer - Material', () => {
  test('evaluar material en posición inicial', () => {
    const board = new QuantumBoard();
    board.setupInitialPosition();
    const analyzer = new GameAnalyzer(board);
    
    const whiteEval = analyzer.evaluatePosition(Color.WHITE);
    const blackEval = analyzer.evaluatePosition(Color.BLACK);
    
    // Material debería ser igual en posición inicial
    expect(Math.abs(whiteEval.breakdown.material)).toBeLessThan(10);
  });

  test('ventaja material con dama extra', () => {
    const board = new QuantumBoard();
    board.addPiece(PieceType.KING, Color.WHITE, { file: 4, rank: 0 });
    board.addPiece(PieceType.QUEEN, Color.WHITE, { file: 3, rank: 0 });
    board.addPiece(PieceType.KING, Color.BLACK, { file: 4, rank: 7 });
    
    const analyzer = new GameAnalyzer(board);
    
    const evaluation = analyzer.evaluatePosition(Color.WHITE);
    
    // Blancas tienen ventaja material significativa
    expect(evaluation.breakdown.material).toBeGreaterThan(0);
  });
});

describe('GameAnalyzer - Amenazas', () => {
  test('analizar posición', () => {
    const board = new QuantumBoard();
    board.setupInitialPosition();
    const analyzer = new GameAnalyzer(board);
    
    const evaluation = analyzer.evaluatePosition(Color.WHITE);
    
    expect(evaluation).toBeDefined();
    expect(evaluation.score).toBeDefined();
  });
});

describe('GameAnalyzer - Control del centro', () => {
  test('evaluar posición incluye posición', () => {
    const board = new QuantumBoard();
    board.setupInitialPosition();
    const analyzer = new GameAnalyzer(board);
    
    const evaluation = analyzer.evaluatePosition(Color.WHITE);
    
    expect(evaluation.breakdown.position).toBeDefined();
    expect(typeof evaluation.breakdown.position).toBe('number');
  });
});

describe('GameAnalyzer - Movilidad', () => {
  test('evaluar posición incluye movilidad', () => {
    const board = new QuantumBoard();
    board.setupInitialPosition();
    const analyzer = new GameAnalyzer(board);
    
    const evaluation = analyzer.evaluatePosition(Color.WHITE);
    
    expect(evaluation.breakdown.mobility).toBeDefined();
    expect(typeof evaluation.breakdown.mobility).toBe('number');
  });
});

describe('GameAnalyzer - setBoard', () => {
  test('cambiar tablero del analizador', () => {
    const board1 = new QuantumBoard();
    board1.setupInitialPosition();
    const analyzer = new GameAnalyzer(board1);
    
    const board2 = new QuantumBoard();
    board2.addPiece(PieceType.KING, Color.WHITE, { file: 4, rank: 0 });
    board2.addPiece(PieceType.KING, Color.BLACK, { file: 4, rank: 7 });
    
    analyzer.setBoard(board2);
    
    // Debería evaluar el nuevo tablero
    const evaluation = analyzer.evaluatePosition(Color.WHITE);
    expect(evaluation).toBeDefined();
  });
});

describe('quickEvaluate helper', () => {
  test('evalúa rápidamente una posición', () => {
    const engine = new QuantumChessEngine();
    engine.newGame();
    
    const evaluation = quickEvaluate(engine);
    
    expect(evaluation).toBeDefined();
    expect(evaluation.score).toBeDefined();
  });
});

describe('formatScore helper', () => {
  test('formatea puntuación positiva', () => {
    const formatted = formatScore(150);
    
    expect(formatted).toContain('+');
  });

  test('formatea puntuación negativa', () => {
    const formatted = formatScore(-150);
    
    expect(formatted).toContain('-');
  });

  test('formatea cero', () => {
    const formatted = formatScore(0);
    
    expect(formatted).toBeDefined();
  });
});
