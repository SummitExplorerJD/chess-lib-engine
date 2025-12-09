/**
 * Analizador Mejorado con Bases de Datos
 * 
 * Integra el analizador existente con:
 * - Lichess API (aperturas, cloud analysis, tablebase)
 * - Opening Books (Polyglot)
 * - PGN Databases
 */

import {
  LichessAPI,
  LichessConfig,
  OpeningExplorerResponse,
  CloudAnalysisResponse,
  TablebaseResponse,
  MoveRecommendation,
  PositionAnalysis
} from './lichess-api';

import {
  OpeningBook,
  BookMove,
  BookSelectionOptions,
  createBasicOpeningBook
} from './opening-book';

import {
  PGNDatabase,
  PGNGame,
  PGNSearchFilters,
  PlayerStats,
  OpeningStats
} from './pgn-database';

import { GameAnalyzer, PositionEvaluation } from './analyzer';
import { QuantumChessEngine } from './quantum-engine';
import { Color } from './types';

// ============================================
// INTERFACES
// ============================================

/** Configuración del analizador mejorado */
export interface EnhancedAnalyzerConfig {
  /** Configuración de Lichess */
  lichess?: LichessConfig;
  /** Ruta al archivo de opening book (.bin) */
  openingBookPath?: string;
  /** Rutas a archivos PGN */
  pgnDatabasePaths?: string[];
  /** Usar cache para evitar consultas repetidas */
  useCache?: boolean;
  /** Tiempo de expiración del cache en ms */
  cacheExpiry?: number;
}

/** Análisis completo de una posición */
export interface ComprehensiveAnalysis {
  /** FEN de la posición */
  fen: string;
  /** Turno actual */
  turn: Color;
  /** Evaluación del motor local */
  localEvaluation: PositionEvaluation;
  /** Análisis de Lichess (cloud) */
  cloudAnalysis?: CloudAnalysisResponse;
  /** Análisis de tablebase */
  tablebase?: TablebaseResponse;
  /** Movimientos del opening book */
  bookMoves?: BookMove[];
  /** Datos del opening explorer */
  openingExplorer?: {
    masters?: OpeningExplorerResponse;
    lichess?: OpeningExplorerResponse;
  };
  /** Partidas similares de la base de datos PGN */
  similarGames?: PGNGame[];
  /** Apertura identificada */
  opening?: {
    eco: string;
    name: string;
  };
  /** Recomendaciones de movimiento */
  recommendations: EnhancedMoveRecommendation[];
  /** Fuentes utilizadas */
  sources: AnalysisSource[];
  /** Tiempo de análisis */
  analysisTime: number;
}

/** Fuente de análisis */
export type AnalysisSource = 
  | 'local_engine'
  | 'cloud_analysis'
  | 'tablebase'
  | 'opening_book'
  | 'masters_db'
  | 'lichess_db'
  | 'pgn_database';

/** Recomendación de movimiento mejorada */
export interface EnhancedMoveRecommendation extends MoveRecommendation {
  /** Evaluación del motor local */
  localEval?: number;
  /** Concordancia entre fuentes */
  sourceAgreement: number;
  /** Fuentes que recomiendan este movimiento */
  supportingSources: AnalysisSource[];
}

/** Entrada del cache */
interface CacheEntry<T> {
  data: T;
  timestamp: number;
}

// ============================================
// CLASE PRINCIPAL
// ============================================

export class EnhancedAnalyzer {
  private lichess: LichessAPI;
  private openingBook: OpeningBook | null = null;
  private pgnDatabases: PGNDatabase[] = [];
  private gameAnalyzer: GameAnalyzer | null = null;
  private config: EnhancedAnalyzerConfig;
  
  // Cache
  private cache: Map<string, CacheEntry<unknown>> = new Map();
  private cacheExpiry: number;

  constructor(config: EnhancedAnalyzerConfig = {}) {
    this.config = config;
    this.lichess = new LichessAPI(config.lichess);
    this.cacheExpiry = config.cacheExpiry ?? 5 * 60 * 1000; // 5 minutos
  }

  // ============================================
  // INICIALIZACIÓN
  // ============================================

