/**
 * Sistema de Historial y Análisis Post-Partida
 * 
 * Guarda historial completo de la partida y permite
 * análisis detallado después de terminar
 */

import {
  Color,
  PieceType,
  Position,
  positionToNotation
} from './types';
import { QuantumChessEngine, GameStatus } from './quantum-engine';
import { GeneratedMove } from './move-generator';
import { ChessAI } from './ai';
import { EnhancedAnalyzer } from './enhanced-analyzer';

// ============================================
// INTERFACES
// ============================================

export interface HistoryMove {
  moveNumber: number;
  color: Color;
  move: GeneratedMove;
  fen: string;
  evaluation?: number;
  bestMove?: string;
  accuracy?: number;
  timeSpent?: number;
  isBlunder?: boolean;
  isMistake?: boolean;
  isInaccuracy?: boolean;
  isBrilliant?: boolean;
  isGreat?: boolean;
  comment?: string;
  quantumState?: QuantumStateSnapshot;
}

export interface QuantumStateSnapshot {
  superposedPieces: number;
  entangledPairs: number;
  totalProbabilityWeight: number;
}

export interface GameResult {
  winner: Color | null;
  termination: 'checkmate' | 'stalemate' | 'resignation' | 'timeout' | 'draw' | 'agreement';
  reason?: string;
}

export interface GameHistory {
  id: string;
  date: Date;
  white: PlayerInfo;
  black: PlayerInfo;
  result: GameResult | null;
  moves: HistoryMove[];
  initialFen: string;
  timeControl?: TimeControlInfo;
  event?: string;
  site?: string;
  round?: string;
  eco?: string;
  opening?: string;
  variant?: string;
}

export interface PlayerInfo {
  name: string;
  rating?: number;
  isAI?: boolean;
  aiDifficulty?: string;
}

export interface TimeControlInfo {
  initial: number;  // segundos
  increment: number;  // segundos
  type: 'bullet' | 'blitz' | 'rapid' | 'classical' | 'correspondence';
}

export interface MoveAnalysis {
  moveNumber: number;
  played: string;
  best: string;
  evaluation: number;
  bestEvaluation: number;
  accuracy: number;
  classification: MoveClassification;
  principalVariation: string[];
}

export enum MoveClassification {
  BEST = 'best',
  EXCELLENT = 'excellent',
  GOOD = 'good',
  BOOK = 'book',
  INACCURACY = 'inaccuracy',
  MISTAKE = 'mistake',
  BLUNDER = 'blunder',
  BRILLIANT = 'brilliant',
  GREAT = 'great'
}

export interface GameAnalysis {
  averageAccuracy: { white: number; black: number };
  moveClassifications: { white: Map<MoveClassification, number>; black: Map<MoveClassification, number> };
  criticalMoments: CriticalMoment[];
  openingPhase: PhaseAnalysis;
  middlegamePhase: PhaseAnalysis;
  endgamePhase: PhaseAnalysis;
  evaluationGraph: { move: number; eval: number }[];
  suggestions: string[];
}

export interface CriticalMoment {
  moveNumber: number;
  color: Color;
  type: 'turning_point' | 'missed_win' | 'missed_draw' | 'blunder_chain';
  evaluation_before: number;
  evaluation_after: number;
  description: string;
}

export interface PhaseAnalysis {
  startMove: number;
  endMove: number;
  accuracy: { white: number; black: number };
  summary: string;
}

// ============================================
// CLASE: GameHistoryManager
// ============================================

export class GameHistoryManager {
  private currentHistory: GameHistory | null = null;
  private savedGames: Map<string, GameHistory> = new Map();
  private currentMoveStart: number = 0;

  constructor() {}

  /**
   * Inicia una nueva partida
   */
  startNewGame(
    white: PlayerInfo,
    black: PlayerInfo,
    options?: {
      event?: string;
      site?: string;
      timeControl?: TimeControlInfo;
      initialFen?: string;
      variant?: string;
    }
  ): string {
    const id = this.generateGameId();
    
    this.currentHistory = {
      id,
      date: new Date(),
      white,
      black,
      result: null,
      moves: [],
      initialFen: options?.initialFen || 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
      timeControl: options?.timeControl,
      event: options?.event,
      site: options?.site,
      variant: options?.variant
    };

    return id;
  }

