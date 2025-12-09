/**
 * Monte Carlo Tree Search (MCTS)
 * 
 * Algoritmo de búsqueda especialmente útil para variantes cuánticas
 * donde hay incertidumbre en las posiciones
 */

import {
  Color,
  Position,
  positionToNotation
} from './types';
import { QuantumChessEngine } from './quantum-engine';
import { GeneratedMove } from './move-generator';

// ============================================
// INTERFACES
// ============================================

export interface MCTSConfig {
  explorationConstant: number;  // C en UCB1 (típicamente sqrt(2))
  maxIterations: number;
  maxTime: number;  // ms
  simulationDepth: number;
  useQuantumSampling: boolean;
}

export interface MCTSNode {
  move: GeneratedMove | null;
  parent: MCTSNode | null;
  children: MCTSNode[];
  visits: number;
  wins: number;
  draws: number;
  uctValue: number;
  isExpanded: boolean;
  isTerminal: boolean;
}

export interface MCTSResult {
  bestMove: GeneratedMove | null;
  rootVisits: number;
  totalSimulations: number;
  winRate: number;
  confidence: number;
  principalVariation: GeneratedMove[];
  explorationTree: MCTSNodeStats[];
}

export interface MCTSNodeStats {
  move: string;
  visits: number;
  winRate: number;
  uctValue: number;
}

// ============================================
// CLASE: MonteCarloTreeSearch
// ============================================

export class MonteCarloTreeSearch {
  private config: MCTSConfig;
  private root: MCTSNode | null = null;
  private totalSimulations: number = 0;

  constructor(config?: Partial<MCTSConfig>) {
    this.config = {
      explorationConstant: Math.sqrt(2),
      maxIterations: 10000,
      maxTime: 5000,
      simulationDepth: 50,
      useQuantumSampling: true,
      ...config
    };
  }

  /**
   * Encuentra el mejor movimiento usando MCTS
   */
  findBestMove(engine: QuantumChessEngine): MCTSResult {
    const startTime = Date.now();
    this.totalSimulations = 0;
    
    // Crear nodo raíz
    this.root = this.createNode(null, null);
    
    // Expandir nodo raíz
    this.expandNode(this.root, engine);
    
    if (this.root.children.length === 0) {
      return {
        bestMove: null,
        rootVisits: 0,
        totalSimulations: 0,
        winRate: 0,
        confidence: 0,
        principalVariation: [],
        explorationTree: []
      };
    }
    
    // Loop principal MCTS
    let iterations = 0;
    while (iterations < this.config.maxIterations && 
           Date.now() - startTime < this.config.maxTime) {
      
      // Clonar engine para simulación
      const simEngine = this.cloneEngine(engine);
      
      // Selection
      const selectedNode = this.select(this.root, simEngine);
      
      // Expansion
      if (!selectedNode.isTerminal && !selectedNode.isExpanded) {
        this.expandNode(selectedNode, simEngine);
      }
      
      // Simulation
      const result = this.simulate(selectedNode, simEngine);
      
      // Backpropagation
      this.backpropagate(selectedNode, result);
      
      iterations++;
      this.totalSimulations++;
    }
    
    // Seleccionar mejor movimiento (más visitado)
    const bestChild = this.selectMostVisited(this.root);
    
    // Construir variante principal
    const pv = this.getPrincipalVariation(this.root);
    
    // Estadísticas
    const winRate = bestChild ? bestChild.wins / Math.max(1, bestChild.visits) : 0;
    const confidence = Math.min(1, this.root.visits / 1000);
    
    return {
      bestMove: bestChild?.move || null,
      rootVisits: this.root.visits,
      totalSimulations: this.totalSimulations,
      winRate,
      confidence,
      principalVariation: pv,
      explorationTree: this.getExplorationStats(this.root)
    };
  }

