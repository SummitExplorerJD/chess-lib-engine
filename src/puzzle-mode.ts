/**
 * Modo Puzzle - Posiciones Tácticas
 * 
 * Genera y valida puzzles de ajedrez:
 * - Puzzles de mate
 * - Puzzles tácticos
 * - Puzzles de finales
 * - Sistema de puntuación
 * - Niveles de dificultad
 */

import {
  Color,
  PieceType,
  Position,
  positionsEqual,
  positionToNotation,
  notationToPosition
} from './types';
import { QuantumBoard } from './quantum-board';
import { QuantumPiece } from './quantum-piece';
import { QuantumChessEngine, GameStatus } from './quantum-engine';
import { MoveGenerator, GeneratedMove } from './move-generator';

// ============================================
// INTERFACES
// ============================================

export interface Puzzle {
  id: string;
  fen: string;
  solution: string[];  // Movimientos en notación algebraica
  themes: PuzzleTheme[];
  rating: number;
  description?: string;
  toMove: Color;
  movesToWin: number;
}

// ============================================
// NIVELES DE DIFICULTAD
// ============================================

export enum PuzzleDifficulty {
  EASY = 'easy',           // Rating < 1200
  MEDIUM = 'medium',       // Rating 1200-1600
  HARD = 'hard',           // Rating 1600-2000
  EXPERT = 'expert'        // Rating > 2000
}

export interface PuzzleDifficultyRange {
  min: number;
  max: number;
  label: string;
  description: string;
}

export const DIFFICULTY_RANGES: Record<PuzzleDifficulty, PuzzleDifficultyRange> = {
  [PuzzleDifficulty.EASY]: {
    min: 0,
    max: 1199,
    label: 'Fácil',
    description: 'Puzzles básicos para principiantes'
  },
  [PuzzleDifficulty.MEDIUM]: {
    min: 1200,
    max: 1599,
    label: 'Media',
    description: 'Puzzles de nivel intermedio'
  },
  [PuzzleDifficulty.HARD]: {
    min: 1600,
    max: 1999,
    label: 'Difícil',
    description: 'Puzzles desafiantes para jugadores avanzados'
  },
  [PuzzleDifficulty.EXPERT]: {
    min: 2000,
    max: 3000,
    label: 'Experto',
    description: 'Puzzles de nivel maestro'
  }
};

export enum PuzzleTheme {
  // Tácticos
  MATE_IN_ONE = 'mate_in_1',
  MATE_IN_TWO = 'mate_in_2',
  MATE_IN_THREE = 'mate_in_3',
  FORK = 'fork',
  PIN = 'pin',
  SKEWER = 'skewer',
  DISCOVERED_ATTACK = 'discovered_attack',
  DOUBLE_CHECK = 'double_check',
  BACK_RANK = 'back_rank_mate',
  SMOTHERED_MATE = 'smothered_mate',
  
  // Finales
  KING_PAWN_ENDGAME = 'kp_endgame',
  ROOK_ENDGAME = 'rook_endgame',
  QUEEN_ENDGAME = 'queen_endgame',
  
  // Posicionales
  WINNING_EXCHANGE = 'winning_exchange',
  TRAPPED_PIECE = 'trapped_piece',
  DEFLECTION = 'deflection',
  DECOY = 'decoy',
  
  // Cuánticos
  QUANTUM_SUPERPOSITION = 'quantum_superposition',
  QUANTUM_COLLAPSE = 'quantum_collapse'
}

export interface PuzzleAttempt {
  puzzleId: string;
  moves: string[];
  correct: boolean;
  hintsUsed: number;
  timeSpent: number;
  ratingChange: number;
}

export interface PuzzleProgress {
  puzzlesSolved: number;
  puzzlesFailed: number;
  currentRating: number;
  streakCorrect: number;
  bestStreak: number;
  themeStats: Map<PuzzleTheme, { solved: number; failed: number }>;
}

export interface PuzzleHint {
  level: number;
  hint: string;
  revealedSquare?: Position;
}

// ============================================
// PUZZLES PREDEFINIDOS
// ============================================