  /**
   * Inicializa el analizador cargando las bases de datos
   */
  async initialize(): Promise<void> {
    const promises: Promise<void>[] = [];

    // Cargar opening book
    if (this.config.openingBookPath) {
      const book = new OpeningBook();
      promises.push(
        book.load(this.config.openingBookPath)
          .then(() => { this.openingBook = book; })
          .catch(err => console.warn(`Failed to load opening book: ${err.message}`))
      );
    } else {
      // Usar libro básico por defecto
      this.openingBook = createBasicOpeningBook();
    }

    // Cargar bases de datos PGN
    if (this.config.pgnDatabasePaths) {
      for (const path of this.config.pgnDatabasePaths) {
        const db = new PGNDatabase();
        promises.push(
          db.load(path)
            .then(() => { this.pgnDatabases.push(db); })
            .catch(err => console.warn(`Failed to load PGN database ${path}: ${err.message}`))
        );
      }
    }

    await Promise.all(promises);
  }

  /**
   * Conecta con una partida en curso para análisis
   */
  connectEngine(engine: QuantumChessEngine): void {
    this.gameAnalyzer = new GameAnalyzer(engine.getBoard());
  }

  // ============================================
  // ANÁLISIS PRINCIPAL
  // ============================================

  /**
   * Realiza un análisis completo de una posición
   */
  async analyzePosition(
    fen: string,
    options: {
      useCloud?: boolean;
      useTablebase?: boolean;
      useOpeningBook?: boolean;
      useMastersDB?: boolean;
      useLichessDB?: boolean;
      usePGNDatabase?: boolean;
      useLocalEngine?: boolean;
      moveSequence?: string[];
    } = {}
  ): Promise<ComprehensiveAnalysis> {
    const startTime = Date.now();
    const {
      useCloud = true,
      useTablebase = true,
      useOpeningBook = true,
      useMastersDB = true,
      useLichessDB = true,
      usePGNDatabase = true,
      useLocalEngine = true,
      moveSequence
    } = options;

    // Determinar turno desde FEN
    const turn = fen.split(' ')[1] === 'w' ? Color.WHITE : Color.BLACK;

    const result: ComprehensiveAnalysis = {
      fen,
      turn,
      localEvaluation: {
        score: 0,
        evaluation: 'equal',
        favoredSide: 'equal',
        breakdown: {
          material: 0,
          position: 0,
          mobility: 0,
          kingSafety: 0,
          pawnStructure: 0,
          quantumAdvantage: 0
        }
      },
      recommendations: [],
      sources: [],
      analysisTime: 0
    };

    const promises: Promise<void>[] = [];
    const moveRecommendations: Map<string, EnhancedMoveRecommendation> = new Map();

    // 1. Evaluación local
    if (useLocalEngine && this.gameAnalyzer) {
      result.localEvaluation = this.gameAnalyzer.evaluatePosition();
      result.sources.push('local_engine');
    }

    // 2. Opening Book
    if (useOpeningBook && this.openingBook) {
      const cached = this.getFromCache<BookMove[]>(`book:${fen}`);
      if (cached) {
        result.bookMoves = cached;
        result.sources.push('opening_book');
      } else {
        const bookMoves = this.openingBook.findByFen(fen);
        if (bookMoves.length > 0) {
          result.bookMoves = bookMoves;
          result.sources.push('opening_book');
          this.setCache(`book:${fen}`, bookMoves);

          // Agregar a recomendaciones
          for (const move of bookMoves) {
            this.addRecommendation(moveRecommendations, move.move, {
              move: move.move,
              san: move.san ?? move.move,
              score: move.probability,
              reason: `Book move (${move.probability.toFixed(1)}% probability)`,
              source: 'opening',
              confidence: move.probability > 30 ? 'high' : move.probability > 10 ? 'medium' : 'low',
              details: { popularity: move.probability },
              supportingSources: ['opening_book'],
              sourceAgreement: 1
            });
          }
        }
      }
    }

    // 3. Cloud Analysis (Lichess)
    if (useCloud) {
      promises.push(
        this.getCloudAnalysis(fen).then(cloud => {
          if (cloud) {
            result.cloudAnalysis = cloud;
            result.sources.push('cloud_analysis');

            // Agregar a recomendaciones
            for (const pv of cloud.pvs.slice(0, 3)) {
              const move = pv.moves.split(' ')[0];
              if (move) {
                const score = pv.mate !== undefined
                  ? (pv.mate > 0 ? 95 : 5)
                  : Math.min(90, Math.max(10, 50 + (pv.cp ?? 0) / 50));

                this.addRecommendation(moveRecommendations, move, {
                  move,
                  san: move,
                  score,
                  reason: pv.mate !== undefined
                    ? `Mate in ${Math.abs(pv.mate)}`
                    : `Engine eval: ${((pv.cp ?? 0) / 100).toFixed(2)}`,
                  source: 'analysis',
                  confidence: cloud.depth > 30 ? 'high' : cloud.depth > 20 ? 'medium' : 'low',
                  details: { evaluation: pv.cp ? pv.cp / 100 : undefined, mate: pv.mate, depth: cloud.depth },
                  supportingSources: ['cloud_analysis'],
                  sourceAgreement: 1
                });
              }
            }
          }
        }).catch(() => {})
      );
    }

    // 4. Tablebase
    if (useTablebase) {
      promises.push(
        this.getTablebase(fen).then(tb => {
          if (tb) {
            result.tablebase = tb;
            result.sources.push('tablebase');

            if (tb.bestmove) {
              const bestMove = tb.moves[0];
              this.addRecommendation(moveRecommendations, tb.bestmove, {
                move: tb.bestmove,
                san: bestMove?.san ?? tb.bestmove,
                score: 100,
                reason: `Tablebase: ${tb.category}${tb.dtm ? ` (mate in ${Math.abs(tb.dtm)})` : ''}`,
                source: 'tablebase',
                confidence: 'high',
                details: { mate: tb.dtm },
                supportingSources: ['tablebase'],
                sourceAgreement: 1
              });
            }
          }
        }).catch(() => {})
      );
    }

    // 5. Masters Database
    if (useMastersDB) {
      promises.push(
        this.getMastersOpening(fen).then(masters => {
          if (masters && masters.moves.length > 0) {
            if (!result.openingExplorer) result.openingExplorer = {};
            result.openingExplorer.masters = masters;
            result.sources.push('masters_db');

            if (masters.opening) {
              result.opening = masters.opening;
            }

            for (const move of masters.moves.slice(0, 5)) {
              const total = move.white + move.draws + move.black;
              const winRate = total > 0 ? (move.white + move.draws * 0.5) / total * 100 : 50;
              
              this.addRecommendation(moveRecommendations, move.uci, {
                move: move.uci,
                san: move.san,
                score: winRate * 0.9,
                reason: `Masters: ${move.san} (${total} games, ${winRate.toFixed(1)}% score)`,
                source: 'opening',
                confidence: total > 100 ? 'high' : total > 10 ? 'medium' : 'low',
                details: { winRate, popularity: total },
                supportingSources: ['masters_db'],
                sourceAgreement: 1
              });
            }
          }
        }).catch(() => {})
      );
    }

    // 6. Lichess Database
    if (useLichessDB) {
      promises.push(
        this.getLichessOpening(fen).then(lichessDB => {
          if (lichessDB && lichessDB.moves.length > 0) {
            if (!result.openingExplorer) result.openingExplorer = {};
            result.openingExplorer.lichess = lichessDB;
            result.sources.push('lichess_db');

            if (lichessDB.opening && !result.opening) {
              result.opening = lichessDB.opening;
            }

            for (const move of lichessDB.moves.slice(0, 5)) {
              const total = move.white + move.draws + move.black;
              const winRate = total > 0 ? (move.white + move.draws * 0.5) / total * 100 : 50;
              
              this.addRecommendation(moveRecommendations, move.uci, {
                move: move.uci,
                san: move.san,
                score: winRate * 0.85,
                reason: `Lichess: ${move.san} (${total} games, ${winRate.toFixed(1)}% score)`,
                source: 'opening',
                confidence: total > 10000 ? 'high' : total > 1000 ? 'medium' : 'low',
                details: { winRate, popularity: total },
                supportingSources: ['lichess_db'],
                sourceAgreement: 1
              });
            }
          }
        }).catch(() => {})
      );
    }

    // 7. PGN Database
    if (usePGNDatabase && this.pgnDatabases.length > 0 && moveSequence) {
      const similarGames = this.searchPGNDatabases({
        moveSequence,
        limit: 10
      });
      
      if (similarGames.length > 0) {
        result.similarGames = similarGames;
        result.sources.push('pgn_database');

        // Analizar siguiente movimiento más común
        const nextMoveIndex = moveSequence.length;
        const nextMoveCounts = new Map<string, number>();
        
        for (const game of similarGames) {
          if (game.moves[nextMoveIndex]) {
            const move = game.moves[nextMoveIndex];
            nextMoveCounts.set(move, (nextMoveCounts.get(move) ?? 0) + 1);
          }
        }

        for (const [move, count] of nextMoveCounts) {
          const percentage = (count / similarGames.length) * 100;
          this.addRecommendation(moveRecommendations, move, {
            move,
            san: move,
            score: percentage * 0.7,
            reason: `PGN DB: ${move} (${count}/${similarGames.length} games)`,
            source: 'opening',
            confidence: count > 5 ? 'high' : count > 2 ? 'medium' : 'low',
            details: { popularity: percentage },
            supportingSources: ['pgn_database'],
            sourceAgreement: 1
          });
        }
      }
    }

    await Promise.all(promises);

    // Compilar recomendaciones finales
    result.recommendations = this.compileRecommendations(moveRecommendations);
    result.analysisTime = Date.now() - startTime;

    return result;
  }

