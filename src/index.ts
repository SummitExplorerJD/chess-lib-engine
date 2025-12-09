/**
 * Motor de Ajedrez Cuántico
 * 
 * Este motor implementa una variante de ajedrez donde las piezas pueden:
 * - Existir en superposición (múltiples casillas a la vez)
 * - Entrelazarse entre sí
 * - Colapsar cuando son observadas o capturadas
 * 
 * @author Julio Castro
 * @version 1.0.0
 */

// Tipos y utilidades
export {
  Color,
  PieceType,
  Position,
  ComplexNumber,
  QuantumStateComponent,
  QuantumMoveType,
  Move,
  CollapseResult,
  BoardConfiguration,
  MoveResult,
  EntanglementInfo,
  SquareNotation,
  positionToNotation,
  notationToPosition,
  positionsEqual,
  isValidPosition,
  clonePosition,
  // Configuración del juego
  GameConfig,
  GameMode,
  QuantumDifficulty,
  DEFAULT_CONFIG,
  CLASSICAL_CONFIG,
  BEGINNER_CONFIG,
  ADVANCED_CONFIG,
  EXPERT_CONFIG,
  createGameConfig,
  getConfigByDifficulty
} from './types';

// Clases de estado cuántico
export { Complex, QuantumState } from './quantum-state';

// Piezas cuánticas
export { QuantumPiece, PieceFactory } from './quantum-piece';

// Tablero cuántico
export { QuantumBoard, SquareInfo, LastMoveInfo } from './quantum-board';

// Generador de movimientos
export { MoveGenerator, GeneratedMove } from './move-generator';

// Motor principal
export { QuantumChessEngine, GameStatus, GameState } from './quantum-engine';

// Analizador de partidas
export {
  GameAnalyzer,
  PositionEvaluation,
  MoveAnalysis,
  MoveClassification,
  Threat,
  ThreatType,
  Tactic,
  TacticType,
  GameStatistics,
  GamePhase,
  AnalysisReport,
  CriticalMoment,
  QuantumInsight,
  createAnalyzer,
  quickEvaluate,
  formatScore
} from './analyzer';

// Motor de Inteligencia Artificial
export {
  ChessAI,
  AIConfig,
  AISearchResult,
  AIDifficulty,
  createAI,
  createAIWithDifficulty,
  getDifficultyInfo
} from './ai';

// Reloj de Ajedrez
export {
  ChessClock,
  TimeControlMode,
  TimeCategory,
  TimeControlConfig,
  TimePeriod,
  PlayerClockState,
  ClockState,
  ClockEventType,
  ClockEvent,
  ClockEventHandler,
  // Configuraciones predefinidas
  BULLET_1_0,
  BULLET_1_1,
  BULLET_2_1,
  BLITZ_3_0,
  BLITZ_3_2,
  BLITZ_5_0,
  BLITZ_5_3,
  RAPID_10_0,
  RAPID_10_5,
  RAPID_15_10,
  CLASSICAL_30_0,
  CLASSICAL_30_30,
  CLASSICAL_90_30,
  UNLIMITED_TIME,
  MOVE_10S,
  MOVE_30S,
  MOVE_1M,
  // Funciones de conveniencia
  createClock,
  createClockFromString,
  getPresetConfigs
} from './chess-clock';