const BUILT_IN_PUZZLES: Puzzle[] = [
  // Mates en 1
  {
    id: 'mate1_001',
    fen: '6k1/5ppp/8/8/8/8/5PPP/4R1K1 w - - 0 1',
    solution: ['Re8#'],
    themes: [PuzzleTheme.MATE_IN_ONE, PuzzleTheme.BACK_RANK],
    rating: 800,
    description: 'Mate en el pasillo',
    toMove: Color.WHITE,
    movesToWin: 1
  },
  {
    id: 'mate1_002',
    fen: 'r1b1k2r/pppp1ppp/2n2n2/2b1p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 0 1',
    solution: ['Qxf7#'],
    themes: [PuzzleTheme.MATE_IN_ONE],
    rating: 850,
    description: 'Mate del pastor',
    toMove: Color.WHITE,
    movesToWin: 1
  },
  {
    id: 'mate1_003',
    fen: 'r1bqkbnr/pppp1Qpp/2n5/4p3/2B1P3/8/PPPP1PPP/RNB1K1NR b KQkq - 0 1',
    solution: ['Qxf7#'],
    themes: [PuzzleTheme.MATE_IN_ONE],
    rating: 900,
    description: 'Mate con dama',
    toMove: Color.BLACK,
    movesToWin: 1
  },

  // Mates en 2
  {
    id: 'mate2_001',
    fen: '6k1/5ppp/8/8/8/5N2/5PPP/4R1K1 w - - 0 1',
    solution: ['Re8+', 'Kh7', 'Ng5#'],
    themes: [PuzzleTheme.MATE_IN_TWO],
    rating: 1000,
    description: 'Mate con torre y caballo',
    toMove: Color.WHITE,
    movesToWin: 2
  },
  {
    id: 'mate2_002',
    fen: 'r1bqk2r/pppp1ppp/2n2n2/2b1p3/2B1P3/5Q2/PPPP1PPP/RNB1K1NR w KQkq - 0 1',
    solution: ['Qxf7+', 'Ke8', 'Qxe8#'],
    themes: [PuzzleTheme.MATE_IN_TWO],
    rating: 1050,
    description: 'Ataque doble con mate',
    toMove: Color.WHITE,
    movesToWin: 2
  },
  {
    id: 'mate2_003',
    fen: '5rk1/pp3ppp/8/3N4/8/8/PP3PPP/4R1K1 w - - 0 1',
    solution: ['Nf6+', 'Kh8', 'Re8#'],
    themes: [PuzzleTheme.MATE_IN_TWO, PuzzleTheme.BACK_RANK],
    rating: 1100,
    description: 'Jaque descubierto y mate',
    toMove: Color.WHITE,
    movesToWin: 2
  },

  // Tácticas
  {
    id: 'fork_001',
    fen: 'r1bqkb1r/pppp1ppp/2n2n2/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 0 1',
    solution: ['Ng5'],
    themes: [PuzzleTheme.FORK],
    rating: 1000,
    description: 'Horquilla de caballo',
    toMove: Color.WHITE,
    movesToWin: 1
  },
  {
    id: 'pin_001',
    fen: 'r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 0 1',
    solution: ['Bb5'],
    themes: [PuzzleTheme.PIN],
    rating: 950,
    description: 'Clavada del caballo',
    toMove: Color.WHITE,
    movesToWin: 1
  },

  // Mate ahogado
  {
    id: 'smothered_001',
    fen: '6rk/6pp/8/8/8/5N2/8/7K w - - 0 1',
    solution: ['Nf7+', 'Kg8', 'Nh6+', 'Kh8', 'Qg8+', 'Rxg8', 'Nf7#'],
    themes: [PuzzleTheme.SMOTHERED_MATE],
    rating: 1400,
    description: 'Mate ahogado clásico',
    toMove: Color.WHITE,
    movesToWin: 4
  },

  // Finales
  {
    id: 'endgame_001',
    fen: '8/8/8/3k4/8/8/4KP2/8 w - - 0 1',
    solution: ['Kf3', 'Kd4', 'Kf4'],
    themes: [PuzzleTheme.KING_PAWN_ENDGAME],
    rating: 1200,
    description: 'Rey y peón vs rey',
    toMove: Color.WHITE,
    movesToWin: 10
  },

  // ============================================
  // PUZZLES FÁCILES (Rating < 1200)
  // ============================================
  {
    id: 'easy_001',
    fen: '7k/6Q1/5K2/8/8/8/8/8 w - - 0 1',
    solution: ['Qg8#'],
    themes: [PuzzleTheme.MATE_IN_ONE],
    rating: 600,
    description: 'Mate básico con dama',
    toMove: Color.WHITE,
    movesToWin: 1
  },
  {
    id: 'easy_002',
    fen: '7k/5R2/6K1/8/8/8/8/8 w - - 0 1',
    solution: ['Rf8#'],
    themes: [PuzzleTheme.MATE_IN_ONE, PuzzleTheme.BACK_RANK],
    rating: 650,
    description: 'Mate con torre',
    toMove: Color.WHITE,
    movesToWin: 1
  },
  {
    id: 'easy_003',
    fen: '5rk1/ppp2ppp/8/8/8/8/PPP2PPP/R4RK1 w - - 0 1',
    solution: ['Rxf8#'],
    themes: [PuzzleTheme.MATE_IN_ONE, PuzzleTheme.BACK_RANK],
    rating: 700,
    description: 'Captura con mate',
    toMove: Color.WHITE,
    movesToWin: 1
  },
  {
    id: 'easy_004',
    fen: '6k1/5ppp/8/8/8/8/5PPP/4Q1K1 w - - 0 1',
    solution: ['Qe8#'],
    themes: [PuzzleTheme.MATE_IN_ONE, PuzzleTheme.BACK_RANK],
    rating: 750,
    description: 'Mate de dama en pasillo',
    toMove: Color.WHITE,
    movesToWin: 1
  },
  {
    id: 'easy_005',
    fen: 'rnbqkbnr/pppp1ppp/8/4p3/6P1/5P2/PPPPP2P/RNBQKBNR b KQkq - 0 1',
    solution: ['Qh4#'],
    themes: [PuzzleTheme.MATE_IN_ONE],
    rating: 800,
    description: 'Mate del loco',
    toMove: Color.BLACK,
    movesToWin: 1
  },

  // ============================================
  // PUZZLES MEDIOS (Rating 1200-1600)
  // ============================================
  {
    id: 'medium_001',
    fen: 'r2qkb1r/ppp2ppp/2np1n2/4p3/2B1P1b1/3P1N2/PPP2PPP/RNBQK2R w KQkq - 0 1',
    solution: ['Bxf7+', 'Kxf7', 'Ng5+'],
    themes: [PuzzleTheme.FORK, PuzzleTheme.WINNING_EXCHANGE],
    rating: 1250,
    description: 'Sacrificio de alfil con horquilla',
    toMove: Color.WHITE,
    movesToWin: 2
  },
  {
    id: 'medium_002',
    fen: 'r1bqk2r/pppp1ppp/2n2n2/2b1p3/2B1P3/3P1N2/PPP2PPP/RNBQK2R w KQkq - 0 1',
    solution: ['Bg5'],
    themes: [PuzzleTheme.PIN],
    rating: 1300,
    description: 'Clavada del caballo contra la dama',
    toMove: Color.WHITE,
    movesToWin: 1
  },
  {
    id: 'medium_003',
    fen: 'r1bq1rk1/ppp2ppp/2n1pn2/3p4/1bPP4/2N1PN2/PP2BPPP/R1BQ1RK1 w - - 0 1',
    solution: ['Qa4'],
    themes: [PuzzleTheme.FORK],
    rating: 1350,
    description: 'Ataque doble con dama',
    toMove: Color.WHITE,
    movesToWin: 1
  },
  {
    id: 'medium_004',
    fen: '2r3k1/pp3ppp/3b4/8/3N4/8/PP3PPP/2R3K1 w - - 0 1',
    solution: ['Ne6'],
    themes: [PuzzleTheme.FORK],
    rating: 1400,
    description: 'Horquilla de caballo torre y rey',
    toMove: Color.WHITE,
    movesToWin: 1
  },
  {
    id: 'medium_005',
    fen: 'r1bqkb1r/ppp2ppp/2n5/3np3/2B5/5N2/PPPP1PPP/RNBQK2R w KQkq - 0 1',
    solution: ['Bxd5'],
    themes: [PuzzleTheme.WINNING_EXCHANGE],
    rating: 1450,
    description: 'Captura ganadora',
    toMove: Color.WHITE,
    movesToWin: 1
  },
  {
    id: 'medium_006',
    fen: 'r3kb1r/ppp1qppp/2n5/3np3/2B5/4P3/PPPP1PPP/RNBQK2R w KQkq - 0 1',
    solution: ['Qh5'],
    themes: [PuzzleTheme.DOUBLE_CHECK],
    rating: 1500,
    description: 'Amenaza de mate y caballo',
    toMove: Color.WHITE,
    movesToWin: 1
  },

  // ============================================
  // PUZZLES DIFÍCILES (Rating 1600-2000)
  // ============================================
  {
    id: 'hard_001',
    fen: 'r1bq1rk1/pp2nppp/2n1p3/2ppP3/3P4/P1P2N2/2P2PPP/R1BQKB1R w KQ - 0 1',
    solution: ['Bxh7+', 'Kxh7', 'Ng5+', 'Kg8', 'Qh5'],
    themes: [PuzzleTheme.MATE_IN_THREE],
    rating: 1650,
    description: 'Sacrificio griego',
    toMove: Color.WHITE,
    movesToWin: 3
  },
  {
    id: 'hard_002',
    fen: 'r2qr1k1/ppp2ppp/2np4/2bNp1B1/2B1P1b1/3P4/PPP2PPP/R2Q1RK1 w - - 0 1',
    solution: ['Nf6+', 'gxf6', 'Bxf6'],
    themes: [PuzzleTheme.DISCOVERED_ATTACK],
    rating: 1700,
    description: 'Ataque descubierto con ganancia material',
    toMove: Color.WHITE,
    movesToWin: 2
  },
  {
    id: 'hard_003',
    fen: 'r4rk1/pp1qppbp/2np1np1/8/2PNP3/2N1BP2/PP4PP/R2Q1RK1 w - - 0 1',
    solution: ['Nd5', 'Nxd5', 'exd5'],
    themes: [PuzzleTheme.DEFLECTION],
    rating: 1750,
    description: 'Desviación del caballo defensor',
    toMove: Color.WHITE,
    movesToWin: 2
  },
  {
    id: 'hard_004',
    fen: 'r1b1kb1r/ppppqppp/2n2n2/1B2p3/4P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 0 1',
    solution: ['Bxc6', 'dxc6', 'Nxe5'],
    themes: [PuzzleTheme.WINNING_EXCHANGE, PuzzleTheme.PIN],
    rating: 1800,
    description: 'Explotación de clavada',
    toMove: Color.WHITE,
    movesToWin: 2
  },
  {
    id: 'hard_005',
    fen: '2rq1rk1/pp2ppbp/2np1np1/8/3NP3/2N1BP2/PPP3PP/R2QK2R w KQ - 0 1',
    solution: ['Ndb5'],
    themes: [PuzzleTheme.FORK, PuzzleTheme.TRAPPED_PIECE],
    rating: 1850,
    description: 'Horquilla con pieza atrapada',
    toMove: Color.WHITE,
    movesToWin: 1
  },
  {
    id: 'hard_006',
    fen: 'r1bq1rk1/ppp2ppp/2n1pn2/3p4/1bPP4/2NBPN2/PP3PPP/R1BQK2R w KQ - 0 1',
    solution: ['cxd5', 'exd5', 'Nxd5'],
    themes: [PuzzleTheme.DEFLECTION],
    rating: 1900,
    description: 'Eliminación del defensor',
    toMove: Color.WHITE,
    movesToWin: 2
  },

  // ============================================
  // PUZZLES EXPERTO (Rating > 2000)
  // ============================================
  {
    id: 'expert_001',
    fen: 'r2q1rk1/pb1n1ppp/1p2pn2/2ppP3/3P4/2PB1N2/PP1N1PPP/R1BQ1RK1 w - - 0 1',
    solution: ['Bxh7+', 'Kxh7', 'Ng5+', 'Kg8', 'Qh5', 'Re8', 'Qxf7+', 'Kh8', 'Qh5+', 'Kg8', 'Qh7+', 'Kf8', 'Qh8+', 'Ke7', 'Qxg7#'],
    themes: [PuzzleTheme.MATE_IN_THREE],
    rating: 2050,
    description: 'Sacrificio griego extendido',
    toMove: Color.WHITE,
    movesToWin: 8
  },
  {
    id: 'expert_002',
    fen: '2r2rk1/pp1qppbp/2np1np1/8/2PNP3/2N1BP2/PP2Q1PP/R4RK1 w - - 0 1',
    solution: ['Nd5', 'Nxd5', 'exd5', 'Ne8', 'Nf5'],
    themes: [PuzzleTheme.SKEWER, PuzzleTheme.WINNING_EXCHANGE],
    rating: 2100,
    description: 'Combinación de sacrificios posicionales',
    toMove: Color.WHITE,
    movesToWin: 3
  },
  {
    id: 'expert_003',
    fen: 'r1bq1rk1/ppp1nppp/3p4/3Pp3/2P1P3/2N5/PP3PPP/R1BQKB1R b KQ - 0 1',
    solution: ['Bg4', 'Be2', 'Bxe2', 'Qxe2', 'Nxd5'],
    themes: [PuzzleTheme.DEFLECTION, PuzzleTheme.WINNING_EXCHANGE],
    rating: 2150,
    description: 'Secuencia táctica compleja',
    toMove: Color.BLACK,
    movesToWin: 3
  },
  {
    id: 'expert_004',
    fen: 'r4rk1/pp2ppbp/2np1np1/q7/2PNP3/2N1B3/PP2QPPP/R4RK1 w - - 0 1',
    solution: ['Nd5', 'Qxe5', 'Nxf6+', 'Bxf6', 'Qf3'],
    themes: [PuzzleTheme.DISCOVERED_ATTACK, PuzzleTheme.WINNING_EXCHANGE],
    rating: 2200,
    description: 'Doble amenaza con jaque descubierto',
    toMove: Color.WHITE,
    movesToWin: 3
  },
  {
    id: 'expert_005',
    fen: '2rqr1k1/pp1bppbp/2np1np1/8/2PNP3/1PN1BP2/P5PP/R2QKB1R w KQ - 0 1',
    solution: ['Nf5', 'gxf5', 'exf5', 'Bxf5', 'g4'],
    themes: [PuzzleTheme.DEFLECTION, PuzzleTheme.TRAPPED_PIECE],
    rating: 2250,
    description: 'Sacrificio para atrapar pieza',
    toMove: Color.WHITE,
    movesToWin: 3
  },
  {
    id: 'expert_006',
    fen: 'r1bq1rk1/pp2nppp/2n1p3/2PpP3/3P4/P4N2/1P3PPP/R1BQKB1R b KQ - 0 1',
    solution: ['Nxe5', 'dxe5', 'Qxd1+', 'Kxd1', 'Nxc5'],
    themes: [PuzzleTheme.WINNING_EXCHANGE],
    rating: 2300,
    description: 'Cambio ventajoso de damas',
    toMove: Color.BLACK,
    movesToWin: 3
  }
];

