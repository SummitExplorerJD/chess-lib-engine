/**
 * Tipos base para el motor de ajedrez cuántico
 */

// Colores de las piezas
export enum Color {
  WHITE = 'white',
  BLACK = 'black'
}

// Tipos de piezas
export enum PieceType {
  KING = 'king',
  QUEEN = 'queen',
  ROOK = 'rook',
  BISHOP = 'bishop',
  KNIGHT = 'knight',
  PAWN = 'pawn'
}

// Niveles de dificultad cuántica
export enum QuantumDifficulty {
  CLASSICAL = 'classical',   // Sin movimientos cuánticos
  BEGINNER = 'beginner',     // Solo SPLIT básico
  INTERMEDIATE = 'intermediate', // SPLIT + MEASURE
  ADVANCED = 'advanced',     // Todos los movimientos cuánticos
  EXPERT = 'expert'          // Todos + reglas adicionales
}

// Configuración inicial del juego
export interface GameConfig {
  // Dificultad cuántica
  quantumDifficulty: QuantumDifficulty;
  
  // Habilitar movimientos cuánticos específicos
  allowSplit: boolean;           // Dividir pieza en superposición
  allowEntangle: boolean;        // Entrelazar piezas
  allowMeasure: boolean;         // Forzar medición/colapso
  
  // Límites de superposición
  maxSuperpositions: number;     // Máx posiciones simultáneas por pieza (2-4)
  maxEntanglements: number;      // Máx entrelazamientos por pieza (1-3)
  
  // Reglas de colapso
  collapseOnCapture: boolean;    // Colapsar al intentar capturar
  collapseOnCheck: boolean;      // Colapsar cuando hay jaque
  
  // Probabilidades
  minProbabilityThreshold: number; // Prob. mínima para mantener estado (0.01-0.25)
  
  // Opciones de juego
  allowCastling: boolean;        // Permitir enroque
  allowEnPassant: boolean;       // Permitir captura al paso
  
  // Tiempo (opcional)
  timeControlMinutes?: number;   // Minutos por jugador
  timeIncrementSeconds?: number; // Incremento por movimiento
  
  // Posición inicial personalizada
  customStartPosition?: string;  // FEN string o 'standard'
  
  // Modo de juego
  gameMode: GameMode;
}

// Modos de juego
export enum GameMode {
  STANDARD = 'standard',           // Juego normal
  QUANTUM_ONLY = 'quantum_only',   // Solo movimientos cuánticos
  TUTORIAL = 'tutorial',           // Modo tutorial con ayudas
  PUZZLE = 'puzzle',               // Puzzles cuánticos
  ANALYSIS = 'analysis'            // Modo análisis
}

// Configuraciones predefinidas
export const DEFAULT_CONFIG: GameConfig = {
  quantumDifficulty: QuantumDifficulty.INTERMEDIATE,
  allowSplit: true,
  allowEntangle: true,
  allowMeasure: true,
  maxSuperpositions: 2,
  maxEntanglements: 2,
  collapseOnCapture: true,
  collapseOnCheck: true,
  minProbabilityThreshold: 0.1,
  allowCastling: true,
  allowEnPassant: true,
  gameMode: GameMode.STANDARD
};

export const CLASSICAL_CONFIG: GameConfig = {
  quantumDifficulty: QuantumDifficulty.CLASSICAL,
  allowSplit: false,
  allowEntangle: false,
  allowMeasure: false,
  maxSuperpositions: 1,
  maxEntanglements: 0,
  collapseOnCapture: true,
  collapseOnCheck: true,
  minProbabilityThreshold: 1,
  allowCastling: true,
  allowEnPassant: true,
  gameMode: GameMode.STANDARD
};

export const BEGINNER_CONFIG: GameConfig = {
  quantumDifficulty: QuantumDifficulty.BEGINNER,
  allowSplit: true,
  allowEntangle: false,
  allowMeasure: false,
  maxSuperpositions: 2,
  maxEntanglements: 0,
  collapseOnCapture: true,
  collapseOnCheck: true,
  minProbabilityThreshold: 0.25,
  allowCastling: true,
  allowEnPassant: true,
  gameMode: GameMode.STANDARD
};

export const ADVANCED_CONFIG: GameConfig = {
  quantumDifficulty: QuantumDifficulty.ADVANCED,
  allowSplit: true,
  allowEntangle: true,
  allowMeasure: true,
  maxSuperpositions: 3,
  maxEntanglements: 2,
  collapseOnCapture: true,
  collapseOnCheck: false,
  minProbabilityThreshold: 0.05,
  allowCastling: true,
  allowEnPassant: true,
  gameMode: GameMode.STANDARD
};