// Modos de Juego Preconfigurados
export {
  // Tipos y enums
  OpponentType,
  GameModeCategory,
  GameModeConfig,
  GameModeInfo,
  
  // Modos Clásicos
  CLASSICAL_VS_HUMAN,
  CLASSICAL_VS_AI_EASY,
  CLASSICAL_VS_AI_MEDIUM,
  CLASSICAL_VS_AI_HARD,
  CLASSICAL_VS_AI_EXPERT,
  
  // Modos Cuánticos
  QUANTUM_BEGINNER,
  QUANTUM_VS_HUMAN,
  QUANTUM_ADVANCED,
  QUANTUM_EXPERT,
  QUANTUM_VS_AI_EASY,
  QUANTUM_VS_AI_MEDIUM,
  QUANTUM_VS_AI_HARD,
  
  // Modos Rápidos
  BULLET_1_CLASSICAL,
  BULLET_2_CLASSICAL,
  BLITZ_3_CLASSICAL,
  BLITZ_3_2_CLASSICAL,
  BLITZ_5_CLASSICAL,
  BLITZ_5_3_CLASSICAL,
  RAPID_10_CLASSICAL,
  RAPID_15_10_CLASSICAL,
  CLASSICAL_30_MODE,
  BLITZ_5_3_QUANTUM,
  BULLET_VS_AI,
  
  // Modos de Entrenamiento
  ANALYSIS_MODE,
  OPENING_PRACTICE,
  ENDGAME_PRACTICE,
  QUANTUM_TUTORIAL,
  TIMED_MOVES_TRAINING,
  
  // Modos Divertidos
  QUANTUM_CHAOS,
  QUANTUM_KING,
  HYPER_BULLET,
  QUANTUM_CHALLENGE,
  
  // Colecciones
  ALL_GAME_MODES,
  GAME_MODES_MAP,
  
  // Funciones de utilidad
  getGameMode,
  getModesByCategory,
  getGameModeInfo,
  getAllGameModesInfo,
  filterGameModes,
  createCustomMode,
  getRecommendedModes,
  getPopularMode,
  getQuickPlayModes
} from './game-modes';

// Función de conveniencia para crear un nuevo juego
import { QuantumChessEngine } from './quantum-engine';
import { GameConfig, QuantumDifficulty, getConfigByDifficulty } from './types';

/**
 * Crear un nuevo juego con configuración opcional
 */
export function createGame(config?: Partial<GameConfig>): QuantumChessEngine {
  const engine = new QuantumChessEngine(config);
  engine.newGame();
  return engine;
}

/**
 * Crear juego clásico (sin mecánicas cuánticas)
 */
export function createClassicalGame(): QuantumChessEngine {
  return createGame(getConfigByDifficulty(QuantumDifficulty.CLASSICAL));
}

/**
 * Crear juego para principiantes (solo SPLIT básico)
 */
export function createBeginnerGame(): QuantumChessEngine {
  return createGame(getConfigByDifficulty(QuantumDifficulty.BEGINNER));
}

/**
 * Crear juego avanzado (todas las mecánicas cuánticas)
 */
export function createAdvancedGame(): QuantumChessEngine {
  return createGame(getConfigByDifficulty(QuantumDifficulty.ADVANCED));
}

/**
 * Crear juego experto (máxima complejidad cuántica)
 */
export function createExpertGame(): QuantumChessEngine {
  return createGame(getConfigByDifficulty(QuantumDifficulty.EXPERT));
}

// ============================================
// MÓDULO DE SERIALIZACIÓN
// ============================================

export {
  // Interfaces
  GameMetadata,
  SerializedPiece,
  SerializedMove,
  SerializedGame,
  ExportFormat,
  // Serializadores
  FENSerializer,
  PGNSerializer,
  QPGNSerializer,
  JSONSerializer,
  GameSerializer,
  // Utilidades
  generateQuantumNotation,
  FORMAT_EXTENSIONS,
  FORMAT_MIME_TYPES
} from './serialization';

// ============================================
// LICHESS API - Conexión a base de datos online
// ============================================

export {
  // Clase principal
  LichessAPI,
  LichessConfig,
  LichessAPIError,
  // Instancia por defecto
  lichess,
  // Opening Explorer
  OpeningExplorerResponse,
  OpeningMove,
  TopGame,
  RecentGame,
  PlayerInfo,
  // Cloud Analysis
  CloudAnalysisResponse,
  PrincipalVariation,
  // Tablebase
  TablebaseResponse,
  TablebaseMove,
  // Player Games
  GameFilters,
  PerfType,
  LichessGame,
  LichessPlayer,
  MoveAnalysisData,
  // Análisis integrado
  PositionAnalysis,
  MoveRecommendation,
  MoveStatistics
} from './lichess-api';

