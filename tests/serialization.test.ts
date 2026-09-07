/**
 * Tests para Serialization
 */

import { 
  FENSerializer,
  PGNSerializer,
  JSONSerializer,
  GameSerializer,
  FORMAT_EXTENSIONS,
  SerializedPiece,
  SerializedMove
} from '../src/serialization';
import { QuantumBoard } from '../src/quantum-board';
import { Color, PieceType } from '../src/types';

import { QuantumMoveType } from '../src/types';

describe('FENSerializer - Constantes', () => {
  test('tiene FEN de posición inicial', () => {
    expect(FENSerializer.STARTING_FEN).toBe('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1');
  });
});

describe('FENSerializer - Generación', () => {
  test('genera FEN desde piezas serializadas', () => {
    const pieces: SerializedPiece[] = [
      {
        id: '1',
        type: PieceType.KING,
        color: Color.WHITE,
        positions: [{ file: 4, rank: 0 }],
        probabilities: [1],
        hasMoved: false
      },
      {
        id: '2',
        type: PieceType.KING,
        color: Color.BLACK,
        positions: [{ file: 4, rank: 7 }],
        probabilities: [1],
        hasMoved: false
      }
    ];
    
    const fen = FENSerializer.generate(
      pieces,
      Color.WHITE,
      { whiteKingside: false, whiteQueenside: false, blackKingside: false, blackQueenside: false },
      null,
      0,
      1
    );
    
    expect(fen).toBeDefined();
    expect(fen).toContain('k'); // Rey negro
    expect(fen).toContain('K'); // Rey blanco
    expect(fen).toContain(' w '); // Turno blancas
  });

  test('FEN incluye turno correcto', () => {
    const pieces: SerializedPiece[] = [];
    
    const fenWhite = FENSerializer.generate(
      pieces,
      Color.WHITE,
      { whiteKingside: false, whiteQueenside: false, blackKingside: false, blackQueenside: false },
      null,
      0,
      1
    );
    
    const fenBlack = FENSerializer.generate(
      pieces,
      Color.BLACK,
      { whiteKingside: false, whiteQueenside: false, blackKingside: false, blackQueenside: false },
      null,
      0,
      1
    );
    
    expect(fenWhite).toContain(' w ');
    expect(fenBlack).toContain(' b ');
  });
});

describe('FENSerializer - Parsing', () => {
  test('parsea FEN de posición inicial', () => {
    const fen = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
    
    const result = FENSerializer.parse(fen);
    
    expect(result).toBeDefined();
    expect(result.pieces.length).toBe(32);
    expect(result.currentTurn).toBe(Color.WHITE);
  });

  test('parsea derechos de enroque', () => {
    const fen = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w Kq - 0 1';
    
    const result = FENSerializer.parse(fen);
    
    expect(result.castlingRights.whiteKingside).toBe(true);
    expect(result.castlingRights.whiteQueenside).toBe(false);
    expect(result.castlingRights.blackKingside).toBe(false);
    expect(result.castlingRights.blackQueenside).toBe(true);
  });

  test('parsea posición con movimiento e4', () => {
    const fen = 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1';
    
    const result = FENSerializer.parse(fen);
    
    expect(result.currentTurn).toBe(Color.BLACK);
    expect(result.enPassantTarget).toEqual({ file: 4, rank: 2 }); // e3
  });
});

describe('PGNSerializer - Generación', () => {
  test('genera PGN desde movimientos', () => {
    const moves: SerializedMove[] = [
      { 
        moveNumber: 1,
        color: Color.WHITE,
        type: QuantumMoveType.CLASSICAL,
        notation: 'e4', 
        from: { file: 4, rank: 1 }, 
        to: { file: 4, rank: 3 },
        pieceType: PieceType.PAWN,
        pieceId: 'p1'
      },
      { 
        moveNumber: 1,
        color: Color.BLACK,
        type: QuantumMoveType.CLASSICAL,
        notation: 'e5', 
        from: { file: 4, rank: 6 }, 
        to: { file: 4, rank: 4 },
        pieceType: PieceType.PAWN,
        pieceId: 'p2'
      }
    ];
    
    const pgn = PGNSerializer.generate(moves, {}, '*');
    
    expect(pgn).toBeDefined();
    expect(pgn).toContain('1. e4 e5');
  });

  test('PGN incluye metadata', () => {
    const moves: SerializedMove[] = [];
    const metadata = {
      event: 'Test Event',
      white: 'Player1',
      black: 'Player2'
    };
    
    const pgn = PGNSerializer.generate(moves, metadata, '*');
    
    expect(pgn).toContain('[Event "Test Event"]');
    expect(pgn).toContain('[White "Player1"]');
    expect(pgn).toContain('[Black "Player2"]');
  });
});

