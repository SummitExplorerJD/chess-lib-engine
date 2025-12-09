/**
 * Motor de Inteligencia Artificial para Ajedrez Cuántico
 * 
 * Implementa algoritmo Minimax con poda Alfa-Beta
 * Profundidad configurable de 1 a 10
 */

import {
  Color,
  PieceType,
  Position,
  QuantumMoveType,
  positionToNotation
} from './types';
import { QuantumBoard } from './quantum-board';
import { QuantumPiece } from './quantum-piece';
import { MoveGenerator, GeneratedMove } from './move-generator';
import { QuantumChessEngine, GameStatus } from './quantum-engine';
import { GameAnalyzer } from './analyzer';

// ============================================
// INTERFACES Y TIPOS
// ============================================

/** Configuración del motor de IA */
export interface AIConfig {
  /** Profundidad de búsqueda (1-10) */
  depth: number;
  /** Usar poda alfa-beta (recomendado) */
  useAlphaBeta: boolean;
  /** Tiempo máximo de búsqueda en ms (0 = sin límite) */
  maxTime: number;
  /** Considerar movimientos cuánticos */
  useQuantumMoves: boolean;
  /** Agresividad (0-1): 0 = defensivo, 1 = agresivo */
  aggressiveness: number;
  /** Probabilidad mínima para considerar captura cuántica */
  minQuantumCaptureProbability: number;
  /** Usar ordenamiento de movimientos (mejora poda) */
  useMoveOrdering: boolean;
  /** Usar tablas de transposición (caché) */
  useTranspositionTable: boolean;
  /** Mostrar información de búsqueda */
  verbose: boolean;
}

/** Resultado de la búsqueda de IA */
export interface AISearchResult {
  /** Mejor movimiento encontrado */
  bestMove: GeneratedMove | null;
  /** Evaluación de la posición */
  evaluation: number;
  /** Profundidad alcanzada */
  depthSearched: number;
  /** Nodos evaluados */
  nodesEvaluated: number;
  /** Tiempo de búsqueda en ms */
  searchTime: number;
  /** Línea principal (variante) */
  principalVariation: GeneratedMove[];
  /** Información adicional */
  info: string;
}

/** Niveles de dificultad predefinidos */
export enum AIDifficulty {
  BEGINNER = 'beginner',       // Profundidad 1-2
  EASY = 'easy',               // Profundidad 2-3
  MEDIUM = 'medium',           // Profundidad 3-4
  HARD = 'hard',               // Profundidad 5-6
  EXPERT = 'expert',           // Profundidad 7-8
  MASTER = 'master'            // Profundidad 9-10
}

/** Entrada de tabla de transposición */
interface TranspositionEntry {
  hash: string;
  depth: number;
  evaluation: number;
  flag: 'exact' | 'lower' | 'upper';
  bestMove?: GeneratedMove;
}

// ============================================
// VALORES Y CONSTANTES
// ============================================

const PIECE_VALUES: Record<PieceType, number> = {
  [PieceType.PAWN]: 100,
  [PieceType.KNIGHT]: 320,
  [PieceType.BISHOP]: 330,
  [PieceType.ROOK]: 500,
  [PieceType.QUEEN]: 900,
  [PieceType.KING]: 20000
};

const CHECKMATE_SCORE = 100000;
const STALEMATE_SCORE = 0;
const INFINITY_SCORE = 999999;

// Configuración por defecto
const DEFAULT_AI_CONFIG: AIConfig = {
  depth: 4,
  useAlphaBeta: true,
  maxTime: 30000, // 30 segundos
  useQuantumMoves: true,
  aggressiveness: 0.5,
  minQuantumCaptureProbability: 0.3,
  useMoveOrdering: true,
  useTranspositionTable: true,
  verbose: false
};