// ============================================
// OPENING BOOK - Libros de aperturas Polyglot
// ============================================

export {
  // Clase principal
  OpeningBook,
  OpeningBookBuilder,
  OpeningBookError,
  // Interfaces
  BookEntry,
  BookMove,
  BookSelectionOptions,
  BookStats,
  // Constantes y utilidades
  COMMON_OPENINGS,
  createBasicOpeningBook
} from './opening-book';

// ============================================
// PGN DATABASE - Base de datos de partidas
// ============================================

export {
  // Clase principal
  PGNDatabase,
  PGNDatabaseError,
  // Interfaces
  PGNHeaders,
  PGNGame,
  AnnotatedMove,
  GameResult,
  PGNSearchFilters,
  PGNDatabaseStats,
  OpeningIndex,
  PlayerIndex,
  PlayerStats,
  OpeningStats,
  // Utilidades
  downloadPGNDatabase,
  loadPGNDatabase
} from './pgn-database';

// ============================================
// ANALIZADOR MEJORADO - Con bases de datos
// ============================================

export {
  // Clase principal
  EnhancedAnalyzer,
  EnhancedAnalyzerConfig,
  // Interfaces
  ComprehensiveAnalysis,
  AnalysisSource,
  EnhancedMoveRecommendation,
  // Factories
  createEnhancedAnalyzer,
  createLichessAnalyzer,
  createOfflineAnalyzer
} from './enhanced-analyzer';

// ============================================
// REGLAS AVANZADAS - Empates y reglas especiales
// ============================================

export {
  AdvancedRules,
  DrawReason,
  PositionHash,
  MaterialCount,
  canForceMate,
  evaluateMaterialAdvantage
} from './advanced-rules';

// ============================================
// MECÁNICAS CUÁNTICAS AVANZADAS
// ============================================

export {
  QuantumMechanics,
  QuantumMechanicsConfig,
  TunnelingResult,
  InterferenceResult,
  DecoherenceConfig,
  ObserverResult,
  DEFAULT_QUANTUM_MECHANICS_CONFIG,
  AdvancedQuantumMoveType
} from './quantum-mechanics';

// ============================================
// ANALIZADOR TÁCTICO
// ============================================

export {
  TacticalAnalyzer,
  TacticalMotif,
  TacticType as TacticalPatternType,
  TacticalAnalysis
} from './tactical-analyzer';

// ============================================
// TABLAS DE FINALES
// ============================================

export {
  EndgameTablebase,
  EndgameResult,
  EndgameType,
  MaterialSignature,
  KingDistance
} from './endgame-tablebase';

// ============================================
// EVALUADOR POSICIONAL
// ============================================

export {
  PositionalEvaluator,
  PositionalEvaluation,
  EvaluationBreakdown,
  MaterialBreakdown,
  PawnStructureAnalysis,
  PawnFeatures,
  KingSafetyAnalysis,
  KingSafetyFeatures,
  PieceActivityAnalysis,
  PieceFeatures,
  CenterControlAnalysis
} from './positional-evaluator';

// ============================================
// MODO PUZZLE
// ============================================

export {
  PuzzleManager,
  PuzzleGenerator,
  Puzzle,
  PuzzleTheme,
  PuzzleAttempt,
  PuzzleProgress,
  PuzzleHint,
  PuzzleDifficulty,
  PuzzleDifficultyRange,
  DIFFICULTY_RANGES,
  LichessPuzzleAPI,
  LichessDailyPuzzle,
  LichessPuzzleResponse,
  OnlinePuzzleManager
} from './puzzle-mode';

// ============================================
// VARIANTES DE AJEDREZ
// ============================================

export {
  Chess960,
  HandicapGame,
  SpecialVariants,
  VariantManager,
  Chess960Position,
  HandicapConfig,
  VariantType,
  VariantState
} from './variants';

// ============================================
// PROTOCOLO UCI
// ============================================

export {
  UCIProtocol,
  UCIServer,
  UCIOption,
  UCIInfo,
  UCIGoParams
} from './uci-protocol';

// ============================================
// MONTE CARLO TREE SEARCH
// ============================================