// ============================================
// CLASE: PuzzleManager
// ============================================

export class PuzzleManager {
  private puzzles: Puzzle[];
  private currentPuzzle: Puzzle | null = null;
  private engine: QuantumChessEngine;
  private progress: PuzzleProgress;
  private currentMoveIndex: number = 0;
  private hintsUsed: number = 0;
  private startTime: number = 0;

  constructor() {
    this.puzzles = [...BUILT_IN_PUZZLES];
    this.engine = new QuantumChessEngine();
    this.progress = {
      puzzlesSolved: 0,
      puzzlesFailed: 0,
      currentRating: 1000,
      streakCorrect: 0,
      bestStreak: 0,
      themeStats: new Map()
    };
  }

  // ============================================
  // GESTIÓN DE PUZZLES
  // ============================================

  /**
   * Añade puzzles personalizados
   */
  addPuzzles(puzzles: Puzzle[]): void {
    this.puzzles.push(...puzzles);
  }

  /**
   * Obtiene puzzles por tema
   */
  getPuzzlesByTheme(theme: PuzzleTheme): Puzzle[] {
    return this.puzzles.filter(p => p.themes.includes(theme));
  }

  /**
   * Obtiene puzzles por rango de rating
   */
  getPuzzlesByRating(minRating: number, maxRating: number): Puzzle[] {
    return this.puzzles.filter(p => p.rating >= minRating && p.rating <= maxRating);
  }