// Configuraciones por dificultad
const DIFFICULTY_CONFIGS: Record<AIDifficulty, Partial<AIConfig>> = {
  [AIDifficulty.BEGINNER]: {
    depth: 1,
    useQuantumMoves: false,
    useMoveOrdering: false,
    aggressiveness: 0.3
  },
  [AIDifficulty.EASY]: {
    depth: 2,
    useQuantumMoves: true,
    aggressiveness: 0.4
  },
  [AIDifficulty.MEDIUM]: {
    depth: 4,
    useQuantumMoves: true,
    aggressiveness: 0.5
  },
  [AIDifficulty.HARD]: {
    depth: 6,
    useQuantumMoves: true,
    aggressiveness: 0.6
  },
  [AIDifficulty.EXPERT]: {
    depth: 8,
    useQuantumMoves: true,
    aggressiveness: 0.7
  },
  [AIDifficulty.MASTER]: {
    depth: 10,
    useQuantumMoves: true,
    aggressiveness: 0.8
  }
};

// ============================================
// CLASE PRINCIPAL: ChessAI
// ============================================

export class ChessAI {
  private config: AIConfig;
  private engine: QuantumChessEngine;
  private analyzer: GameAnalyzer;
  private transpositionTable: Map<string, TranspositionEntry>;
  private nodesEvaluated: number;
  private searchStartTime: number;
  private searchCancelled: boolean;

  constructor(engine: QuantumChessEngine, config?: Partial<AIConfig>) {
    this.engine = engine;
    this.config = { ...DEFAULT_AI_CONFIG, ...config };
    this.analyzer = new GameAnalyzer(engine.getBoard());
    this.transpositionTable = new Map();
    this.nodesEvaluated = 0;
    this.searchStartTime = 0;
    this.searchCancelled = false;

    // Validar profundidad
    this.config.depth = Math.max(1, Math.min(10, this.config.depth));
  }

  // ============================================
  // CONFIGURACIÓN
  // ============================================

  /**
   * Establece la profundidad de búsqueda (1-10)
   */
  setDepth(depth: number): void {
    this.config.depth = Math.max(1, Math.min(10, depth));
  }

  /**
   * Obtiene la profundidad actual
   */
  getDepth(): number {
    return this.config.depth;
  }

  /**
   * Establece la dificultad predefinida
   */
  setDifficulty(difficulty: AIDifficulty): void {
    const diffConfig = DIFFICULTY_CONFIGS[difficulty];
    this.config = { ...this.config, ...diffConfig };
  }

  /**
   * Actualiza la configuración
   */
  setConfig(config: Partial<AIConfig>): void {
    this.config = { ...this.config, ...config };
    if (config.depth !== undefined) {
      this.config.depth = Math.max(1, Math.min(10, config.depth));
    }
  }

  /**
   * Obtiene la configuración actual
   */
  getConfig(): AIConfig {
    return { ...this.config };
  }

  /**
   * Actualiza el motor de juego
   */
  setEngine(engine: QuantumChessEngine): void {
    this.engine = engine;
    this.analyzer.setBoard(engine.getBoard());
  }

  // ============================================
  // BÚSQUEDA DEL MEJOR MOVIMIENTO
  // ============================================