  /**
   * Registra un movimiento
   */
  recordMove(
    move: GeneratedMove,
    fen: string,
    engine?: QuantumChessEngine,
    timeSpent?: number
  ): void {
    if (!this.currentHistory) {
      throw new Error('No hay partida activa');
    }

    const moveNumber = Math.floor(this.currentHistory.moves.length / 2) + 1;
    const color = this.currentHistory.moves.length % 2 === 0 ? Color.WHITE : Color.BLACK;

    const historyMove: HistoryMove = {
      moveNumber,
      color,
      move,
      fen,
      timeSpent
    };

    // Capturar estado cuántico si hay engine
    if (engine) {
      const board = engine.getBoard();
      const pieces = board.getAllActivePieces();
      
      // Calcular peso total de probabilidad sumando todas las probabilidades de posiciones
      const totalWeight = pieces.reduce((sum, p) => {
        return sum + p.positions.reduce((pSum, pos) => pSum + p.getProbability(pos), 0);
      }, 0);
      
      historyMove.quantumState = {
        superposedPieces: pieces.filter(p => p.isSuperposed).length,
        entangledPairs: pieces.filter(p => p.isEntangled).length / 2,
        totalProbabilityWeight: totalWeight
      };
    }

    this.currentHistory.moves.push(historyMove);
  }

  /**
   * Finaliza la partida
   */
  endGame(result: GameResult): void {
    if (!this.currentHistory) {
      throw new Error('No hay partida activa');
    }

    this.currentHistory.result = result;
    this.savedGames.set(this.currentHistory.id, { ...this.currentHistory });
  }

  /**
   * Inicia medición de tiempo de movimiento
   */
  startMoveTimer(): void {
    this.currentMoveStart = Date.now();
  }

  /**
   * Obtiene tiempo transcurrido del movimiento actual
   */
  getMoveTime(): number {
    return Date.now() - this.currentMoveStart;
  }

  /**
   * Obtiene historial actual
   */
  getCurrentHistory(): GameHistory | null {
    return this.currentHistory ? { ...this.currentHistory } : null;
  }

  /**
   * Obtiene partida guardada
   */
  getGame(id: string): GameHistory | null {
    return this.savedGames.get(id) || null;
  }

  /**
   * Lista todas las partidas guardadas
   */
  listGames(): GameHistory[] {
    return Array.from(this.savedGames.values());
  }

  /**
   * Exporta historial a JSON
   */
  exportToJSON(id?: string): string {
    const game = id ? this.savedGames.get(id) : this.currentHistory;
    if (!game) throw new Error('Partida no encontrada');
    
    return JSON.stringify(game, null, 2);
  }

  /**
   * Importa historial desde JSON
   */
  importFromJSON(json: string): string {
    const game = JSON.parse(json) as GameHistory;
    game.date = new Date(game.date);
    
    if (!game.id) {
      game.id = this.generateGameId();
    }
    
    this.savedGames.set(game.id, game);
    return game.id;
  }

