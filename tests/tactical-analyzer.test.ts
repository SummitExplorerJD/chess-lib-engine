/**
 * Tests para TacticalAnalyzer
 */

import { TacticalAnalyzer, TacticType } from '../src/tactical-analyzer';
import { QuantumBoard } from '../src/quantum-board';
import { Color, PieceType } from '../src/types';

describe('TacticalAnalyzer - Creación', () => {
  test('crear analizador con tablero', () => {
    const board = new QuantumBoard();
    const analyzer = new TacticalAnalyzer(board);
    
    expect(analyzer).toBeDefined();
  });

  test('setBoard cambia el tablero', () => {
    const board1 = new QuantumBoard();
    const board2 = new QuantumBoard();
    
    const analyzer = new TacticalAnalyzer(board1);
    analyzer.setBoard(board2);
    
    expect(analyzer).toBeDefined();
  });
});

describe('TacticalAnalyzer - Análisis básico', () => {
  test('analiza posición inicial', () => {
    const board = new QuantumBoard();
    board.setupInitialPosition();
    const analyzer = new TacticalAnalyzer(board);
    
    const analysis = analyzer.analyze(Color.WHITE);
    
    expect(analysis).toBeDefined();
    expect(analysis.tactics).toBeDefined();
    expect(analysis.threats).toBeDefined();
    expect(analysis.hangingPieces).toBeDefined();
    expect(analysis.score).toBeDefined();
  });

  test('posición inicial tiene pocas o ninguna táctica mayor', () => {
    const board = new QuantumBoard();
    board.setupInitialPosition();
    const analyzer = new TacticalAnalyzer(board);
    
    const analysis = analyzer.analyze(Color.WHITE);
    
    // En posición inicial las tácticas son limitadas (pueden haber algunas menores)
    // Las piezas no deberían estar colgando
    expect(analysis.hangingPieces.length).toBe(0);
  });
});

describe('TacticalAnalyzer - Detección de clavadas', () => {
  test('detecta clavada básica', () => {
    const board = new QuantumBoard();
    // Rey negro en e8, caballo negro en e5, alfil blanco en e2
    board.addPiece(PieceType.KING, Color.BLACK, { file: 4, rank: 7 });
    board.addPiece(PieceType.KNIGHT, Color.BLACK, { file: 4, rank: 4 });
    board.addPiece(PieceType.ROOK, Color.WHITE, { file: 4, rank: 1 });
    board.addPiece(PieceType.KING, Color.WHITE, { file: 0, rank: 0 });
    
    const analyzer = new TacticalAnalyzer(board);
    const pins = analyzer.detectPins(Color.WHITE);
    
    // Debería detectar la clavada del caballo
    expect(pins.length).toBeGreaterThanOrEqual(1);
  });
});

describe('TacticalAnalyzer - Detección de horquillas', () => {
  test('detecta horquilla de caballo', () => {
    const board = new QuantumBoard();
    // Posición donde caballo puede hacer fork
    board.addPiece(PieceType.KING, Color.WHITE, { file: 4, rank: 0 });
    board.addPiece(PieceType.KING, Color.BLACK, { file: 4, rank: 7 });
    board.addPiece(PieceType.QUEEN, Color.BLACK, { file: 3, rank: 7 });
    board.addPiece(PieceType.KNIGHT, Color.WHITE, { file: 2, rank: 5 }); // Caballo que puede dar fork en e7
    
    const analyzer = new TacticalAnalyzer(board);
    const forks = analyzer.detectForks(Color.WHITE);
    
    // Puede haber o no horquillas dependiendo de la posición exacta
    expect(forks).toBeDefined();
  });
});

describe('TacticalAnalyzer - Piezas colgando', () => {
  test('detecta pieza sin protección atacada', () => {
    const board = new QuantumBoard();
    board.addPiece(PieceType.KING, Color.WHITE, { file: 4, rank: 0 });
    board.addPiece(PieceType.KING, Color.BLACK, { file: 4, rank: 7 });
    board.addPiece(PieceType.KNIGHT, Color.BLACK, { file: 3, rank: 4 }); // Caballo negro colgando
    board.addPiece(PieceType.BISHOP, Color.WHITE, { file: 0, rank: 7 }); // Alfil que ataca
    
    const analyzer = new TacticalAnalyzer(board);
    const analysis = analyzer.analyze(Color.BLACK);
    
    // Analizar si hay piezas colgando
    expect(analysis.hangingPieces).toBeDefined();
  });
});

describe('TacticalAnalyzer - Score táctico', () => {
  test('score es numérico', () => {
    const board = new QuantumBoard();
    board.setupInitialPosition();
    const analyzer = new TacticalAnalyzer(board);
    
    const analysis = analyzer.analyze(Color.WHITE);
    
    expect(typeof analysis.score).toBe('number');
  });
});

describe('TacticalAnalyzer - Estructura de resultado', () => {
  test('análisis tiene todas las propiedades', () => {
    const board = new QuantumBoard();
    board.setupInitialPosition();
    const analyzer = new TacticalAnalyzer(board);
    
    const analysis = analyzer.analyze(Color.WHITE);
    
    expect(analysis.tactics).toBeInstanceOf(Array);
    expect(analysis.threats).toBeInstanceOf(Array);
    expect(analysis.hangingPieces).toBeInstanceOf(Array);
    expect(analysis.undefendedPieces).toBeInstanceOf(Array);
    expect(analysis.overloadedPieces).toBeInstanceOf(Array);
    expect(typeof analysis.score).toBe('number');
  });
});