  /**
   * Encuentra el mejor movimiento para la posición actual
   */
  findBestMove(): AISearchResult {
    this.nodesEvaluated = 0;
    this.searchStartTime = Date.now();
    this.searchCancelled = false;
    this.analyzer.setBoard(this.engine.getBoard());

    const currentTurn = this.engine.getGameState().currentTurn;
    const isMaximizing = currentTurn === Color.WHITE;

    // Obtener movimientos legales
    let moves = this.engine.getLegalMoves(this.config.useQuantumMoves);

    if (moves.length === 0) {
      return {
        bestMove: null,
        evaluation: this.evaluateTerminal(),
        depthSearched: 0,
        nodesEvaluated: 0,
        searchTime: Date.now() - this.searchStartTime,
        principalVariation: [],
        info: 'No hay movimientos legales'
      };
    }

    // Ordenar movimientos para mejor poda
    if (this.config.useMoveOrdering) {
      moves = this.orderMoves(moves);
    }

    let bestMove: GeneratedMove | null = null;
    let bestEval = isMaximizing ? -INFINITY_SCORE : INFINITY_SCORE;
    const principalVariation: GeneratedMove[] = [];

    // Búsqueda iterativa en profundidad (opcional para límite de tiempo)
    const targetDepth = this.config.depth;

    if (this.config.verbose) {
      console.log(`🤖 IA buscando a profundidad ${targetDepth}...`);
    }

    for (const move of moves) {
      // Verificar límite de tiempo
      if (this.isTimeUp()) {
        this.searchCancelled = true;
        break;
      }

      // Simular movimiento
      const engineCopy = this.cloneEngine();
      const result = engineCopy.makeMove(move);
      
      if (!result.success) continue;

      // Búsqueda recursiva
      let evaluation: number;
      
      if (this.config.useAlphaBeta) {
        evaluation = this.alphaBeta(
          engineCopy,
          targetDepth - 1,
          -INFINITY_SCORE,
          INFINITY_SCORE,
          !isMaximizing
        );
      } else {
        evaluation = this.minimax(engineCopy, targetDepth - 1, !isMaximizing);
      }

      // Actualizar mejor movimiento
      if (isMaximizing) {
        if (evaluation > bestEval) {
          bestEval = evaluation;
          bestMove = move;
        }
      } else {
        if (evaluation < bestEval) {
          bestEval = evaluation;
          bestMove = move;
        }
      }
    }

    // Si no encontramos nada, usar el primer movimiento
    if (!bestMove && moves.length > 0) {
      bestMove = moves[0];
    }

    const searchTime = Date.now() - this.searchStartTime;

    if (this.config.verbose && bestMove) {
      console.log(`✅ Mejor movimiento: ${bestMove.notation} (eval: ${this.formatEval(bestEval)})`);
      console.log(`   Nodos: ${this.nodesEvaluated}, Tiempo: ${searchTime}ms`);
    }

    return {
      bestMove,
      evaluation: bestEval,
      depthSearched: targetDepth,
      nodesEvaluated: this.nodesEvaluated,
      searchTime,
      principalVariation: bestMove ? [bestMove] : [],
      info: this.searchCancelled ? 'Búsqueda interrumpida por tiempo' : 'Búsqueda completa'
    };
  }

  /**
   * Algoritmo Minimax básico
   */
  private minimax(
    engine: QuantumChessEngine,
    depth: number,
    isMaximizing: boolean
  ): number {
    this.nodesEvaluated++;

    // Verificar tiempo
    if (this.isTimeUp()) {
      return this.evaluate(engine);
    }

    // Caso base
    if (depth === 0) {
      return this.evaluate(engine);
    }

    const status = engine.getGameState().status;
    if (status === GameStatus.CHECKMATE || status === GameStatus.STALEMATE) {
      return this.evaluateTerminalState(engine, depth);
    }

    const moves = engine.getLegalMoves(this.config.useQuantumMoves);
    
    if (moves.length === 0) {
      return this.evaluateTerminalState(engine, depth);
    }

    if (isMaximizing) {
      let maxEval = -INFINITY_SCORE;
      
      for (const move of moves) {
        const engineCopy = this.cloneEngineFrom(engine);
        const result = engineCopy.makeMove(move);
        if (!result.success) continue;

        const evaluation = this.minimax(engineCopy, depth - 1, false);
        maxEval = Math.max(maxEval, evaluation);
      }
      
      return maxEval;
    } else {
      let minEval = INFINITY_SCORE;
      
      for (const move of moves) {
        const engineCopy = this.cloneEngineFrom(engine);
        const result = engineCopy.makeMove(move);
        if (!result.success) continue;

        const evaluation = this.minimax(engineCopy, depth - 1, true);
        minEval = Math.min(minEval, evaluation);
      }
      
      return minEval;
    }
  }