  /**
   * Crea un nodo
   */
  private createNode(move: GeneratedMove | null, parent: MCTSNode | null): MCTSNode {
    return {
      move,
      parent,
      children: [],
      visits: 0,
      wins: 0,
      draws: 0,
      uctValue: Infinity,
      isExpanded: false,
      isTerminal: false
    };
  }

  /**
   * Fase de selección - usa UCB1
   */
  private select(node: MCTSNode, engine: QuantumChessEngine): MCTSNode {
    let current = node;
    
    while (current.isExpanded && current.children.length > 0 && !current.isTerminal) {
      // Actualizar valores UCT
      this.updateUCTValues(current);
      
      // Seleccionar hijo con mayor UCT
      let bestChild: MCTSNode | null = null;
      let bestUCT = -Infinity;
      
      for (const child of current.children) {
        if (child.uctValue > bestUCT) {
          bestUCT = child.uctValue;
          bestChild = child;
        }
      }
      
      if (!bestChild) break;
      
      // Aplicar movimiento en el engine
      if (bestChild.move) {
        engine.makeMove(bestChild.move);
      }
      
      current = bestChild;
    }
    
    return current;
  }

  /**
   * Calcula valores UCB1 para los hijos
   */
  private updateUCTValues(node: MCTSNode): void {
    const logParentVisits = Math.log(Math.max(1, node.visits));
    
    for (const child of node.children) {
      if (child.visits === 0) {
        child.uctValue = Infinity;
      } else {
        const exploitation = (child.wins + 0.5 * child.draws) / child.visits;
        const exploration = this.config.explorationConstant * 
          Math.sqrt(logParentVisits / child.visits);
        child.uctValue = exploitation + exploration;
      }
    }
  }

  /**
   * Expande un nodo generando todos los hijos
   */
  private expandNode(node: MCTSNode, engine: QuantumChessEngine): void {
    const moves = engine.getLegalMoves(this.config.useQuantumSampling);
    
    if (moves.length === 0) {
      node.isTerminal = true;
      node.isExpanded = true;
      return;
    }
    
    for (const move of moves) {
      const child = this.createNode(move, node);
      node.children.push(child);
    }
    
    node.isExpanded = true;
  }

  /**
   * Simula una partida hasta el final o profundidad máxima
   */
  private simulate(node: MCTSNode, engine: QuantumChessEngine): 'win' | 'loss' | 'draw' {
    const colorToMove = engine.getGameState().currentTurn;
    let depth = 0;
    
    // Si es terminal, evaluar directamente
    if (node.isTerminal) {
      return this.evaluateTerminal(engine, colorToMove);
    }
    
    // Seleccionar un hijo aleatorio para empezar
    if (node.children.length > 0) {
      const randomChild = node.children[Math.floor(Math.random() * node.children.length)];
      if (randomChild.move) {
        engine.makeMove(randomChild.move);
      }
    }
    
    // Simulación con movimientos aleatorios
    while (depth < this.config.simulationDepth) {
      const status = engine.getGameState().status;
      
      if (status === 'checkmate') {
        // El jugador actual perdió
        const loser = engine.getGameState().currentTurn;
        return loser === colorToMove ? 'loss' : 'win';
      }
      
      if (status === 'stalemate' || status === 'draw') {
        return 'draw';
      }
      
      const moves = engine.getLegalMoves(false);
      if (moves.length === 0) {
        return 'draw';
      }
      
      // Seleccionar movimiento semi-aleatorio
      const move = this.selectPlayoutMove(moves, engine);
      engine.makeMove(move);
      depth++;
    }
    
    // Evaluación heurística si no terminó
    return this.evaluateHeuristic(engine, colorToMove);
  }

  /**
   * Selecciona un movimiento para el playout
   * Usa heurísticas simples para mejorar calidad
   */
  private selectPlayoutMove(moves: GeneratedMove[], engine: QuantumChessEngine): GeneratedMove {
    // 30% de probabilidad de elegir captura si existe
    const captures = moves.filter(m => m.capturedPieceId !== undefined);
    if (captures.length > 0 && Math.random() < 0.3) {
      return captures[Math.floor(Math.random() * captures.length)];
    }
    
    // Selección aleatoria por defecto
    return moves[Math.floor(Math.random() * moves.length)];
  }

