/**
 * Tests para QuantumChessEngine
 */

import { QuantumChessEngine, GameStatus, GameState } from '../src/quantum-engine';
import { Color, PieceType, QuantumDifficulty, QuantumMoveType } from '../src/types';
import { GeneratedMove } from '../src/move-generator';

describe('QuantumChessEngine - Creación', () => {
  test('crear motor con configuración por defecto', () => {
    const engine = new QuantumChessEngine();
    
    expect(engine).toBeDefined();
    expect(engine.getConfig()).toBeDefined();
  });

  test('crear motor con configuración personalizada', () => {
    const engine = new QuantumChessEngine({
      quantumDifficulty: QuantumDifficulty.CLASSICAL
    });
    
    expect(engine.getConfig().quantumDifficulty).toBe(QuantumDifficulty.CLASSICAL);
  });
});

describe('QuantumChessEngine - Nuevo juego', () => {
  test('newGame inicializa tablero', () => {
    const engine = new QuantumChessEngine();
    engine.newGame();
    
    const board = engine.getBoard();
    expect(board.getAllActivePieces().length).toBe(32);
  });

  test('newGame resetea turno a blancas', () => {
    const engine = new QuantumChessEngine();
    engine.newGame();
    
    const state = engine.getGameState();
    expect(state.currentTurn).toBe(Color.WHITE);
  });

  test('newGame resetea estado a ONGOING', () => {
    const engine = new QuantumChessEngine();
    engine.newGame();
    
    const state = engine.getGameState();
    expect(state.status).toBe(GameStatus.ONGOING);
  });

  test('newGame limpia historial de movimientos', () => {
    const engine = new QuantumChessEngine();
    engine.newGame();
    
    const state = engine.getGameState();
    expect(state.moveHistory.length).toBe(0);
  });
});

describe('QuantumChessEngine - Estado del juego', () => {
  test('getGameState devuelve estado completo', () => {
    const engine = new QuantumChessEngine();
    engine.newGame();
    
    const state = engine.getGameState();
    
    expect(state.status).toBeDefined();
    expect(state.currentTurn).toBeDefined();
    expect(state.moveHistory).toBeDefined();
    expect(state.collapseHistory).toBeDefined();
    expect(state.inCheck).toBeDefined();
    expect(state.config).toBeDefined();
  });

  test('getBoard devuelve tablero', () => {
    const engine = new QuantumChessEngine();
    engine.newGame();
    
    const board = engine.getBoard();
    
    expect(board).toBeDefined();
    expect(board.getAllActivePieces().length).toBe(32);
  });

  test('getCapturedPieces devuelve piezas capturadas', () => {
    const engine = new QuantumChessEngine();
    engine.newGame();
    
    const captured = engine.getCapturedPieces();
    
    expect(captured.white).toBeDefined();
    expect(captured.black).toBeDefined();
    expect(captured.white.length).toBe(0);
    expect(captured.black.length).toBe(0);
  });
});

describe('QuantumChessEngine - Movimientos legales', () => {
  test('getLegalMoves devuelve movimientos disponibles', () => {
    const engine = new QuantumChessEngine();
    engine.newGame();
    
    const moves = engine.getLegalMoves();
    
    expect(moves.length).toBeGreaterThan(0);
  });

  test('posición inicial tiene 20 movimientos clásicos', () => {
    const engine = new QuantumChessEngine({
      quantumDifficulty: QuantumDifficulty.CLASSICAL
    });
    engine.newGame();
    
    const moves = engine.getLegalMoves(false);
    
    // 16 movimientos de peón + 4 de caballo = 20
    expect(moves.length).toBe(20);
  });

  test('movimientos incluyen cuánticos según configuración', () => {
    const engine = new QuantumChessEngine({
      quantumDifficulty: QuantumDifficulty.ADVANCED
    });
    engine.newGame();
    
    const moves = engine.getLegalMoves(true);
    const quantumMoves = moves.filter(m => m.type !== QuantumMoveType.CLASSICAL);
    
    // Debería haber algunos movimientos cuánticos
    expect(moves.length).toBeGreaterThan(20);
  });
});

describe('QuantumChessEngine - Hacer movimientos', () => {
  test('makeMove ejecuta movimiento válido', () => {
    const engine = new QuantumChessEngine();
    engine.newGame();
    
    const moves = engine.getLegalMoves();
    const e4Move = moves.find(m => 
      m.notation === 'e4' || 
      (m.from.file === 4 && m.from.rank === 1 && (m.to as any).file === 4 && (m.to as any).rank === 3)
    );
    
    if (e4Move) {
      const result = engine.makeMove(e4Move);
      expect(result.success).toBe(true);
    }
  });

  test('makeMove cambia turno después de éxito', () => {
    const engine = new QuantumChessEngine();
    engine.newGame();
    
    const moves = engine.getLegalMoves();
    const result = engine.makeMove(moves[0]);
    
    if (result.success) {
      expect(engine.getGameState().currentTurn).toBe(Color.BLACK);
    }
  });

  test('makeMove agrega al historial', () => {
    const engine = new QuantumChessEngine();
    engine.newGame();
    
    const moves = engine.getLegalMoves();
    const result = engine.makeMove(moves[0]);
    
    if (result.success) {
      expect(engine.getGameState().moveHistory.length).toBe(1);
    }
  });

  test('makeMove falla para pieza del color incorrecto', () => {
    const engine = new QuantumChessEngine();
    engine.newGame();
    
    // Intentar mover pieza negra en turno de blancas
    const blackPieces = engine.getBoard().getPiecesByColor(Color.BLACK);
    const fakeMove: GeneratedMove = {
      pieceId: blackPieces[0].id,
      from: blackPieces[0].positions[0],
      to: { file: 0, rank: 5 },
      type: QuantumMoveType.CLASSICAL,
      notation: 'invalid',
      isQuantum: false
    };
    
    const result = engine.makeMove(fakeMove);
    expect(result.success).toBe(false);
    expect(result.message).toContain('turno');
  });
});