  // ============================================
  // MÉTODOS DE ACCESO A DATOS
  // ============================================

  /**
   * Obtiene análisis cloud con cache
   */
  private async getCloudAnalysis(fen: string): Promise<CloudAnalysisResponse | null> {
    const cacheKey = `cloud:${fen}`;
    const cached = this.getFromCache<CloudAnalysisResponse>(cacheKey);
    if (cached) return cached;

    const result = await this.lichess.getCloudAnalysis(fen, 3);
    if (result) {
      this.setCache(cacheKey, result);
    }
    return result;
  }

  /**
   * Obtiene tablebase con cache
   */
  private async getTablebase(fen: string): Promise<TablebaseResponse | null> {
    const cacheKey = `tb:${fen}`;
    const cached = this.getFromCache<TablebaseResponse>(cacheKey);
    if (cached) return cached;

    const result = await this.lichess.getTablebase(fen);
    if (result) {
      this.setCache(cacheKey, result);
    }
    return result;
  }

  /**
   * Obtiene opening explorer de masters con cache
   */
  private async getMastersOpening(fen: string): Promise<OpeningExplorerResponse | null> {
    const cacheKey = `masters:${fen}`;
    const cached = this.getFromCache<OpeningExplorerResponse>(cacheKey);
    if (cached) return cached;

    try {
      const result = await this.lichess.getMasterGames(fen);
      this.setCache(cacheKey, result);
      return result;
    } catch {
      return null;
    }
  }