export const EXPERT_CONFIG: GameConfig = {
  quantumDifficulty: QuantumDifficulty.EXPERT,
  allowSplit: true,
  allowEntangle: true,
  allowMeasure: true,
  maxSuperpositions: 4,
  maxEntanglements: 3,
  collapseOnCapture: false,
  collapseOnCheck: false,
  minProbabilityThreshold: 0.01,
  allowCastling: true,
  allowEnPassant: true,
  gameMode: GameMode.STANDARD
};

// Función para crear configuración personalizada
export function createGameConfig(overrides: Partial<GameConfig>): GameConfig {
  return { ...DEFAULT_CONFIG, ...overrides };
}

// Función para obtener configuración por dificultad
export function getConfigByDifficulty(difficulty: QuantumDifficulty): GameConfig {
  switch (difficulty) {
    case QuantumDifficulty.CLASSICAL:
      return { ...CLASSICAL_CONFIG };
    case QuantumDifficulty.BEGINNER:
      return { ...BEGINNER_CONFIG };
    case QuantumDifficulty.INTERMEDIATE:
      return { ...DEFAULT_CONFIG };
    case QuantumDifficulty.ADVANCED:
      return { ...ADVANCED_CONFIG };
    case QuantumDifficulty.EXPERT:
      return { ...EXPERT_CONFIG };
    default:
      return { ...DEFAULT_CONFIG };
  }
}

// Posición en el tablero
export interface Position {
  file: number; // 0-7 (a-h)
  rank: number; // 0-7 (1-8)
}

// Amplitud cuántica (número complejo)
export interface ComplexNumber {
  real: number;
  imaginary: number;
}

// Estado cuántico de una pieza en una posición específica
export interface QuantumStateComponent {
  position: Position;
  amplitude: ComplexNumber;
}

// Tipos de movimientos cuánticos
export enum QuantumMoveType {
  // Movimiento clásico estándar
  CLASSICAL = 'classical',
  // Dividir una pieza en superposición
  SPLIT = 'split',
  // Fusionar estados superpuestos
  MERGE = 'merge',
  // Entrelazar dos piezas
  ENTANGLE = 'entangle',
  // Medir/colapsar el estado
  MEASURE = 'measure',
  // Captura cuántica (puede fallar si la pieza no está ahí)
  QUANTUM_CAPTURE = 'quantum_capture'
}

// Movimiento en el juego
export interface Move {
  type: QuantumMoveType;
  pieceId: string;
  from: Position;
  to: Position | Position[]; // Puede ser múltiples destinos en SPLIT
  capturedPieceId?: string;
  entangledPieceId?: string;
  probability?: number;
  // Reglas especiales
  isPromotion?: boolean;           // Es coronación de peón
  promotionPiece?: PieceType;      // Pieza a la que corona
  isEnPassant?: boolean;           // Es captura al paso
  enPassantCapturePos?: Position;  // Posición del peón capturado en passant
  isCastling?: boolean;            // Es enroque
  castlingRookFrom?: Position;     // Posición original de la torre
  castlingRookTo?: Position;       // Posición final de la torre
}

// Resultado de un colapso cuántico
export interface CollapseResult {
  pieceId: string;
  collapsedPosition: Position;
  previousStates: QuantumStateComponent[];
  probability: number;
}

// Estado del tablero para una configuración específica
export interface BoardConfiguration {
  pieces: Map<string, Position>;
  probability: number;
}

// Resultado de un movimiento
export interface MoveResult {
  success: boolean;
  collapsed: CollapseResult[];
  newState: BoardConfiguration[];
  message?: string;
}

// Información de entrelazamiento
export interface EntanglementInfo {
  pieceIds: [string, string];
  correlation: 'same' | 'opposite'; // Si colapsan en el mismo lugar o opuesto
  createdAtMove: number;
}

// Notación de casilla (ej: "e4")
export type SquareNotation = string;

// Utilidades para posiciones
export function positionToNotation(pos: Position): SquareNotation {
  const file = String.fromCharCode(97 + pos.file); // 'a' = 97
  const rank = (pos.rank + 1).toString();
  return `${file}${rank}`;
}

export function notationToPosition(notation: SquareNotation): Position {
  const file = notation.charCodeAt(0) - 97;
  const rank = parseInt(notation[1]) - 1;
  return { file, rank };
}

export function positionsEqual(a: Position, b: Position): boolean {
  return a.file === b.file && a.rank === b.rank;
}

export function isValidPosition(pos: Position): boolean {
  return pos.file >= 0 && pos.file < 8 && pos.rank >= 0 && pos.rank < 8;
}

// Clonar posición
export function clonePosition(pos: Position): Position {
  return { file: pos.file, rank: pos.rank };
}