  /**
   * Algoritmo Minimax con poda Alfa-Beta
   */
  private alphaBeta(
    engine: QuantumChessEngine,
    depth: number,
    alpha: number,
    beta: number,
    isMaximizing: boolean
  ): number {
    this.nodesEvaluated++;

    // Verificar tiempo
    if (this.isTimeUp()) {
      return this.evaluate(engine);
    }

    // Verificar tabla de transposición
    if (this.config.useTranspositionTable) {
      const hash = this.hashPosition(engine);
      const entry = this.transpositionTable.get(hash);
      
      if (entry && entry.depth >= depth) {
        if (entry.flag === 'exact') {
          return entry.evaluation;
        } else if (entry.flag === 'lower') {
          alpha = Math.max(alpha, entry.evaluation);
        } else if (entry.flag === 'upper') {
          beta = Math.min(beta, entry.evaluation);
        }
        
        if (alpha >= beta) {
          return entry.evaluation;
        }
      }
    }

    // Caso base
    if (depth === 0) {
      return this.quiescenceSearch(engine, alpha, beta, isMaximizing);
    }

    const status = engine.getGameState().status;
    if (status === GameStatus.CHECKMATE || status === GameStatus.STALEMATE) {
      return this.evaluateTerminalState(engine, depth);
    }

    let moves = engine.getLegalMoves(this.config.useQuantumMoves);
    
    if (moves.length === 0) {
      return this.evaluateTerminalState(engine, depth);
    }

    // Ordenar movimientos
    if (this.config.useMoveOrdering) {
      moves = this.orderMoves(moves);
    }

    let bestMove: GeneratedMove | undefined;

    if (isMaximizing) {
      let maxEval = -INFINITY_SCORE;
      
      for (const move of moves) {
        const engineCopy = this.cloneEngineFrom(engine);
        const result = engineCopy.makeMove(move);
        if (!result.success) continue;

        const evaluation = this.alphaBeta(engineCopy, depth - 1, alpha, beta, false);
        
        if (evaluation > maxEval) {
          maxEval = evaluation;
          bestMove = move;
        }
        
        alpha = Math.max(alpha, evaluation);
        
        // Poda beta
        if (beta <= alpha) {
          break;
        }
      }
      
      // Guardar en tabla de transposición
      this.storeTransposition(engine, depth, maxEval, alpha, beta, bestMove);
      
      return maxEval;
    } else {
      let minEval = INFINITY_SCORE;
      
      for (const move of moves) {
        const engineCopy = this.cloneEngineFrom(engine);
        const result = engineCopy.makeMove(move);
        if (!result.success) continue;

        const evaluation = this.alphaBeta(engineCopy, depth - 1, alpha, beta, true);
        
        if (evaluation < minEval) {
          minEval = evaluation;
          bestMove = move;
        }
        
        beta = Math.min(beta, evaluation);
        
        // Poda alfa
        if (beta <= alpha) {
          break;
        }
      }
      
      // Guardar en tabla de transposición
      this.storeTransposition(engine, depth, minEval, alpha, beta, bestMove);
      
      return minEval;
    }
  }

  /**
   * Búsqueda de quietud - evita efecto horizonte
   */
  private quiescenceSearch(
    engine: QuantumChessEngine,
    alpha: number,
    beta: number,
    isMaximizing: boolean,
    maxDepth: number = 4
  ): number {
    this.nodesEvaluated++;

    const standPat = this.evaluate(engine);

    if (maxDepth === 0) {
      return standPat;
    }

    if (isMaximizing) {
      if (standPat >= beta) return beta;
      alpha = Math.max(alpha, standPat);
    } else {
      if (standPat <= alpha) return alpha;
      beta = Math.min(beta, standPat);
    }

    // Solo buscar capturas
    const moves = engine.getLegalMoves(false).filter(m => m.capturedPieceId);
    
    for (const move of moves) {
      const engineCopy = this.cloneEngineFrom(engine);
      const result = engineCopy.makeMove(move);
      if (!result.success) continue;

      const score = this.quiescenceSearch(engineCopy, alpha, beta, !isMaximizing, maxDepth - 1);

      if (isMaximizing) {
        alpha = Math.max(alpha, score);
        if (alpha >= beta) return beta;
      } else {
        beta = Math.min(beta, score);
        if (beta <= alpha) return alpha;
      }
    }

    return isMaximizing ? alpha : beta;
  }

  // ============================================
  // EVALUACIÓN
  // ============================================