describe('PGNSerializer - Parsing', () => {
  test('parsea PGN básico', () => {
    const pgn = '[Event "Test"]\n[White "P1"]\n[Black "P2"]\n\n1. e4 e5 *';
    
    const result = PGNSerializer.parse(pgn);
    
    expect(result.metadata.event).toBe('Test');
    expect(result.moves.length).toBe(2);
  });
});

describe('JSONSerializer - Serialización', () => {
  test('genera JSON desde SerializedGame', () => {
    const game = JSONSerializer.createEmpty();
    
    const json = JSONSerializer.generate(game);
    
    expect(json).toBeDefined();
    const parsed = JSON.parse(json);
    expect(parsed.format).toBe('quantum-chess-json');
  });

  test('JSON incluye versión', () => {
    const game = JSONSerializer.createEmpty();
    
    const json = JSONSerializer.generate(game);
    const parsed = JSON.parse(json);
    
    expect(parsed.version).toBe('1.0');
  });

  test('generateCompact genera JSON sin espacios', () => {
    const game = JSONSerializer.createEmpty();
    
    const compact = JSONSerializer.generateCompact(game);
    
    expect(compact).not.toContain('\n');
    expect(compact).not.toContain('  ');
  });
});

describe('JSONSerializer - Deserialización', () => {
  test('parsea JSON a SerializedGame', () => {
    const game = JSONSerializer.createEmpty();
    game.currentTurn = Color.BLACK;
    game.moveCount = 5;
    
    const json = JSONSerializer.generate(game);
    const restored = JSONSerializer.parse(json);
    
    expect(restored.currentTurn).toBe(Color.BLACK);
    expect(restored.moveCount).toBe(5);
  });

  test('parse falla con formato inválido', () => {
    const invalidJson = JSON.stringify({ format: 'invalid' });
    
    expect(() => JSONSerializer.parse(invalidJson)).toThrow();
  });
});

describe('JSONSerializer - createEmpty', () => {
  test('crea juego vacío con valores por defecto', () => {
    const game = JSONSerializer.createEmpty();
    
    expect(game.format).toBe('quantum-chess-json');
    expect(game.version).toBe('1.0');
    expect(game.currentTurn).toBe(Color.WHITE);
    expect(game.moveCount).toBe(0);
    expect(game.pieces.length).toBe(0);
    expect(game.moves.length).toBe(0);
  });
});

describe('GameSerializer - Export', () => {
  test('exportar como FEN', () => {
    const game = JSONSerializer.createEmpty();
    game.currentPosition = FENSerializer.STARTING_FEN;
    
    const result = GameSerializer.export(game, 'fen');
    
    expect(result).toBe(FENSerializer.STARTING_FEN);
  });

  test('exportar como JSON', () => {
    const game = JSONSerializer.createEmpty();
    
    const result = GameSerializer.export(game, 'json');
    
    expect(result).toBeDefined();
    const parsed = JSON.parse(result);
    expect(parsed.format).toBe('quantum-chess-json');
  });
});

describe('GameSerializer - Import', () => {
  test('importar JSON', () => {
    const game = JSONSerializer.createEmpty();
    const json = JSONSerializer.generate(game);
    
    const result = GameSerializer.import(json, 'json');
    
    expect(result).toBeDefined();
  });
});