  /**
   * Evalúa posición terminal
   */
  private evaluateTerminal(engine: QuantumChessEngine, colorToMove: Color): 'win' | 'loss' | 'draw' {
    const status = engine.getGameState().status;
    
    if (status === 'checkmate') {
      const loser = engine.getGameState().currentTurn;
      return loser === colorToMove ? 'loss' : 'win';
    }
    
    return 'draw';
  }

  /**
   * Evaluación heurística rápida
   */
  private evaluateHeuristic(engine: QuantumChessEngine, colorToMove: Color): 'win' | 'loss' | 'draw' {
    const board = engine.getBoard();
    let whiteScore = 0;
    let blackScore = 0;
    
    const pieceValues: Record<string, number> = {
      'p': 1, 'n': 3, 'b': 3, 'r': 5, 'q': 9, 'k': 0
    };
    
    for (const piece of board.getAllActivePieces()) {
      const value = pieceValues[piece.type.toLowerCase()] || 0;
      // Calcular peso total de probabilidad de la pieza
      const totalProb = piece.positions.reduce((sum, pos) => 
        sum + piece.getProbability(pos), 0);
      
      if (piece.color === Color.WHITE) {
        whiteScore += value * totalProb;
      } else {
        blackScore += value * totalProb;
      }
    }
    
    const scoreDiff = colorToMove === Color.WHITE 
      ? whiteScore - blackScore 
      : blackScore - whiteScore;
    
    if (scoreDiff > 3) return 'win';
    if (scoreDiff < -3) return 'loss';
    return 'draw';
  }

  /**
   * Propaga el resultado hacia arriba
   */
  private backpropagate(node: MCTSNode, result: 'win' | 'loss' | 'draw'): void {
    let current: MCTSNode | null = node;
    let colorFlip = false;  // Alternar perspectiva
    
    while (current !== null) {
      current.visits++;
      
      if (result === 'draw') {
        current.draws++;
      } else if ((result === 'win' && !colorFlip) || (result === 'loss' && colorFlip)) {
        current.wins++;
      }
      
      current = current.parent;
      colorFlip = !colorFlip;
    }
  }

  /**
   * Selecciona el hijo más visitado
   */
  private selectMostVisited(node: MCTSNode): MCTSNode | null {
    let best: MCTSNode | null = null;
    let maxVisits = -1;
    
    for (const child of node.children) {
      if (child.visits > maxVisits) {
        maxVisits = child.visits;
        best = child;
      }
    }
    
    return best;
  }

  /**
   * Obtiene la variante principal
   */
  private getPrincipalVariation(node: MCTSNode): GeneratedMove[] {
    const pv: GeneratedMove[] = [];
    let current: MCTSNode | null = node;
    
    while (current && current.children.length > 0) {
      const best = this.selectMostVisited(current);
      if (!best || !best.move) break;
      pv.push(best.move);
      current = best;
    }
    
    return pv;
  }

  /**
   * Obtiene estadísticas de exploración
   */
  private getExplorationStats(node: MCTSNode): MCTSNodeStats[] {
    return node.children
      .map(child => ({
        move: child.move?.notation || 'null',
        visits: child.visits,
        winRate: child.visits > 0 ? child.wins / child.visits : 0,
        uctValue: child.uctValue
      }))
      .sort((a, b) => b.visits - a.visits)
      .slice(0, 10);  // Top 10
  }

  /**
   * Clona el engine para simulación
   */
  private cloneEngine(engine: QuantumChessEngine): QuantumChessEngine {
    const newEngine = new QuantumChessEngine();
    const fen = engine.exportToFEN();
    newEngine.importFromFEN(fen);
    return newEngine;
  }