  /**
   * Evalúa la posición actual
   */
  private evaluate(engine: QuantumChessEngine): number {
    const board = engine.getBoard();
    let score = 0;

    // Material
    for (const piece of board.getAllActivePieces()) {
      const value = PIECE_VALUES[piece.type];
      const multiplier = piece.color === Color.WHITE ? 1 : -1;
      
      // Considerar probabilidad si está en superposición
      if (piece.isSuperposed) {
        const avgProb = piece.positions.reduce((sum, pos) => 
          sum + piece.getProbability(pos), 0) / piece.positions.length;
        score += value * multiplier * avgProb;
      } else {
        score += value * multiplier;
      }
    }

    // Posición (usando tablas simplificadas)
    score += this.evaluatePosition(board);

    // Movilidad
    const whiteMoves = new MoveGenerator(board).generateAllMoves(Color.WHITE, false).length;
    const blackMoves = new MoveGenerator(board).generateAllMoves(Color.BLACK, false).length;
    score += (whiteMoves - blackMoves) * 10;

    // Bonus cuántico
    score += this.evaluateQuantumState(board);

    // Control del centro
    score += this.evaluateCenterControl(board);

    // Seguridad del rey
    score += this.evaluateKingSafety(board);

    return score;
  }

  /**
   * Evalúa posición de las piezas
   */
  private evaluatePosition(board: QuantumBoard): number {
    let score = 0;
    
    const pawnTable = [
      [0,  0,  0,  0,  0,  0,  0,  0],
      [50, 50, 50, 50, 50, 50, 50, 50],
      [10, 10, 20, 30, 30, 20, 10, 10],
      [5,  5, 10, 25, 25, 10,  5,  5],
      [0,  0,  0, 20, 20,  0,  0,  0],
      [5, -5,-10,  0,  0,-10, -5,  5],
      [5, 10, 10,-20,-20, 10, 10,  5],
      [0,  0,  0,  0,  0,  0,  0,  0]
    ];

    const knightTable = [
      [-50,-40,-30,-30,-30,-30,-40,-50],
      [-40,-20,  0,  0,  0,  0,-20,-40],
      [-30,  0, 10, 15, 15, 10,  0,-30],
      [-30,  5, 15, 20, 20, 15,  5,-30],
      [-30,  0, 15, 20, 20, 15,  0,-30],
      [-30,  5, 10, 15, 15, 10,  5,-30],
      [-40,-20,  0,  5,  5,  0,-20,-40],
      [-50,-40,-30,-30,-30,-30,-40,-50]
    ];

    for (const piece of board.getAllActivePieces()) {
      if (piece.captured) continue;

      for (const pos of piece.positions) {
        const prob = piece.getProbability(pos);
        const row = piece.color === Color.WHITE ? 7 - pos.rank : pos.rank;
        const col = pos.file;
        
        let posValue = 0;
        
        if (piece.type === PieceType.PAWN) {
          posValue = pawnTable[row][col];
        } else if (piece.type === PieceType.KNIGHT) {
          posValue = knightTable[row][col];
        }
        
        score += (piece.color === Color.WHITE ? posValue : -posValue) * prob;
      }
    }

    return score;
  }

  /**
   * Evalúa estado cuántico
   */
  private evaluateQuantumState(board: QuantumBoard): number {
    let score = 0;

    for (const piece of board.getAllActivePieces()) {
      const multiplier = piece.color === Color.WHITE ? 1 : -1;

      // Bonus por superposición (flexibilidad)
      if (piece.isSuperposed) {
        score += 15 * multiplier * piece.positions.length;
      }

      // Bonus por entrelazamiento
      if (piece.isEntangled) {
        score += 10 * multiplier;
      }
    }

    return score;
  }

  /**
   * Evalúa control del centro
   */
  private evaluateCenterControl(board: QuantumBoard): number {
    let score = 0;
    const centerSquares = [
      { file: 3, rank: 3 }, { file: 3, rank: 4 },
      { file: 4, rank: 3 }, { file: 4, rank: 4 }
    ];

    for (const square of centerSquares) {
      const pieces = board.getPiecesAt(square);
      for (const piece of pieces) {
        const prob = piece.getProbability(square);
        score += (piece.color === Color.WHITE ? 30 : -30) * prob;
      }
    }

    return score;
  }

  /**
   * Evalúa seguridad del rey
   */
  private evaluateKingSafety(board: QuantumBoard): number {
    let score = 0;

    for (const color of [Color.WHITE, Color.BLACK]) {
      const king = board.getKing(color);
      if (!king) continue;

      const multiplier = color === Color.WHITE ? 1 : -1;
      
      for (const pos of king.positions) {
        // Bonus por enroque (rey en esquina)
        if ((pos.file === 6 || pos.file === 2) && (pos.rank === 0 || pos.rank === 7)) {
          score += 50 * multiplier;
        }
        
        // Penalización por rey expuesto en el centro
        if (pos.file >= 2 && pos.file <= 5 && pos.rank >= 2 && pos.rank <= 5) {
          score -= 30 * multiplier;
        }
      }
    }

    return score;
  }