  /**
   * Obtiene opening explorer de Lichess con cache
   */
  private async getLichessOpening(fen: string): Promise<OpeningExplorerResponse | null> {
    const cacheKey = `lichess:${fen}`;
    const cached = this.getFromCache<OpeningExplorerResponse>(cacheKey);
    if (cached) return cached;

    try {
      const result = await this.lichess.getLichessGames(fen);
      this.setCache(cacheKey, result);
      return result;
    } catch {
      return null;
    }
  }

  /**
   * Busca en todas las bases de datos PGN
   */
  private searchPGNDatabases(filters: PGNSearchFilters): PGNGame[] {
    const results: PGNGame[] = [];
    
    for (const db of this.pgnDatabases) {
      results.push(...db.search(filters));
    }

    return results.slice(0, filters.limit);
  }

  // ============================================
  // UTILIDADES DE RECOMENDACIONES
  // ============================================

  /**
   * Agrega o actualiza una recomendación
   */
  private addRecommendation(
    map: Map<string, EnhancedMoveRecommendation>,
    move: string,
    recommendation: EnhancedMoveRecommendation
  ): void {
    const existing = map.get(move);
    
    if (existing) {
      // Combinar recomendaciones
      existing.score = (existing.score + recommendation.score) / 2;
      existing.sourceAgreement++;
      existing.supportingSources = [
        ...new Set([...existing.supportingSources, ...recommendation.supportingSources])
      ];
      
      // Actualizar confianza si hay más fuentes
      if (existing.sourceAgreement >= 3) {
        existing.confidence = 'high';
      } else if (existing.sourceAgreement >= 2) {
        existing.confidence = 'medium';
      }
    } else {
      map.set(move, recommendation);
    }
  }

  /**
   * Compila y ordena las recomendaciones finales
   */
  private compileRecommendations(
    map: Map<string, EnhancedMoveRecommendation>
  ): EnhancedMoveRecommendation[] {
    return [...map.values()]
      .sort((a, b) => {
        // Priorizar por acuerdo de fuentes, luego por puntuación
        const agreementDiff = b.sourceAgreement - a.sourceAgreement;
        if (agreementDiff !== 0) return agreementDiff;
        return b.score - a.score;
      })
      .slice(0, 10);
  }

  // ============================================
  // CACHE
  // ============================================

  private getFromCache<T>(key: string): T | null {
    if (!this.config.useCache) return null;
    
    const entry = this.cache.get(key) as CacheEntry<T> | undefined;
    if (!entry) return null;
    
    if (Date.now() - entry.timestamp > this.cacheExpiry) {
      this.cache.delete(key);
      return null;
    }
    
    return entry.data;
  }