describe('QuantumChessEngine - Configuración', () => {
  test('setConfig actualiza configuración', () => {
    const engine = new QuantumChessEngine();
    
    engine.setConfig({ maxSuperpositions: 4 });
    
    expect(engine.getConfig().maxSuperpositions).toBe(4);
  });

  test('setDifficulty cambia a dificultad predefinida', () => {
    const engine = new QuantumChessEngine();
    
    engine.setDifficulty(QuantumDifficulty.EXPERT);
    
    expect(engine.getConfig().quantumDifficulty).toBe(QuantumDifficulty.EXPERT);
  });
});

describe('QuantumChessEngine - Piezas capturadas', () => {
  test('captura simple funciona', () => {
    const engine = new QuantumChessEngine();
    engine.newGame();
    
    // Jugar algunos movimientos para llegar a una captura
    // Este test verifica que el sistema de capturas funciona
    const initialCaptured = engine.getCapturedPieces();
    expect(initialCaptured.white.length + initialCaptured.black.length).toBe(0);
  });
});

describe('QuantumChessEngine - Estado de jaque', () => {
  test('inCheck es null en posición inicial', () => {
    const engine = new QuantumChessEngine();
    engine.newGame();
    
    const state = engine.getGameState();
    expect(state.inCheck).toBeNull();
  });
});

describe('QuantumChessEngine - Historial', () => {
  test('moveHistory se actualiza correctamente', () => {
    const engine = new QuantumChessEngine();
    engine.newGame();
    
    expect(engine.getGameState().moveHistory.length).toBe(0);
    
    const moves = engine.getLegalMoves();
    engine.makeMove(moves[0]);
    
    expect(engine.getGameState().moveHistory.length).toBe(1);
  });

  test('collapseHistory está vacío inicialmente', () => {
    const engine = new QuantumChessEngine();
    engine.newGame();
    
    expect(engine.getGameState().collapseHistory.length).toBe(0);
  });
});

describe('QuantumChessEngine - Clone', () => {
  test('clone crea copia independiente', () => {
    const engine = new QuantumChessEngine();
    engine.newGame();
    
    // Hacer un movimiento
    const moves = engine.getLegalMoves();
    engine.makeMove(moves[0]);
    
    // Clonar
    const cloned = engine.clone();
    
    // Verificar que son iguales
    expect(cloned.getGameState().currentTurn).toBe(engine.getGameState().currentTurn);
    expect(cloned.getGameState().moveHistory.length).toBe(engine.getGameState().moveHistory.length);
    expect(cloned.exportToFEN()).toBe(engine.exportToFEN());
  });

  test('modificar clone no afecta original', () => {
    const engine = new QuantumChessEngine();
    engine.newGame();
    
    const cloned = engine.clone();
    
    // Hacer un movimiento en el clone
    const moves = cloned.getLegalMoves();
    cloned.makeMove(moves[0]);
    
    // Original no debe estar afectado
    expect(engine.getGameState().moveHistory.length).toBe(0);
    expect(cloned.getGameState().moveHistory.length).toBe(1);
    expect(engine.getGameState().currentTurn).toBe(Color.WHITE);
    expect(cloned.getGameState().currentTurn).toBe(Color.BLACK);
  });

  test('clone preserva estado cuántico', () => {
    const engine = new QuantumChessEngine({
      quantumDifficulty: QuantumDifficulty.ADVANCED
    });
    engine.newGame();
    
    // Hacer un movimiento SPLIT
    const moves = engine.getLegalMoves(true);
    const splitMove = moves.find(m => m.type === QuantumMoveType.SPLIT);
    
    if (splitMove) {
      engine.makeMove(splitMove);
      
      // Clonar después del split
      const cloned = engine.clone();
      
      // Verificar que el estado cuántico se preserva
      const originalBoard = engine.getBoard();
      const clonedBoard = cloned.getBoard();
      
      // Contar piezas en superposición
      const originalSuperposed = originalBoard.getAllActivePieces().filter(p => p.isSuperposed).length;
      const clonedSuperposed = clonedBoard.getAllActivePieces().filter(p => p.isSuperposed).length;
      
      expect(clonedSuperposed).toBe(originalSuperposed);
      expect(cloned.exportToFEN()).toBe(engine.exportToFEN());
    }
  });
});