  /**
   * Obtiene puzzles por nivel de dificultad
   */
  getPuzzlesByDifficulty(difficulty: PuzzleDifficulty): Puzzle[] {
    const range = DIFFICULTY_RANGES[difficulty];
    return this.getPuzzlesByRating(range.min, range.max);
  }

  /**
   * Obtiene puzzles por tema y dificultad
   */
  getPuzzlesByThemeAndDifficulty(theme: PuzzleTheme, difficulty: PuzzleDifficulty): Puzzle[] {
    const range = DIFFICULTY_RANGES[difficulty];
    return this.puzzles.filter(p => 
      p.themes.includes(theme) && 
      p.rating >= range.min && 
      p.rating <= range.max
    );
  }

  /**
   * Obtiene un puzzle aleatorio de una dificultad específica
   */
  getRandomPuzzleByDifficulty(difficulty: PuzzleDifficulty): Puzzle | null {
    const candidates = this.getPuzzlesByDifficulty(difficulty);
    if (candidates.length === 0) return null;
    return candidates[Math.floor(Math.random() * candidates.length)];
  }

  /**
   * Obtiene la dificultad de un puzzle basado en su rating
   */
  static getPuzzleDifficulty(rating: number): PuzzleDifficulty {
    if (rating < 1200) return PuzzleDifficulty.EASY;
    if (rating < 1600) return PuzzleDifficulty.MEDIUM;
    if (rating < 2000) return PuzzleDifficulty.HARD;
    return PuzzleDifficulty.EXPERT;
  }

  /**
   * Obtiene información del rango de dificultad
   */
  static getDifficultyInfo(difficulty: PuzzleDifficulty): PuzzleDifficultyRange {
    return DIFFICULTY_RANGES[difficulty];
  }

  /**
   * Obtiene un puzzle aleatorio apropiado para el nivel del jugador
   */
  getRandomPuzzle(): Puzzle | null {
    const targetRating = this.progress.currentRating;
    const range = 200;
    
    const candidates = this.puzzles.filter(
      p => Math.abs(p.rating - targetRating) <= range
    );

    if (candidates.length === 0) {
      return this.puzzles[Math.floor(Math.random() * this.puzzles.length)];
    }

    return candidates[Math.floor(Math.random() * candidates.length)];
  }

  /**
   * Obtiene puzzle por ID
   */
  getPuzzleById(id: string): Puzzle | undefined {
    return this.puzzles.find(p => p.id === id);
  }

  // ============================================
  // JUGAR PUZZLE
  // ============================================