  /**
   * Evalúa posición terminal
   */
  private evaluateTerminal(): number {
    const status = this.engine.getGameState().status;
    const turn = this.engine.getGameState().currentTurn;

    if (status === GameStatus.CHECKMATE) {
      // El jugador actual está en jaque mate, perdió
      return turn === Color.WHITE ? -CHECKMATE_SCORE : CHECKMATE_SCORE;
    }

    if (status === GameStatus.STALEMATE) {
      return STALEMATE_SCORE;
    }

    return this.evaluate(this.engine);
  }

  /**
   * Evalúa estado terminal con bonus por mate rápido
   */
  private evaluateTerminalState(engine: QuantumChessEngine, depth: number): number {
    const status = engine.getGameState().status;
    const turn = engine.getGameState().currentTurn;

    if (status === GameStatus.CHECKMATE) {
      // Bonus por mate más rápido
      const mateBonus = depth * 100;
      return turn === Color.WHITE 
        ? -CHECKMATE_SCORE - mateBonus 
        : CHECKMATE_SCORE + mateBonus;
    }

    if (status === GameStatus.STALEMATE) {
      return STALEMATE_SCORE;
    }

    return this.evaluate(engine);
  }

  // ============================================
  // ORDENAMIENTO DE MOVIMIENTOS
  // ============================================

  /**
   * Ordena movimientos para mejorar poda alfa-beta
   */
  private orderMoves(moves: GeneratedMove[]): GeneratedMove[] {
    return moves.sort((a, b) => {
      // 1. Capturas primero (MVV-LVA: Most Valuable Victim - Least Valuable Attacker)
      const aCapture = a.capturedPieceId ? this.getCaptureScore(a) : 0;
      const bCapture = b.capturedPieceId ? this.getCaptureScore(b) : 0;
      
      if (aCapture !== bCapture) {
        return bCapture - aCapture;
      }

      // 2. Promociones
      if (a.isPromotion !== b.isPromotion) {
        return a.isPromotion ? -1 : 1;
      }

      // 3. Jaques
      // (requeriría simulación, omitido por eficiencia)

      // 4. Movimientos cuánticos (prioridad media)
      if (a.isQuantum !== b.isQuantum) {
        return a.isQuantum ? 1 : -1;
      }

      // 5. Movimientos al centro
      const aCenter = this.getCenterDistance(a);
      const bCenter = this.getCenterDistance(b);
      
      return aCenter - bCenter;
    });
  }

  private getCaptureScore(move: GeneratedMove): number {
    const piece = this.engine.getBoard().getPiece(move.pieceId);
    const captured = move.capturedPieceId 
      ? this.engine.getBoard().getPiece(move.capturedPieceId)
      : null;

    if (!piece || !captured) return 0;

    // MVV-LVA: Capturar pieza valiosa con pieza menos valiosa
    return PIECE_VALUES[captured.type] * 10 - PIECE_VALUES[piece.type];
  }

  private getCenterDistance(move: GeneratedMove): number {
    const to = Array.isArray(move.to) ? move.to[0] : move.to;
    const centerFile = 3.5;
    const centerRank = 3.5;
    return Math.abs(to.file - centerFile) + Math.abs(to.rank - centerRank);
  }

  // ============================================
  // UTILIDADES
  // ============================================

  /**
   * Clona el motor actual
   */
  private cloneEngine(): QuantumChessEngine {
    const json = this.engine.export('json');
    const newEngine = new QuantumChessEngine(this.engine.getConfig());
    newEngine.importFromJSON(json);
    return newEngine;
  }

  /**
   * Clona un motor específico
   */
  private cloneEngineFrom(engine: QuantumChessEngine): QuantumChessEngine {
    const json = engine.export('json');
    const newEngine = new QuantumChessEngine(engine.getConfig());
    newEngine.importFromJSON(json);
    return newEngine;
  }