  /**
   * Configura parámetros
   */
  setConfig(config: Partial<MCTSConfig>): void {
    this.config = { ...this.config, ...config };
  }

  /**
   * Obtiene configuración actual
   */
  getConfig(): MCTSConfig {
    return { ...this.config };
  }
}

// ============================================
// MCTS PARALELO (para Web Workers)
// ============================================

export interface ParallelMCTSConfig extends MCTSConfig {
  numWorkers: number;
  syncInterval: number;  // Cada cuántas iteraciones sincronizar
}

export class ParallelMCTS {
  private config: ParallelMCTSConfig;
  private workers: Worker[] = [];
  private results: Map<string, MCTSNodeStats> = new Map();

  constructor(config?: Partial<ParallelMCTSConfig>) {
    this.config = {
      explorationConstant: Math.sqrt(2),
      maxIterations: 10000,
      maxTime: 5000,
      simulationDepth: 50,
      useQuantumSampling: true,
      numWorkers: 4,
      syncInterval: 100,
      ...config
    };
  }

  /**
   * Inicializa workers (requiere código del worker)
   */
  async initialize(workerScript: string): Promise<void> {
    // Crear workers
    for (let i = 0; i < this.config.numWorkers; i++) {
      const worker = new Worker(workerScript);
      this.workers.push(worker);
    }
  }

  /**
   * Búsqueda paralela
   */
  async findBestMoveParallel(
    engine: QuantumChessEngine
  ): Promise<MCTSResult> {
    // Nota: Implementación simplificada
    // En producción, distribuiría trabajo entre workers
    
    const mcts = new MonteCarloTreeSearch({
      ...this.config,
      maxIterations: Math.floor(this.config.maxIterations / this.config.numWorkers)
    });
    
    return mcts.findBestMove(engine);
  }

  /**
   * Limpia workers
   */
  terminate(): void {
    for (const worker of this.workers) {
      worker.terminate();
    }
    this.workers = [];
  }
}

// ============================================
// MCTS con RAVE (Rapid Action Value Estimation)
// ============================================

export class MCTSWithRAVE extends MonteCarloTreeSearch {
  private amafStats: Map<string, { wins: number; visits: number }> = new Map();
  private raveConstant: number = 300;

  constructor(config?: Partial<MCTSConfig>) {
    super(config);
  }

  /**
   * Calcula UCT con RAVE
   */
  protected calculateUCTWithRAVE(
    node: MCTSNode,
    parentVisits: number
  ): number {
    if (node.visits === 0) return Infinity;
    
    const moveKey = node.move?.notation || '';
    const amaf = this.amafStats.get(moveKey) || { wins: 0, visits: 0 };
    
    // UCT tradicional
    const exploitation = node.wins / node.visits;
    const exploration = this.getConfig().explorationConstant * 
      Math.sqrt(Math.log(parentVisits) / node.visits);
    const uct = exploitation + exploration;
    
    // AMAF/RAVE
    if (amaf.visits > 0) {
      const amafValue = amaf.wins / amaf.visits;
      const beta = Math.sqrt(this.raveConstant / (3 * parentVisits + this.raveConstant));
      return (1 - beta) * uct + beta * amafValue;
    }
    
    return uct;
  }

  /**
   * Actualiza estadísticas AMAF después de simulación
   */
  protected updateAMAFStats(moves: GeneratedMove[], winner: Color): void {
    for (const move of moves) {
      const key = move.notation;
      const stats = this.amafStats.get(key) || { wins: 0, visits: 0 };
      stats.visits++;
      // Asumir que los movimientos del ganador son "buenos"
      // Simplificación - en realidad deberíamos rastrear quién jugó cada movimiento
      this.amafStats.set(key, stats);
    }
  }

  /**
   * Limpia estadísticas AMAF
   */
  clearAMAFStats(): void {
    this.amafStats.clear();
  }
}