  /**
   * Genera ID único para partida
   */
  private generateGameId(): string {
    return `game_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Elimina partida guardada
   */
  deleteGame(id: string): boolean {
    return this.savedGames.delete(id);
  }

  /**
   * Busca partidas por criterio
   */
  searchGames(criteria: {
    player?: string;
    dateFrom?: Date;
    dateTo?: Date;
    result?: 'white' | 'black' | 'draw';
    opening?: string;
  }): GameHistory[] {
    return this.listGames().filter(game => {
      if (criteria.player) {
        const playerMatch = 
          game.white.name.toLowerCase().includes(criteria.player.toLowerCase()) ||
          game.black.name.toLowerCase().includes(criteria.player.toLowerCase());
        if (!playerMatch) return false;
      }
      
      if (criteria.dateFrom && game.date < criteria.dateFrom) return false;
      if (criteria.dateTo && game.date > criteria.dateTo) return false;
      
      if (criteria.result) {
        if (criteria.result === 'white' && game.result?.winner !== Color.WHITE) return false;
        if (criteria.result === 'black' && game.result?.winner !== Color.BLACK) return false;
        if (criteria.result === 'draw' && game.result?.winner !== null) return false;
      }
      
      if (criteria.opening && game.opening) {
        if (!game.opening.toLowerCase().includes(criteria.opening.toLowerCase())) return false;
      }
      
      return true;
    });
  }
}

// ============================================
// CLASE: PostGameAnalyzer
// ============================================

export class PostGameAnalyzer {
  private ai: ChessAI;
  private enhancedAnalyzer: EnhancedAnalyzer;

  constructor() {
    const engine = new QuantumChessEngine();
    this.ai = new ChessAI(engine);
    this.enhancedAnalyzer = new EnhancedAnalyzer();
  }

  /**
   * Analiza una partida completa
   */
  analyzeGame(history: GameHistory): GameAnalysis {
    const engine = new QuantumChessEngine();
    const moveAnalyses: MoveAnalysis[] = [];
    const evaluations: { move: number; eval: number }[] = [];
    
    // Cargar posición inicial
    if (history.initialFen !== 'startpos') {
      engine.importFromFEN(history.initialFen);
    }

    // Analizar cada movimiento
    for (let i = 0; i < history.moves.length; i++) {
      const historyMove = history.moves[i];
      
      // Evaluar posición antes del movimiento
      this.ai.setEngine(engine);
      const bestMoveResult = this.ai.findBestMove();
      const positionEval = bestMoveResult.evaluation;
      
      // Guardar evaluación
      evaluations.push({
        move: historyMove.moveNumber,
        eval: historyMove.color === Color.WHITE ? positionEval : -positionEval
      });
      
      // Hacer el movimiento jugado
      engine.makeMove(historyMove.move);
      
      // Evaluar después del movimiento
      this.ai.setEngine(engine);
      const afterEval = this.ai.findBestMove();
      
      // Calcular análisis del movimiento
      const analysis = this.analyzeSingleMove(
        historyMove,
        positionEval,
        afterEval.evaluation,
        bestMoveResult.bestMove?.notation || ''
      );
      
      moveAnalyses.push(analysis);
      
      // Actualizar historyMove con análisis
      historyMove.evaluation = positionEval;
      historyMove.bestMove = bestMoveResult.bestMove?.notation;
      historyMove.accuracy = analysis.accuracy;
      historyMove.isBlunder = analysis.classification === MoveClassification.BLUNDER;
      historyMove.isMistake = analysis.classification === MoveClassification.MISTAKE;
      historyMove.isInaccuracy = analysis.classification === MoveClassification.INACCURACY;
    }

    // Calcular estadísticas
    return this.compileAnalysis(moveAnalyses, evaluations, history);
  }

  /**
   * Analiza un movimiento individual
   */
  private analyzeSingleMove(
    historyMove: HistoryMove,
    evalBefore: number,
    evalAfter: number,
    bestMove: string
  ): MoveAnalysis {
    const playedMove = historyMove.move.notation;
    const isWhite = historyMove.color === Color.WHITE;
    
    // Ajustar evaluación según perspectiva
    const scoreBefore = isWhite ? evalBefore : -evalBefore;
    const scoreAfter = isWhite ? -evalAfter : evalAfter;
    
    // Diferencia de evaluación
    const evalDiff = scoreBefore - scoreAfter;
    
    // Clasificar movimiento
    let classification: MoveClassification;
    let accuracy: number;
    
    if (playedMove === bestMove) {
      classification = MoveClassification.BEST;
      accuracy = 100;
    } else if (evalDiff < 0.1) {
      classification = MoveClassification.EXCELLENT;
      accuracy = 95 + Math.random() * 5;
    } else if (evalDiff < 0.3) {
      classification = MoveClassification.GOOD;
      accuracy = 85 + Math.random() * 10;
    } else if (evalDiff < 0.5) {
      classification = MoveClassification.INACCURACY;
      accuracy = 70 + Math.random() * 15;
    } else if (evalDiff < 1.5) {
      classification = MoveClassification.MISTAKE;
      accuracy = 40 + Math.random() * 30;
    } else {
      classification = MoveClassification.BLUNDER;
      accuracy = Math.max(0, 40 - evalDiff * 10);
    }
    
    // Detectar jugadas brillantes
    if (evalDiff < -0.5 && historyMove.move.capturedPieceId && scoreBefore < -1) {
      // Sacrificio que mejora la posición
      classification = MoveClassification.BRILLIANT;
      accuracy = 100;
    }

    return {
      moveNumber: historyMove.moveNumber,
      played: playedMove,
      best: bestMove,
      evaluation: scoreBefore,
      bestEvaluation: scoreBefore,
      accuracy,
      classification,
      principalVariation: []
    };
  }

  /**
   * Compila el análisis completo
   */
  private compileAnalysis(
    moveAnalyses: MoveAnalysis[],
    evaluations: { move: number; eval: number }[],
    history: GameHistory
  ): GameAnalysis {
    // Separar por color
    const whiteMoves = moveAnalyses.filter((_, i) => i % 2 === 0);
    const blackMoves = moveAnalyses.filter((_, i) => i % 2 === 1);

    // Calcular precisión promedio
    const whiteAccuracy = whiteMoves.reduce((sum, m) => sum + m.accuracy, 0) / Math.max(1, whiteMoves.length);
    const blackAccuracy = blackMoves.reduce((sum, m) => sum + m.accuracy, 0) / Math.max(1, blackMoves.length);

    // Clasificaciones por color
    const whiteClassifications = new Map<MoveClassification, number>();
    const blackClassifications = new Map<MoveClassification, number>();
    
    for (const move of whiteMoves) {
      const current = whiteClassifications.get(move.classification) || 0;
      whiteClassifications.set(move.classification, current + 1);
    }
    
    for (const move of blackMoves) {
      const current = blackClassifications.get(move.classification) || 0;
      blackClassifications.set(move.classification, current + 1);
    }

    // Encontrar momentos críticos
    const criticalMoments = this.findCriticalMoments(moveAnalyses, evaluations);

    // Analizar fases
    const totalMoves = history.moves.length;
    const openingEnd = Math.min(20, Math.floor(totalMoves * 0.3));
    const middlegameEnd = Math.max(openingEnd, Math.floor(totalMoves * 0.7));

    const openingPhase = this.analyzePhase(moveAnalyses, 0, openingEnd, 'opening');
    const middlegamePhase = this.analyzePhase(moveAnalyses, openingEnd, middlegameEnd, 'middlegame');
    const endgamePhase = this.analyzePhase(moveAnalyses, middlegameEnd, totalMoves, 'endgame');

    // Generar sugerencias
    const suggestions = this.generateSuggestions(moveAnalyses, criticalMoments);

    return {
      averageAccuracy: { white: whiteAccuracy, black: blackAccuracy },
      moveClassifications: { white: whiteClassifications, black: blackClassifications },
      criticalMoments,
      openingPhase,
      middlegamePhase,
      endgamePhase,
      evaluationGraph: evaluations,
      suggestions
    };
  }

  /**
   * Encuentra momentos críticos de la partida
   */
  private findCriticalMoments(
    moveAnalyses: MoveAnalysis[],
    evaluations: { move: number; eval: number }[]
  ): CriticalMoment[] {
    const moments: CriticalMoment[] = [];

    for (let i = 1; i < evaluations.length; i++) {
      const evalBefore = evaluations[i - 1].eval;
      const evalAfter = evaluations[i].eval;
      const diff = Math.abs(evalAfter - evalBefore);
      const analysis = moveAnalyses[i - 1];
      
      // Punto de inflexión (cambio de ventaja)
      if ((evalBefore > 0.5 && evalAfter < -0.5) || (evalBefore < -0.5 && evalAfter > 0.5)) {
        moments.push({
          moveNumber: analysis.moveNumber,
          color: i % 2 === 1 ? Color.WHITE : Color.BLACK,
          type: 'turning_point',
          evaluation_before: evalBefore,
          evaluation_after: evalAfter,
          description: `Punto de inflexión: la ventaja cambió de ${evalBefore > 0 ? 'blancas' : 'negras'} a ${evalAfter > 0 ? 'blancas' : 'negras'}`
        });
      }
      
      // Blunder grande
      if (diff > 2 && analysis.classification === MoveClassification.BLUNDER) {
        moments.push({
          moveNumber: analysis.moveNumber,
          color: i % 2 === 1 ? Color.WHITE : Color.BLACK,
          type: 'blunder_chain',
          evaluation_before: evalBefore,
          evaluation_after: evalAfter,
          description: `Error grave: ${analysis.played} (mejor era ${analysis.best})`
        });
      }
    }

    return moments;
  }

  /**
   * Analiza una fase de la partida
   */
  private analyzePhase(
    moveAnalyses: MoveAnalysis[],
    start: number,
    end: number,
    phaseName: string
  ): PhaseAnalysis {
    const phaseMoves = moveAnalyses.slice(start, end);
    const whiteMoves = phaseMoves.filter((_, i) => (start + i) % 2 === 0);
    const blackMoves = phaseMoves.filter((_, i) => (start + i) % 2 === 1);
    
    const whiteAcc = whiteMoves.length > 0 
      ? whiteMoves.reduce((sum, m) => sum + m.accuracy, 0) / whiteMoves.length 
      : 100;
    const blackAcc = blackMoves.length > 0 
      ? blackMoves.reduce((sum, m) => sum + m.accuracy, 0) / blackMoves.length 
      : 100;

    let summary = '';
    if (phaseName === 'opening') {
      summary = whiteAcc > blackAcc 
        ? 'Blancas salieron mejor de la apertura' 
        : 'Negras obtuvieron una apertura más sólida';
    } else if (phaseName === 'middlegame') {
      const avgAcc = (whiteAcc + blackAcc) / 2;
      summary = avgAcc > 80 
        ? 'Medio juego bien jugado por ambos bandos' 
        : 'Medio juego con oportunidades desaprovechadas';
    } else {
      summary = 'Final de partida';
    }

    return {
      startMove: Math.floor(start / 2) + 1,
      endMove: Math.floor(end / 2) + 1,
      accuracy: { white: whiteAcc, black: blackAcc },
      summary
    };
  }

  /**
   * Genera sugerencias de mejora
   */
  private generateSuggestions(
    moveAnalyses: MoveAnalysis[],
    criticalMoments: CriticalMoment[]
  ): string[] {
    const suggestions: string[] = [];

    // Contar tipos de errores
    const blunders = moveAnalyses.filter(m => m.classification === MoveClassification.BLUNDER);
    const mistakes = moveAnalyses.filter(m => m.classification === MoveClassification.MISTAKE);
    const inaccuracies = moveAnalyses.filter(m => m.classification === MoveClassification.INACCURACY);

    if (blunders.length > 2) {
      suggestions.push('Hay varios errores graves. Considera tomarte más tiempo antes de cada movimiento.');
    }

    if (mistakes.length > 5) {
      suggestions.push('Practica el cálculo de variantes para reducir los errores.');
    }

    if (criticalMoments.filter(m => m.type === 'turning_point').length > 2) {
      suggestions.push('La partida tuvo muchos cambios de ventaja. Trabaja en mantener la concentración.');
    }

    // Sugerencias basadas en fases
    const earlyMoves = moveAnalyses.slice(0, 10);
    const earlyBlunders = earlyMoves.filter(m => 
      m.classification === MoveClassification.BLUNDER || 
      m.classification === MoveClassification.MISTAKE
    );
    
    if (earlyBlunders.length > 2) {
      suggestions.push('Estudia más aperturas. Los errores tempranos pueden costar la partida.');
    }

    if (suggestions.length === 0) {
      suggestions.push('¡Buen juego! Sigue practicando para mantener este nivel.');
    }

    return suggestions;
  }

  /**
   * Genera reporte en texto
   */
  generateTextReport(history: GameHistory, analysis: GameAnalysis): string {
    let report = '';
    
    report += '═══════════════════════════════════════════\n';
    report += '           ANÁLISIS DE PARTIDA\n';
    report += '═══════════════════════════════════════════\n\n';
    
    report += `Blancas: ${history.white.name}${history.white.rating ? ` (${history.white.rating})` : ''}\n`;
    report += `Negras: ${history.black.name}${history.black.rating ? ` (${history.black.rating})` : ''}\n`;
    report += `Fecha: ${history.date.toLocaleDateString()}\n`;
    report += `Resultado: ${this.formatResult(history.result)}\n\n`;
    
    report += '── Precisión ──────────────────────────────\n';
    report += `  Blancas: ${analysis.averageAccuracy.white.toFixed(1)}%\n`;
    report += `  Negras:  ${analysis.averageAccuracy.black.toFixed(1)}%\n\n`;
    
    report += '── Clasificación de Jugadas ───────────────\n';
    report += this.formatClassifications(analysis.moveClassifications.white, 'Blancas');
    report += this.formatClassifications(analysis.moveClassifications.black, 'Negras');
    
    if (analysis.criticalMoments.length > 0) {
      report += '\n── Momentos Críticos ─────────────────────\n';
      for (const moment of analysis.criticalMoments) {
        report += `  Movimiento ${moment.moveNumber}: ${moment.description}\n`;
      }
    }
    
    report += '\n── Sugerencias ───────────────────────────\n';
    for (const suggestion of analysis.suggestions) {
      report += `  • ${suggestion}\n`;
    }
    
    report += '\n═══════════════════════════════════════════\n';
    
    return report;
  }

  private formatResult(result: GameResult | null): string {
    if (!result) return '*';
    if (result.winner === Color.WHITE) return '1-0';
    if (result.winner === Color.BLACK) return '0-1';
    return '½-½';
  }

  private formatClassifications(
    classifications: Map<MoveClassification, number>,
    label: string
  ): string {
    let text = `  ${label}:\n`;
    
    const order = [
      MoveClassification.BRILLIANT,
      MoveClassification.BEST,
      MoveClassification.EXCELLENT,
      MoveClassification.GOOD,
      MoveClassification.INACCURACY,
      MoveClassification.MISTAKE,
      MoveClassification.BLUNDER
    ];
    
    for (const cls of order) {
      const count = classifications.get(cls) || 0;
      if (count > 0) {
        text += `    ${cls}: ${count}\n`;
      }
    }
    
    return text;
  }
}