  /**
   * Verifica si se agotó el tiempo
   */
  private isTimeUp(): boolean {
    if (this.config.maxTime === 0) return false;
    return Date.now() - this.searchStartTime > this.config.maxTime;
  }

  /**
   * Genera hash de posición (simplificado)
   */
  private hashPosition(engine: QuantumChessEngine): string {
    return engine.export('fen');
  }

  /**
   * Guarda en tabla de transposición
   */
  private storeTransposition(
    engine: QuantumChessEngine,
    depth: number,
    evaluation: number,
    alpha: number,
    beta: number,
    bestMove?: GeneratedMove
  ): void {
    if (!this.config.useTranspositionTable) return;

    const hash = this.hashPosition(engine);
    let flag: TranspositionEntry['flag'];

    if (evaluation <= alpha) {
      flag = 'upper';
    } else if (evaluation >= beta) {
      flag = 'lower';
    } else {
      flag = 'exact';
    }

    this.transpositionTable.set(hash, {
      hash,
      depth,
      evaluation,
      flag,
      bestMove
    });

    // Limitar tamaño de la tabla
    if (this.transpositionTable.size > 100000) {
      const keys = Array.from(this.transpositionTable.keys());
      for (let i = 0; i < 10000; i++) {
        this.transpositionTable.delete(keys[i]);
      }
    }
  }

  /**
   * Limpia la tabla de transposición
   */
  clearTranspositionTable(): void {
    this.transpositionTable.clear();
  }

  /**
   * Formatea evaluación
   */
  private formatEval(score: number): string {
    if (Math.abs(score) > CHECKMATE_SCORE - 1000) {
      const moves = Math.ceil((CHECKMATE_SCORE - Math.abs(score)) / 100);
      return score > 0 ? `M${moves}` : `-M${moves}`;
    }
    return (score / 100).toFixed(2);
  }

  // ============================================
  // API SIMPLE
  // ============================================

  /**
   * Obtiene el mejor movimiento y lo ejecuta
   */
  playBestMove(): AISearchResult & { executed: boolean } {
    const result = this.findBestMove();
    
    if (result.bestMove) {
      const moveResult = this.engine.makeMove(result.bestMove);
      return { ...result, executed: moveResult.success };
    }
    
    return { ...result, executed: false };
  }

  /**
   * Sugiere el mejor movimiento sin ejecutarlo
   */
  suggestMove(): GeneratedMove | null {
    return this.findBestMove().bestMove;
  }

  /**
   * Obtiene evaluación de la posición actual
   */
  getEvaluation(): { score: number; formatted: string } {
    const score = this.evaluate(this.engine);
    return {
      score,
      formatted: this.formatEval(score)
    };
  }
}

// ============================================
// FUNCIONES DE CONVENIENCIA
// ============================================

/**
 * Crea una IA para un motor existente
 */
export function createAI(engine: QuantumChessEngine, depth: number = 4): ChessAI {
  return new ChessAI(engine, { depth: Math.max(1, Math.min(10, depth)) });
}

/**
 * Crea una IA con dificultad predefinida
 */
export function createAIWithDifficulty(
  engine: QuantumChessEngine, 
  difficulty: AIDifficulty
): ChessAI {
  const ai = new ChessAI(engine);
  ai.setDifficulty(difficulty);
  return ai;
}

/**
 * Obtiene información sobre los niveles de dificultad
 */
export function getDifficultyInfo(): Record<AIDifficulty, { depth: number; description: string }> {
  return {
    [AIDifficulty.BEGINNER]: { depth: 1, description: 'Principiante - Movimientos básicos' },
    [AIDifficulty.EASY]: { depth: 2, description: 'Fácil - Algo de táctica' },
    [AIDifficulty.MEDIUM]: { depth: 4, description: 'Medio - Táctica sólida' },
    [AIDifficulty.HARD]: { depth: 6, description: 'Difícil - Planificación avanzada' },
    [AIDifficulty.EXPERT]: { depth: 8, description: 'Experto - Cálculo profundo' },
    [AIDifficulty.MASTER]: { depth: 10, description: 'Maestro - Nivel máximo' }
  };
}