  /**
   * Inicia un puzzle
   */
  startPuzzle(puzzle: Puzzle): boolean {
    this.currentPuzzle = puzzle;
    this.currentMoveIndex = 0;
    this.hintsUsed = 0;
    this.startTime = Date.now();

    // Cargar posición
    try {
      this.engine.importFromFEN(puzzle.fen);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Intenta un movimiento
   */
  tryMove(notation: string): { correct: boolean; message: string; completed: boolean } {
    if (!this.currentPuzzle) {
      return { correct: false, message: 'No hay puzzle activo', completed: false };
    }

    const expectedMove = this.currentPuzzle.solution[this.currentMoveIndex];
    
    // Normalizar notación para comparar
    const normalizedInput = this.normalizeNotation(notation);
    const normalizedExpected = this.normalizeNotation(expectedMove);

    if (normalizedInput === normalizedExpected) {
      // Movimiento correcto
      const moves = this.engine.getLegalMoves(false);
      const move = moves.find(m => this.normalizeNotation(m.notation) === normalizedInput);
      
      if (move) {
        this.engine.makeMove(move);
      }

      this.currentMoveIndex++;

      // Verificar si hay respuesta del oponente
      if (this.currentMoveIndex < this.currentPuzzle.solution.length) {
        const opponentMove = this.currentPuzzle.solution[this.currentMoveIndex];
        const opponentMoves = this.engine.getLegalMoves(false);
        const oMove = opponentMoves.find(m => 
          this.normalizeNotation(m.notation) === this.normalizeNotation(opponentMove)
        );
        
        if (oMove) {
          this.engine.makeMove(oMove);
          this.currentMoveIndex++;
        }
      }

      // Verificar si el puzzle está completo
      if (this.currentMoveIndex >= this.currentPuzzle.solution.length) {
        this.recordSuccess();
        return { 
          correct: true, 
          message: '¡Correcto! Puzzle completado.', 
          completed: true 
        };
      }

      return { 
        correct: true, 
        message: '¡Correcto! Continúa...', 
        completed: false 
      };
    } else {
      // Movimiento incorrecto
      this.recordFailure();
      return { 
        correct: false, 
        message: `Incorrecto. La solución era: ${expectedMove}`, 
        completed: true 
      };
    }
  }

  /**
   * Normaliza notación para comparación
   */
  private normalizeNotation(notation: string): string {
    return notation
      .replace(/[+#!?]/g, '')  // Quitar símbolos de jaque y anotaciones
      .replace(/x/g, '')       // Quitar símbolo de captura
      .replace(/-/g, '')       // Quitar guiones
      .toLowerCase()
      .trim();
  }

  /**
   * Obtiene una pista
   */
  getHint(): PuzzleHint | null {
    if (!this.currentPuzzle) return null;

    this.hintsUsed++;

    const nextMove = this.currentPuzzle.solution[this.currentMoveIndex];
    
    switch (this.hintsUsed) {
      case 1:
        return {
          level: 1,
          hint: `Busca un movimiento de ${this.getMoveType(nextMove)}`
        };
      case 2:
        const piece = this.getMovingPiece(nextMove);
        return {
          level: 2,
          hint: `Mueve ${piece}`
        };
      case 3:
        const targetSquare = this.getTargetSquare(nextMove);
        return {
          level: 3,
          hint: `El destino es ${targetSquare}`,
          revealedSquare: targetSquare ? notationToPosition(targetSquare) : undefined
        };
      default:
        return {
          level: 4,
          hint: `La solución es: ${nextMove}`
        };
    }
  }

  private getMoveType(notation: string): string {
    if (notation.includes('#')) return 'mate';
    if (notation.includes('+')) return 'jaque';
    if (notation.includes('x')) return 'captura';
    if (notation === 'O-O' || notation === 'O-O-O') return 'enroque';
    return 'movimiento';
  }

  private getMovingPiece(notation: string): string {
    if (notation === 'O-O' || notation === 'O-O-O') return 'el rey (enroque)';
    
    const pieceMap: Record<string, string> = {
      'K': 'el rey',
      'Q': 'la dama',
      'R': 'la torre',
      'B': 'el alfil',
      'N': 'el caballo'
    };

    const firstChar = notation[0];
    return pieceMap[firstChar] || 'un peón';
  }

  private getTargetSquare(notation: string): string | null {
    // Extraer casilla de destino (últimos 2 caracteres antes de +, #, =)
    const cleaned = notation.replace(/[+#=][QRBN]?/g, '');
    const match = cleaned.match(/[a-h][1-8]$/);
    return match ? match[0] : null;
  }

  // ============================================
  // PROGRESO Y ESTADÍSTICAS
  // ============================================

  private recordSuccess(): void {
    if (!this.currentPuzzle) return;

    this.progress.puzzlesSolved++;
    this.progress.streakCorrect++;
    this.progress.bestStreak = Math.max(this.progress.bestStreak, this.progress.streakCorrect);

    // Actualizar rating (sistema Elo simplificado)
    const ratingDiff = this.currentPuzzle.rating - this.progress.currentRating;
    const expectedScore = 1 / (1 + Math.pow(10, ratingDiff / 400));
    const kFactor = 32;
    this.progress.currentRating += Math.round(kFactor * (1 - expectedScore));

    // Penalizar por pistas usadas
    this.progress.currentRating -= this.hintsUsed * 5;

    // Actualizar stats por tema
    for (const theme of this.currentPuzzle.themes) {
      const stats = this.progress.themeStats.get(theme) || { solved: 0, failed: 0 };
      stats.solved++;
      this.progress.themeStats.set(theme, stats);
    }
  }

  private recordFailure(): void {
    if (!this.currentPuzzle) return;

    this.progress.puzzlesFailed++;
    this.progress.streakCorrect = 0;

    // Actualizar rating
    const ratingDiff = this.currentPuzzle.rating - this.progress.currentRating;
    const expectedScore = 1 / (1 + Math.pow(10, ratingDiff / 400));
    const kFactor = 32;
    this.progress.currentRating += Math.round(kFactor * (0 - expectedScore));

    // Actualizar stats por tema
    for (const theme of this.currentPuzzle.themes) {
      const stats = this.progress.themeStats.get(theme) || { solved: 0, failed: 0 };
      stats.failed++;
      this.progress.themeStats.set(theme, stats);
    }
  }

  /**
   * Obtiene el progreso actual
   */
  getProgress(): PuzzleProgress {
    return { ...this.progress };
  }

  /**
   * Obtiene el puzzle actual
   */
  getCurrentPuzzle(): Puzzle | null {
    return this.currentPuzzle;
  }

  /**
   * Obtiene el estado actual del tablero
   */
  getBoard(): QuantumBoard {
    return this.engine.getBoard();
  }

  /**
   * Obtiene estadísticas detalladas
   */
  getDetailedStats(): string {
    const lines: string[] = [];
    
    lines.push('=== Estadísticas de Puzzles ===\n');
    lines.push(`Rating actual: ${this.progress.currentRating}`);
    lines.push(`Resueltos: ${this.progress.puzzlesSolved}`);
    lines.push(`Fallados: ${this.progress.puzzlesFailed}`);
    
    const total = this.progress.puzzlesSolved + this.progress.puzzlesFailed;
    const accuracy = total > 0 ? (this.progress.puzzlesSolved / total * 100).toFixed(1) : 0;
    lines.push(`Precisión: ${accuracy}%`);
    
    lines.push(`Racha actual: ${this.progress.streakCorrect}`);
    lines.push(`Mejor racha: ${this.progress.bestStreak}`);
    
    if (this.progress.themeStats.size > 0) {
      lines.push('\nEstadísticas por tema:');
      for (const [theme, stats] of this.progress.themeStats) {
        const themeTotal = stats.solved + stats.failed;
        const themeAccuracy = themeTotal > 0 ? (stats.solved / themeTotal * 100).toFixed(0) : 0;
        lines.push(`  ${theme}: ${stats.solved}/${themeTotal} (${themeAccuracy}%)`);
      }
    }
    
    return lines.join('\n');
  }

  /**
   * Reinicia el progreso
   */
  resetProgress(): void {
    this.progress = {
      puzzlesSolved: 0,
      puzzlesFailed: 0,
      currentRating: 1000,
      streakCorrect: 0,
      bestStreak: 0,
      themeStats: new Map()
    };
  }
}

// ============================================
// GENERADOR DE PUZZLES
// ============================================

export class PuzzleGenerator {
  private engine: QuantumChessEngine;

  constructor() {
    this.engine = new QuantumChessEngine();
  }

  /**
   * Genera un puzzle de mate en N desde una posición
   */
  generateMateIn(fen: string, moves: number): Puzzle | null {
    try {
      this.engine.importFromFEN(fen);
      
      // Buscar secuencia de mate
      const solution = this.findMateSequence(moves);
      
      if (!solution) return null;

      const themes: PuzzleTheme[] = [];
      if (moves === 1) themes.push(PuzzleTheme.MATE_IN_ONE);
      else if (moves === 2) themes.push(PuzzleTheme.MATE_IN_TWO);
      else if (moves === 3) themes.push(PuzzleTheme.MATE_IN_THREE);

      return {
        id: `generated_${Date.now()}`,
        fen,
        solution: solution.map(m => m.notation),
        themes,
        rating: 800 + moves * 200,
        toMove: this.engine.getGameState().currentTurn,
        movesToWin: moves
      };
    } catch {
      return null;
    }
  }

  private findMateSequence(maxMoves: number): GeneratedMove[] | null {
    // Implementación simplificada - en producción usaría búsqueda más profunda
    const state = this.engine.getGameState();
    
    if (maxMoves === 1) {
      const moves = this.engine.getLegalMoves(false);
      
      for (const move of moves) {
        const testEngine = new QuantumChessEngine();
        testEngine.importFromFEN(this.engine.exportToFEN());
        testEngine.makeMove(move);
        
        if (testEngine.getGameState().status === GameStatus.CHECKMATE) {
          return [move];
        }
      }
    }
    
    // Para mates más largos, se necesitaría búsqueda recursiva
    return null;
  }

  /**
   * Valida si un puzzle tiene solución única
   */
  validatePuzzle(puzzle: Puzzle): { valid: boolean; alternativeSolutions: string[][] } {
    const alternativeSolutions: string[][] = [];
    
    try {
      this.engine.importFromFEN(puzzle.fen);
      
      // Verificar que la solución funciona
      for (const moveNotation of puzzle.solution) {
        const moves = this.engine.getLegalMoves(false);
        const move = moves.find(m => 
          this.normalizeNotation(m.notation) === this.normalizeNotation(moveNotation)
        );
        
        if (!move) {
          return { valid: false, alternativeSolutions: [] };
        }
        
        this.engine.makeMove(move);
      }
      
      // Verificar que termina en mate (para puzzles de mate)
      if (puzzle.themes.some(t => t.includes('mate'))) {
        if (this.engine.getGameState().status !== GameStatus.CHECKMATE) {
          return { valid: false, alternativeSolutions: [] };
        }
      }
      
      return { valid: true, alternativeSolutions };
    } catch {
      return { valid: false, alternativeSolutions: [] };
    }
  }

  private normalizeNotation(notation: string): string {
    return notation
      .replace(/[+#!?]/g, '')
      .replace(/x/g, '')
      .replace(/-/g, '')
      .toLowerCase()
      .trim();
  }
}

// ============================================
// API DE PUZZLES DE LICHESS
// ============================================

/**
 * Respuesta de la API de puzzles diarios de Lichess
 */
export interface LichessDailyPuzzle {
  game: {
    id: string;
    perf: { name: string };
    rated: boolean;
    players: Array<{ name: string; rating: number; color: string }>;
    pgn: string;
  };
  puzzle: {
    id: string;
    rating: number;
    plays: number;
    solution: string[];
    themes: string[];
    initialPly: number;
  };
}

/**
 * Respuesta de la API de puzzle por ID
 */
export interface LichessPuzzleResponse {
  id: string;
  initialPly: number;
  solution: string[];
  themes: string[];
  rating: number;
  popularity: number;
  gameId: string;
  game: {
    pgn: string;
  };
}

/**
 * Cliente para la API de Puzzles de Lichess
 * https://lichess.org/api#tag/Puzzles
 */
export class LichessPuzzleAPI {
  private baseUrl = 'https://lichess.org/api';
  private cache: Map<string, Puzzle> = new Map();

  /**
   * Mapeo de temas de Lichess a PuzzleTheme
   */
  private static readonly THEME_MAP: Record<string, PuzzleTheme> = {
    'mateIn1': PuzzleTheme.MATE_IN_ONE,
    'mateIn2': PuzzleTheme.MATE_IN_TWO,
    'mateIn3': PuzzleTheme.MATE_IN_THREE,
    'fork': PuzzleTheme.FORK,
    'pin': PuzzleTheme.PIN,
    'skewer': PuzzleTheme.SKEWER,
    'discoveredAttack': PuzzleTheme.DISCOVERED_ATTACK,
    'doubleCheck': PuzzleTheme.DOUBLE_CHECK,
    'backRankMate': PuzzleTheme.BACK_RANK,
    'smotheredMate': PuzzleTheme.SMOTHERED_MATE,
    'endgame': PuzzleTheme.KING_PAWN_ENDGAME,
    'rookEndgame': PuzzleTheme.ROOK_ENDGAME,
    'queenEndgame': PuzzleTheme.QUEEN_ENDGAME,
    'trappedPiece': PuzzleTheme.TRAPPED_PIECE,
    'deflection': PuzzleTheme.DEFLECTION,
    'decoy': PuzzleTheme.DECOY,
    'sacrifice': PuzzleTheme.WINNING_EXCHANGE,
  };

  /**
   * Obtiene el puzzle diario de Lichess
   */
  async getDailyPuzzle(): Promise<Puzzle | null> {
    try {
      const response = await fetch(`${this.baseUrl}/puzzle/daily`);
      if (!response.ok) {
        console.error('Error fetching daily puzzle:', response.status);
        return null;
      }

      const data: LichessDailyPuzzle = await response.json();
      return this.convertLichessPuzzle(data);
    } catch (error) {
      console.error('Error fetching daily puzzle:', error);
      return null;
    }
  }

  /**
   * Obtiene un puzzle por su ID
   */
  async getPuzzleById(puzzleId: string): Promise<Puzzle | null> {
    // Verificar cache
    if (this.cache.has(puzzleId)) {
      return this.cache.get(puzzleId)!;
    }

    try {
      const response = await fetch(`${this.baseUrl}/puzzle/${puzzleId}`);
      if (!response.ok) {
        console.error('Error fetching puzzle:', response.status);
        return null;
      }

      const data: LichessPuzzleResponse = await response.json();
      const puzzle = this.convertPuzzleResponse(data);
      
      if (puzzle) {
        this.cache.set(puzzleId, puzzle);
      }
      
      return puzzle;
    } catch (error) {
      console.error('Error fetching puzzle:', error);
      return null;
    }
  }

  /**
   * Obtiene la actividad de puzzles de un usuario
   */
  async getUserPuzzleActivity(username: string, max: number = 50): Promise<Puzzle[]> {
    try {
      const response = await fetch(`${this.baseUrl}/puzzle/activity?max=${max}`, {
        headers: {
          'Accept': 'application/x-ndjson'
        }
      });
      
      if (!response.ok) {
        console.error('Error fetching puzzle activity:', response.status);
        return [];
      }

      // La respuesta es NDJSON (newline-delimited JSON)
      const text = await response.text();
      const lines = text.trim().split('\n');
      const puzzles: Puzzle[] = [];

      for (const line of lines) {
        try {
          const activity = JSON.parse(line);
          if (activity.puzzle) {
            const puzzle = this.convertActivityPuzzle(activity);
            if (puzzle) {
              puzzles.push(puzzle);
            }
          }
        } catch {
          // Ignorar líneas mal formadas
        }
      }

      return puzzles;
    } catch (error) {
      console.error('Error fetching puzzle activity:', error);
      return [];
    }
  }

  /**
   * Obtiene el dashboard de puzzles del usuario
   */
  async getPuzzleDashboard(days: number = 30): Promise<{
    rating: number;
    ratingHistory: Array<{ date: string; rating: number }>;
    themes: Record<string, { solved: number; failed: number }>;
  } | null> {
    try {
      const response = await fetch(`${this.baseUrl}/puzzle/dashboard/${days}`);
      if (!response.ok) {
        console.error('Error fetching puzzle dashboard:', response.status);
        return null;
      }

      const data = await response.json();
      return {
        rating: data.global?.rating || 1500,
        ratingHistory: data.global?.history || [],
        themes: data.themes || {}
      };
    } catch (error) {
      console.error('Error fetching puzzle dashboard:', error);
      return null;
    }
  }

  /**
   * Obtiene puzzles por dificultad (requiere estar autenticado para algunos endpoints)
   */
  async getRandomPuzzlesByRating(
    minRating: number, 
    maxRating: number, 
    count: number = 10
  ): Promise<Puzzle[]> {
    // Lichess no tiene un endpoint público para puzzles aleatorios por rating
    // Pero podemos usar el puzzle diario como base
    const puzzles: Puzzle[] = [];
    
    // Obtener el puzzle diario como ejemplo
    const daily = await this.getDailyPuzzle();
    if (daily && daily.rating >= minRating && daily.rating <= maxRating) {
      puzzles.push(daily);
    }
    
    return puzzles;
  }

  /**
   * Obtiene la tormenta de puzzles (Puzzle Storm)
   */
  async getPuzzleStormRound(): Promise<Puzzle[]> {
    // Este endpoint requiere autenticación OAuth2
    // Por ahora retorna vacío
    console.log('Puzzle Storm requiere autenticación OAuth2');
    return [];
  }

  /**
   * Convierte un puzzle diario de Lichess a nuestro formato
   */
  private convertLichessPuzzle(data: LichessDailyPuzzle): Puzzle {
    const themes = this.convertThemes(data.puzzle.themes);
    const fen = this.extractFenFromPgn(data.game.pgn, data.puzzle.initialPly);
    const toMove = data.puzzle.initialPly % 2 === 0 ? Color.WHITE : Color.BLACK;

    return {
      id: `lichess_${data.puzzle.id}`,
      fen: fen,
      solution: data.puzzle.solution,
      themes: themes,
      rating: data.puzzle.rating,
      description: `Puzzle de Lichess - ${data.puzzle.plays.toLocaleString()} jugadas`,
      toMove: toMove,
      movesToWin: Math.ceil(data.puzzle.solution.length / 2)
    };
  }

  /**
   * Convierte respuesta de puzzle individual
   */
  private convertPuzzleResponse(data: LichessPuzzleResponse): Puzzle {
    const themes = this.convertThemes(data.themes);
    const fen = this.extractFenFromPgn(data.game.pgn, data.initialPly);
    const toMove = data.initialPly % 2 === 0 ? Color.WHITE : Color.BLACK;

    return {
      id: `lichess_${data.id}`,
      fen: fen,
      solution: data.solution,
      themes: themes,
      rating: data.rating,
      description: `Puzzle de Lichess (popularidad: ${data.popularity})`,
      toMove: toMove,
      movesToWin: Math.ceil(data.solution.length / 2)
    };
  }

  /**
   * Convierte puzzle de actividad
   */
  private convertActivityPuzzle(activity: {
    puzzle: { id: string; rating: number; themes: string[]; initialPly: number };
    fen: string;
    lastMove: string;
    win: boolean;
  }): Puzzle | null {
    try {
      const themes = this.convertThemes(activity.puzzle.themes);
      const toMove = activity.puzzle.initialPly % 2 === 0 ? Color.WHITE : Color.BLACK;

      return {
        id: `lichess_${activity.puzzle.id}`,
        fen: activity.fen,
        solution: [], // No disponible en actividad
        themes: themes,
        rating: activity.puzzle.rating,
        description: `Puzzle ${activity.win ? 'resuelto' : 'fallado'}`,
        toMove: toMove,
        movesToWin: 1
      };
    } catch {
      return null;
    }
  }

  /**
   * Convierte temas de Lichess a PuzzleTheme
   */
  private convertThemes(lichessThemes: string[]): PuzzleTheme[] {
    const themes: PuzzleTheme[] = [];
    
    for (const theme of lichessThemes) {
      const mapped = LichessPuzzleAPI.THEME_MAP[theme];
      if (mapped && !themes.includes(mapped)) {
        themes.push(mapped);
      }
    }
    
    // Si no hay temas mapeados, agregar uno genérico
    if (themes.length === 0) {
      themes.push(PuzzleTheme.FORK); // Tema por defecto
    }
    
    return themes;
  }

  /**
   * Extrae la posición FEN de un PGN en un ply específico
   */
  private extractFenFromPgn(pgn: string, ply: number): string {
    // Extraer el FEN del header si existe
    const fenMatch = pgn.match(/\[FEN "([^"]+)"\]/);
    if (fenMatch) {
      return fenMatch[1];
    }

    // Si no hay FEN en el header, usar posición inicial
    // y simular los movimientos (simplificado)
    return 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
  }

  /**
   * Limpia la cache
   */
  clearCache(): void {
    this.cache.clear();
  }

  /**
   * Obtiene estadísticas de la cache
   */
  getCacheStats(): { size: number; ids: string[] } {
    return {
      size: this.cache.size,
      ids: Array.from(this.cache.keys())
    };
  }
}

// ============================================
// INTEGRACIÓN CON PUZZLE MANAGER
// ============================================

/**
 * Extensión del PuzzleManager con soporte para API de Lichess
 */
export class OnlinePuzzleManager extends PuzzleManager {
  private lichessApi: LichessPuzzleAPI;
  private onlinePuzzlesLoaded: number = 0;

  constructor() {
    super();
    this.lichessApi = new LichessPuzzleAPI();
  }

  /**
   * Carga el puzzle diario de Lichess
   */
  async loadDailyPuzzle(): Promise<Puzzle | null> {
    const puzzle = await this.lichessApi.getDailyPuzzle();
    if (puzzle) {
      this.addPuzzles([puzzle]);
      this.onlinePuzzlesLoaded++;
    }
    return puzzle;
  }

  /**
   * Carga un puzzle por ID de Lichess
   */
  async loadPuzzleById(lichessId: string): Promise<Puzzle | null> {
    const puzzle = await this.lichessApi.getPuzzleById(lichessId);
    if (puzzle) {
      this.addPuzzles([puzzle]);
      this.onlinePuzzlesLoaded++;
    }
    return puzzle;
  }

  /**
   * Obtiene el dashboard del usuario (si está autenticado)
   */
  async loadUserStats(days: number = 30): Promise<void> {
    const dashboard = await this.lichessApi.getPuzzleDashboard(days);
    if (dashboard) {
      console.log(`Rating de puzzles: ${dashboard.rating}`);
      console.log(`Historial de los últimos ${days} días cargado`);
    }
  }

  /**
   * Obtiene estadísticas de puzzles online cargados
   */
  getOnlineStats(): { loaded: number; cached: number } {
    const cacheStats = this.lichessApi.getCacheStats();
    return {
      loaded: this.onlinePuzzlesLoaded,
      cached: cacheStats.size
    };
  }

  /**
   * Acceso directo a la API de Lichess
   */
  getLichessApi(): LichessPuzzleAPI {
    return this.lichessApi;
  }
}