export {
  MonteCarloTreeSearch,
  MCTSConfig,
  MCTSNode,
  MCTSResult,
  MCTSNodeStats,
  ParallelMCTS,
  MCTSWithRAVE
} from './mcts';

// ============================================
// HEATMAPS - Visualización de control
// ============================================

export {
  HeatmapGenerator,
  HeatmapRenderer,
  HeatmapData,
  HeatmapType,
  SquareControl,
  HeatmapConfig,
  HeatmapRenderOptions
} from './heatmap';

// ============================================
// HISTORIAL Y ANÁLISIS POST-PARTIDA
// ============================================

export {
  GameHistoryManager,
  PostGameAnalyzer,
  GameHistory,
  HistoryMove,
  PlayerInfo as GamePlayerInfo,
  TimeControlInfo,
  GameAnalysis as PostGameAnalysis,
  MoveClassification as HistoryMoveClassification,
  CriticalMoment as HistoryCriticalMoment,
  PhaseAnalysis,
  GameResult as HistoryGameResult,
  MoveAnalysis as HistoryMoveAnalysis,
  QuantumStateSnapshot
} from './game-history';

// ============================================
// VALIDACIÓN DE FEN
// ============================================

export {
  FENValidator,
  FENValidationResult,
  FENValidationError,
  FENValidationWarning,
  FENErrorType,
  FENWarningType,
  FENDetails,
  PieceCount
} from './fen-validator';

// ============================================
// TABLAS DE TRANSPOSICIÓN MEJORADAS
// ============================================

export {
  EnhancedTranspositionTable,
  ZobristHasher,
  MoveOrderingTables,
  TranspositionEntry,
  TranspositionStats,
  TranspositionConfig,
  NodeType,
  ReplacementScheme
} from './enhanced-transposition';

// ============================================
// FUNCIONES DE EXPORTACIÓN/IMPORTACIÓN
// ============================================

import { 
  GameSerializer, 
  FENSerializer, 
  JSONSerializer, 
  SerializedGame,
  GameMetadata 
} from './serialization';

/**
 * Exportar juego a un formato específico
 */
export function exportGame(
  game: QuantumChessEngine, 
  format: 'json' | 'pgn' | 'qpgn' | 'fen',
  metadata?: GameMetadata
): string {
  return game.export(format, metadata);
}

/**
 * Importar juego desde JSON
 */
export function importGameFromJSON(json: string): QuantumChessEngine {
  const engine = new QuantumChessEngine();
  engine.importFromJSON(json);
  return engine;
}

/**
 * Importar posición desde FEN
 */
export function importGameFromFEN(fen: string, config?: Partial<GameConfig>): QuantumChessEngine {
  const engine = new QuantumChessEngine(config);
  engine.importFromFEN(fen);
  return engine;
}

/**
 * Detectar formato automáticamente e importar
 */
export function autoImportGame(data: string): QuantumChessEngine {
  const detected = GameSerializer.detectFormat(data);
  
  if (!detected) {
    throw new Error('No se pudo detectar el formato del archivo');
  }
  
  if (detected === 'json') {
    return importGameFromJSON(data);
  } else if (detected === 'fen') {
    return importGameFromFEN(data);
  } else {
    throw new Error(`Importación de formato ${detected} requiere replay de movimientos (no implementado completamente)`);
  }
}

// Ejemplo de uso:
// const game = createGame();
// console.log(game.printBoard());
// 
// const moves = game.getLegalMoves();
// game.makeMove(moves[0]);
// 
// // Para movimientos cuánticos:
// const quantumMoves = game.getLegalMoves(true).filter(m => m.isQuantum);
// if (quantumMoves.length > 0) {
//   game.makeMove(quantumMoves[0]); // Hacer un SPLIT o ENTANGLE
// }
//
// // Exportar partida:
// const json = game.export('json');
// const pgn = game.export('pgn');
// const qpgn = game.export('qpgn');
// const fen = game.export('fen');
//
// // Importar partida:
// const loaded = importGameFromJSON(json);