  private setCache<T>(key: string, data: T): void {
    if (!this.config.useCache) return;
    this.cache.set(key, { data, timestamp: Date.now() });
  }

  /**
   * Limpia el cache
   */
  clearCache(): void {
    this.cache.clear();
  }

  // ============================================
  // MÉTODOS DE ACCESO DIRECTO
  // ============================================

  /**
   * Obtiene el mejor movimiento recomendado
   */
  async getBestMove(
    fen: string,
    moveSequence?: string[]
  ): Promise<EnhancedMoveRecommendation | null> {
    const analysis = await this.analyzePosition(fen, { moveSequence });
    return analysis.recommendations[0] ?? null;
  }

  /**
   * Identifica la apertura de una secuencia de movimientos
   */
  async identifyOpening(
    moves: string[]
  ): Promise<{ eco: string; name: string } | null> {
    return this.lichess.identifyOpening(moves);
  }

  /**
   * Obtiene estadísticas de un jugador de todas las fuentes
   */
  async getPlayerStatistics(playerName: string): Promise<{
    fromPGN?: PlayerStats[];
    lichessGames?: number;
  }> {
    const result: {
      fromPGN?: PlayerStats[];
      lichessGames?: number;
    } = {};

    // Estadísticas de bases PGN
    if (this.pgnDatabases.length > 0) {
      result.fromPGN = this.pgnDatabases.map(db => 
        db.getPlayerStats(playerName)
      );
    }

    // Contar partidas en Lichess
    try {
      const games = await this.lichess.getPlayerGamesList(playerName, { max: 1 });
      result.lichessGames = games.length > 0 ? undefined : 0; // Solo indica si existe
    } catch {
      // Usuario no encontrado
    }

    return result;
  }

  /**
   * Obtiene estadísticas de una apertura de todas las fuentes
   */
  async getOpeningStatistics(eco: string): Promise<{
    fromPGN?: OpeningStats[];
    masters?: OpeningExplorerResponse;
    lichess?: OpeningExplorerResponse;
  }> {
    const startFen = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
    
    const result: {
      fromPGN?: OpeningStats[];
      masters?: OpeningExplorerResponse;
      lichess?: OpeningExplorerResponse;
    } = {};

    // Estadísticas de bases PGN
    if (this.pgnDatabases.length > 0) {
      result.fromPGN = this.pgnDatabases.map(db =>
        db.getOpeningStats(eco)
      );
    }

    // Obtener datos online (requiere FEN de la posición de la apertura)
    // Por ahora solo disponible para posición inicial
    try {
      result.masters = await this.lichess.getMasterGames(startFen);
      result.lichess = await this.lichess.getLichessGames(startFen);
    } catch {
      // Ignorar errores
    }

    return result;
  }

  /**
   * Selecciona un movimiento del opening book
   */
  selectBookMove(fen: string, options?: BookSelectionOptions): BookMove | null {
    if (!this.openingBook) return null;
    return this.openingBook.selectMove(fen, options);
  }

  /**
   * Verifica si una posición está en el opening book
   */
  isInBook(fen: string): boolean {
    if (!this.openingBook) return false;
    return this.openingBook.hasPosition(fen);
  }

  // ============================================
  // GETTERS
  // ============================================

  get lichessAPI(): LichessAPI {
    return this.lichess;
  }

  get book(): OpeningBook | null {
    return this.openingBook;
  }

  get databases(): PGNDatabase[] {
    return this.pgnDatabases;
  }
}

// ============================================
// FACTORY
// ============================================

/**
 * Crea un analizador mejorado con configuración por defecto
 */
export function createEnhancedAnalyzer(
  config?: EnhancedAnalyzerConfig
): EnhancedAnalyzer {
  return new EnhancedAnalyzer({
    useCache: true,
    cacheExpiry: 5 * 60 * 1000,
    ...config
  });
}

/**
 * Crea un analizador solo con Lichess API
 */
export function createLichessAnalyzer(
  token?: string
): EnhancedAnalyzer {
  return new EnhancedAnalyzer({
    lichess: { token },
    useCache: true
  });
}

/**
 * Crea un analizador offline con bases de datos locales
 */
export async function createOfflineAnalyzer(
  openingBookPath?: string,
  pgnPaths?: string[]
): Promise<EnhancedAnalyzer> {
  const analyzer = new EnhancedAnalyzer({
    openingBookPath,
    pgnDatabasePaths: pgnPaths
  });
  
  await analyzer.initialize();
  return analyzer;
}