describe('GameSerializer - detectFormat', () => {
  test('detecta JSON', () => {
    const game = JSONSerializer.createEmpty();
    const json = JSONSerializer.generate(game);
    
    const format = GameSerializer.detectFormat(json);
    
    expect(format).toBe('json');
  });

  test('detecta PGN', () => {
    const pgn = '[Event "Test"]\n[White "P1"]\n\n1. e4 *';
    
    const format = GameSerializer.detectFormat(pgn);
    
    expect(format).toBe('pgn');
  });
});

describe('FORMAT_EXTENSIONS', () => {
  test('tiene extensiones para todos los formatos', () => {
    expect(FORMAT_EXTENSIONS.fen).toBe('.fen');
    expect(FORMAT_EXTENSIONS.pgn).toBe('.pgn');
    expect(FORMAT_EXTENSIONS.json).toBe('.chess.json');
  });
});

describe('Round-trip', () => {
  test('JSON round-trip preserva estado', () => {
    const game = JSONSerializer.createEmpty();
    game.currentTurn = Color.BLACK;
    game.moveCount = 5;
    
    const json = JSONSerializer.generate(game);
    const restored = JSONSerializer.parse(json);
    
    expect(restored.currentTurn).toBe(Color.BLACK);
    expect(restored.moveCount).toBe(5);
  });

  test('FEN parse y generate son consistentes', () => {
    const originalFen = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
    
    const parsed = FENSerializer.parse(originalFen);
    
    // Convertir piezas parseadas a SerializedPiece
    const pieces: SerializedPiece[] = parsed.pieces.map((p, i) => ({
      id: i.toString(),
      type: p.type,
      color: p.color,
      positions: [p.position],
      probabilities: [1],
      hasMoved: false
    }));
    
    const regenerated = FENSerializer.generate(
      pieces,
      parsed.currentTurn,
      parsed.castlingRights,
      parsed.enPassantTarget,
      parsed.halfMoveClock,
      parsed.fullMoveNumber
    );
    
    // El FEN regenerado debería ser equivalente
    expect(regenerated.split(' ')[0]).toBe(originalFen.split(' ')[0]); // Posición
    expect(regenerated.split(' ')[1]).toBe(originalFen.split(' ')[1]); // Turno
  });
});

describe('Importar partida con movimientos', () => {
  test('importFromJSON reproduce movimientos correctamente', () => {
    // Este test requiere QuantumChessEngine
    const { QuantumChessEngine, importGameFromJSON } = require('../src/index');
    
    // Crear una partida y hacer algunos movimientos
    const engine1 = new QuantumChessEngine();
    engine1.newGame();
    
    // Hacer movimientos: 1.e4 e5 2.Nf3
    const moves1 = engine1.getLegalMoves();
    const e4 = moves1.find((m: any) => m.notation.includes('e2-e4'));
    if (e4) engine1.makeMove(e4);
    
    const moves2 = engine1.getLegalMoves();
    const e5 = moves2.find((m: any) => m.notation.includes('e7-e5'));
    if (e5) engine1.makeMove(e5);
    
    const moves3 = engine1.getLegalMoves();
    const Nf3 = moves3.find((m: any) => m.notation.includes('Ng1-f3'));
    if (Nf3) engine1.makeMove(Nf3);
    
    // Exportar a JSON
    const json = engine1.exportToJSON();
    
    // Importar la partida
    const engine2 = importGameFromJSON(json);
    
    // Verificar que el turno sea correcto (debe ser negras)
    const state2 = engine2.getGameState();
    expect(state2.currentTurn).toBe(Color.BLACK);
    
    // Verificar que el historial de movimientos se restauró
    expect(state2.moveHistory.length).toBe(3);
    
    // Verificar que la posición final es la misma
    expect(engine2.exportToFEN()).toBe(engine1.exportToFEN());
  });

  test('importFromJSON maneja partida vacía', () => {
    const { QuantumChessEngine, importGameFromJSON } = require('../src/index');
    
    const engine1 = new QuantumChessEngine();
    engine1.newGame();
    
    const json = engine1.exportToJSON();
    const engine2 = importGameFromJSON(json);
    
    const state = engine2.getGameState();
    expect(state.currentTurn).toBe(Color.WHITE);
    expect(state.moveHistory.length).toBe(0);
  });
});
