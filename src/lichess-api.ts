/**
 * Conector para Lichess API
 * 
 * Proporciona acceso a:
 * - Opening Explorer (aperturas)
 * - Cloud Analysis (análisis de posiciones)
 * - Partidas de jugadores
 * - Tablas de finales (Tablebase)
 */

// ============================================
// INTERFACES - Opening Explorer
// ============================================

/** Respuesta del Opening Explorer de Lichess */
export interface OpeningExplorerResponse {
  /** Apertura identificada */
  opening?: {
    eco: string;
    name: string;
  };
  /** Total de partidas en esta posición */
  white: number;
  draws: number;
  black: number;
  /** Movimientos jugados desde esta posición */
  moves: OpeningMove[];
  /** Partidas destacadas */
  topGames?: TopGame[];
  /** Partidas recientes */
  recentGames?: RecentGame[];
}

/** Movimiento en el Opening Explorer */
export interface OpeningMove {
  /** Movimiento en notación UCI */
  uci: string;
  /** Movimiento en notación SAN */
  san: string;
  /** Victorias blancas */
  white: number;
  /** Tablas */
  draws: number;
  /** Victorias negras */
  black: number;
  /** Rating promedio de las partidas */
  averageRating: number;
  /** Número de partidas con este movimiento */
  game?: number;
}

/** Partida destacada */
export interface TopGame {
  id: string;
  winner: 'white' | 'black' | 'draw';
  white: PlayerInfo;
  black: PlayerInfo;
  year: number;
  month: string;
  uci: string;
}

/** Partida reciente */
export interface RecentGame {
  id: string;
  winner: 'white' | 'black' | 'draw';
  white: PlayerInfo;
  black: PlayerInfo;
  year: number;
  month: string;
}

/** Info de jugador */
export interface PlayerInfo {
  name: string;
  rating: number;
}

// ============================================
// INTERFACES - Cloud Analysis
// ============================================

/** Respuesta del Cloud Analysis */
export interface CloudAnalysisResponse {
  /** Posición FEN */
  fen: string;
  /** Número de nodos analizados */
  knodes: number;
  /** Profundidad del análisis */
  depth: number;
  /** Variantes principales */
  pvs: PrincipalVariation[];
}

/** Variante principal */
export interface PrincipalVariation {
  /** Movimientos en notación UCI */
  moves: string;
  /** Evaluación en centipawns */
  cp?: number;
  /** Mate en X movimientos (negativo = mate en contra) */
  mate?: number;
}

// ============================================
// INTERFACES - Tablebase
// ============================================

/** Respuesta del Tablebase */
export interface TablebaseResponse {
  /** Categoría de la posición */
  category: 'win' | 'loss' | 'draw' | 'blessed-loss' | 'cursed-win' | 'maybe-win' | 'maybe-loss' | 'unknown';
  /** Mate en X movimientos */
  dtm?: number;
  /** Distancia a zeroing (captura/peón) */
  dtz?: number;
  /** Mejor movimiento */
  bestmove?: string;
  /** Movimientos posibles ordenados */
  moves: TablebaseMove[];
}

/** Movimiento en Tablebase */
export interface TablebaseMove {
  uci: string;
  san: string;
  category: string;
  dtm?: number;
  dtz?: number;
  zeroing: boolean;
  checkmate: boolean;
  stalemate: boolean;
  insufficient_material: boolean;
}

// ============================================
// INTERFACES - Player Games
// ============================================

/** Filtros para buscar partidas */
export interface GameFilters {
  /** Fecha de inicio (timestamp ms) */
  since?: number;
  /** Fecha fin (timestamp ms) */
  until?: number;
  /** Máximo número de partidas */
  max?: number;
  /** Tipo de velocidad */
  perfType?: PerfType;
  /** Solo partidas analizadas */
  analysed?: boolean;
  /** Solo partidas rated */
  rated?: boolean;
  /** Color del jugador */
  color?: 'white' | 'black';
  /** Oponente específico */
  vs?: string;
  /** Incluir tags PGN */
  tags?: boolean;
  /** Incluir relojes */
  clocks?: boolean;
  /** Incluir evaluación (si está disponible) */
  evals?: boolean;
  /** Incluir apertura */
  opening?: boolean;
}

/** Tipos de velocidad */
export type PerfType = 
  | 'ultraBullet'
  | 'bullet'
  | 'blitz'
  | 'rapid'
  | 'classical'
  | 'correspondence'
  | 'chess960'
  | 'crazyhouse'
  | 'antichess'
  | 'atomic'
  | 'horde'
  | 'kingOfTheHill'
  | 'racingKings'
  | 'threeCheck';

/** Partida de Lichess */
export interface LichessGame {
  id: string;
  rated: boolean;
  variant: string;
  speed: string;
  perf: string;
  createdAt: number;
  lastMoveAt: number;
  status: string;
  players: {
    white: LichessPlayer;
    black: LichessPlayer;
  };
  winner?: 'white' | 'black';
  moves?: string;
  opening?: {
    eco: string;
    name: string;
    ply: number;
  };
  clock?: {
    initial: number;
    increment: number;
    totalTime: number;
  };
  analysis?: MoveAnalysisData[];
}

/** Jugador de Lichess */
export interface LichessPlayer {
  user?: {
    name: string;
    id: string;
  };
  rating?: number;
  ratingDiff?: number;
  aiLevel?: number;
}

/** Datos de análisis por movimiento */
export interface MoveAnalysisData {
  eval?: number;
  mate?: number;
  best?: string;
  variation?: string;
  judgment?: {
    name: string;
    comment: string;
  };
}

// ============================================
// CLASE PRINCIPAL - LichessAPI
// ============================================

/** Configuración del cliente Lichess */
export interface LichessConfig {
  /** Token de autenticación (opcional, aumenta rate limits) */
  token?: string;
  /** Base URL (por defecto lichess.org) */
  baseUrl?: string;
  /** Timeout en ms */
  timeout?: number;
}

/** Estadísticas de movimiento con porcentajes calculados */
export interface MoveStatistics extends OpeningMove {
  totalGames: number;
  winRate: number;
  drawRate: number;
  lossRate: number;
  popularity: number;
}

/** Recomendación de movimiento basada en análisis */
export interface MoveRecommendation {
  move: string;
  san: string;
  score: number;
  reason: string;
  source: 'opening' | 'analysis' | 'tablebase';
  confidence: 'high' | 'medium' | 'low';
  details: {
    winRate?: number;
    evaluation?: number;
    mate?: number;
    popularity?: number;
    depth?: number;
  };
}

export class LichessAPI {
  private baseUrl: string;
  private explorerUrl: string;
  private tablebaseUrl: string;
  private token?: string;
  private timeout: number;

  constructor(config: LichessConfig = {}) {
    this.baseUrl = config.baseUrl || 'https://lichess.org';
    this.explorerUrl = 'https://explorer.lichess.ovh';
    this.tablebaseUrl = 'https://tablebase.lichess.ovh';
    this.token = config.token;
    this.timeout = config.timeout || 10000;
  }

  // ============================================
  // MÉTODOS PRIVADOS - Utilidades HTTP
  // ============================================

  private async fetchJson<T>(url: string, options: RequestInit = {}): Promise<T> {
    const headers: Record<string, string> = {
      'Accept': 'application/json',
      ...options.headers as Record<string, string>
    };

    if (this.token) {
      headers['Authorization'] = `Bearer ${this.token}`;
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.timeout);

    try {
      const response = await fetch(url, {
        ...options,
        headers,
        signal: controller.signal
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        throw new LichessAPIError(
          `HTTP ${response.status}: ${response.statusText}`,
          response.status
        );
      }

      return await response.json() as T;
    } catch (error) {
      clearTimeout(timeoutId);
      if (error instanceof LichessAPIError) throw error;
      if ((error as Error).name === 'AbortError') {
        throw new LichessAPIError('Request timeout', 408);
      }
      throw new LichessAPIError(`Network error: ${(error as Error).message}`, 0);
    }
  }

  private async fetchNdjson<T>(url: string, options: RequestInit = {}): Promise<T[]> {
    const headers: Record<string, string> = {
      'Accept': 'application/x-ndjson',
      ...options.headers as Record<string, string>
    };

    if (this.token) {
      headers['Authorization'] = `Bearer ${this.token}`;
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.timeout);

    try {
      const response = await fetch(url, {
        ...options,
        headers,
        signal: controller.signal
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        throw new LichessAPIError(
          `HTTP ${response.status}: ${response.statusText}`,
          response.status
        );
      }

      const text = await response.text();
      const lines = text.trim().split('\n').filter(line => line.length > 0);
      return lines.map(line => JSON.parse(line) as T);
    } catch (error) {
      clearTimeout(timeoutId);
      if (error instanceof LichessAPIError) throw error;
      if ((error as Error).name === 'AbortError') {
        throw new LichessAPIError('Request timeout', 408);
      }
      throw new LichessAPIError(`Network error: ${(error as Error).message}`, 0);
    }
  }

  // ============================================
  // OPENING EXPLORER
  // ============================================

  /**
   * Consulta el Opening Explorer de Masters
   * Base de datos de partidas de maestros (2200+ FIDE)
   */
  async getMasterGames(
    fen: string,
    options: {
      play?: string[];
      since?: number;
      until?: number;
      moves?: number;
      topGames?: number;
    } = {}
  ): Promise<OpeningExplorerResponse> {
    const params = new URLSearchParams({
      fen,
      moves: String(options.moves ?? 12),
      topGames: String(options.topGames ?? 4)
    });

    if (options.play?.length) {
      params.set('play', options.play.join(','));
    }
    if (options.since) params.set('since', String(options.since));
    if (options.until) params.set('until', String(options.until));

    return this.fetchJson<OpeningExplorerResponse>(
      `${this.explorerUrl}/masters?${params}`
    );
  }

  /**
   * Consulta el Opening Explorer de Lichess
   * Base de datos de todas las partidas de Lichess
   */
  async getLichessGames(
    fen: string,
    options: {
      play?: string[];
      variant?: 'standard' | 'chess960' | 'crazyhouse' | 'antichess' | 'atomic' | 'horde' | 'kingOfTheHill' | 'racingKings' | 'threeCheck';
      speeds?: Array<'ultraBullet' | 'bullet' | 'blitz' | 'rapid' | 'classical' | 'correspondence'>;
      ratings?: number[];
      since?: string;
      until?: string;
      moves?: number;
      recentGames?: number;
    } = {}
  ): Promise<OpeningExplorerResponse> {
    const params = new URLSearchParams({
      fen,
      variant: options.variant ?? 'standard',
      moves: String(options.moves ?? 12),
      recentGames: String(options.recentGames ?? 4)
    });

    if (options.play?.length) {
      params.set('play', options.play.join(','));
    }
    if (options.speeds?.length) {
      params.set('speeds', options.speeds.join(','));
    }
    if (options.ratings?.length) {
      params.set('ratings', options.ratings.join(','));
    }
    if (options.since) params.set('since', options.since);
    if (options.until) params.set('until', options.until);

    return this.fetchJson<OpeningExplorerResponse>(
      `${this.explorerUrl}/lichess?${params}`
    );
  }

  /**
   * Consulta el Opening Explorer de un jugador específico
   */
  async getPlayerGames(
    fen: string,
    player: string,
    options: {
      play?: string[];
      color?: 'white' | 'black';
      speeds?: Array<'ultraBullet' | 'bullet' | 'blitz' | 'rapid' | 'classical' | 'correspondence'>;
      modes?: Array<'casual' | 'rated'>;
      since?: string;
      until?: string;
      moves?: number;
      recentGames?: number;
    } = {}
  ): Promise<OpeningExplorerResponse> {
    const params = new URLSearchParams({
      fen,
      player,
      moves: String(options.moves ?? 12),
      recentGames: String(options.recentGames ?? 4)
    });

    if (options.color) params.set('color', options.color);
    if (options.play?.length) {
      params.set('play', options.play.join(','));
    }
    if (options.speeds?.length) {
      params.set('speeds', options.speeds.join(','));
    }
    if (options.modes?.length) {
      params.set('modes', options.modes.join(','));
    }
    if (options.since) params.set('since', options.since);
    if (options.until) params.set('until', options.until);

    return this.fetchJson<OpeningExplorerResponse>(
      `${this.explorerUrl}/player?${params}`
    );
  }

  // ============================================
  // CLOUD ANALYSIS
  // ============================================

  /**
   * Obtiene análisis de la nube para una posición
   * Devuelve análisis de Stockfish si está disponible
   */
  async getCloudAnalysis(
    fen: string,
    multiPv: number = 1
  ): Promise<CloudAnalysisResponse | null> {
    try {
      return await this.fetchJson<CloudAnalysisResponse>(
        `${this.baseUrl}/api/cloud-eval?fen=${encodeURIComponent(fen)}&multiPv=${multiPv}`
      );
    } catch (error) {
      if (error instanceof LichessAPIError && error.status === 404) {
        return null; // Posición no analizada
      }
      throw error;
    }
  }

  // ============================================
  // TABLEBASE
  // ============================================

  /**
   * Consulta el Tablebase de Syzygy para finales
   * Solo funciona con posiciones de 7 piezas o menos
   */
  async getTablebase(fen: string): Promise<TablebaseResponse | null> {
    try {
      return await this.fetchJson<TablebaseResponse>(
        `${this.tablebaseUrl}/standard?fen=${encodeURIComponent(fen)}`
      );
    } catch (error) {
      if (error instanceof LichessAPIError && error.status === 404) {
        return null; // Posición no en tablebase
      }
      throw error;
    }
  }

  /**
   * Consulta el Tablebase Atomic
   */
  async getTablebaseAtomic(fen: string): Promise<TablebaseResponse | null> {
    try {
      return await this.fetchJson<TablebaseResponse>(
        `${this.tablebaseUrl}/atomic?fen=${encodeURIComponent(fen)}`
      );
    } catch (error) {
      if (error instanceof LichessAPIError && error.status === 404) {
        return null;
      }
      throw error;
    }
  }

  /**
   * Consulta el Tablebase Antichess
   */
  async getTablebaseAntichess(fen: string): Promise<TablebaseResponse | null> {
    try {
      return await this.fetchJson<TablebaseResponse>(
        `${this.tablebaseUrl}/antichess?fen=${encodeURIComponent(fen)}`
      );
    } catch (error) {
      if (error instanceof LichessAPIError && error.status === 404) {
        return null;
      }
      throw error;
    }
  }

  // ============================================
  // PLAYER GAMES
  // ============================================

  /**
   * Obtiene las partidas de un jugador
   */
  async getPlayerGamesList(
    username: string,
    filters: GameFilters = {}
  ): Promise<LichessGame[]> {
    const params = new URLSearchParams();
    
    if (filters.since) params.set('since', String(filters.since));
    if (filters.until) params.set('until', String(filters.until));
    if (filters.max) params.set('max', String(filters.max));
    if (filters.perfType) params.set('perfType', filters.perfType);
    if (filters.analysed !== undefined) params.set('analysed', String(filters.analysed));
    if (filters.rated !== undefined) params.set('rated', String(filters.rated));
    if (filters.color) params.set('color', filters.color);
    if (filters.vs) params.set('vs', filters.vs);
    if (filters.tags !== undefined) params.set('tags', String(filters.tags));
    if (filters.clocks !== undefined) params.set('clocks', String(filters.clocks));
    if (filters.evals !== undefined) params.set('evals', String(filters.evals));
    if (filters.opening !== undefined) params.set('opening', String(filters.opening));

    const queryString = params.toString();
    const url = `${this.baseUrl}/api/games/user/${username}${queryString ? '?' + queryString : ''}`;
    
    return this.fetchNdjson<LichessGame>(url);
  }

  /**
   * Obtiene una partida específica por ID
   */
  async getGame(
    gameId: string,
    options: {
      moves?: boolean;
      pgnInJson?: boolean;
      tags?: boolean;
      clocks?: boolean;
      evals?: boolean;
      opening?: boolean;
      literate?: boolean;
    } = {}
  ): Promise<LichessGame> {
    const params = new URLSearchParams();
    
    Object.entries(options).forEach(([key, value]) => {
      if (value !== undefined) {
        params.set(key, String(value));
      }
    });

    const queryString = params.toString();
    return this.fetchJson<LichessGame>(
      `${this.baseUrl}/game/export/${gameId}${queryString ? '?' + queryString : ''}`
    );
  }

  // ============================================
  // MÉTODOS DE ALTO NIVEL - Análisis Integrado
  // ============================================

  /**
   * Analiza una posición usando todas las fuentes disponibles
   */
  async analyzePosition(
    fen: string,
    options: {
      useCloud?: boolean;
      useTablebase?: boolean;
      useMasterDB?: boolean;
      useLichessDB?: boolean;
    } = {}
  ): Promise<PositionAnalysis> {
    const {
      useCloud = true,
      useTablebase = true,
      useMasterDB = true,
      useLichessDB = true
    } = options;

    const result: PositionAnalysis = {
      fen,
      sources: [],
      recommendations: []
    };

    // Ejecutar consultas en paralelo
    const promises: Promise<void>[] = [];

    if (useCloud) {
      promises.push(
        this.getCloudAnalysis(fen, 3).then(analysis => {
          if (analysis) {
            result.cloudAnalysis = analysis;
            result.sources.push('cloud');
          }
        }).catch(() => {/* Ignorar errores individuales */})
      );
    }

    if (useTablebase) {
      promises.push(
        this.getTablebase(fen).then(tablebase => {
          if (tablebase) {
            result.tablebase = tablebase;
            result.sources.push('tablebase');
          }
        }).catch(() => {})
      );
    }

    if (useMasterDB) {
      promises.push(
        this.getMasterGames(fen).then(opening => {
          if (opening && opening.moves.length > 0) {
            result.masterOpening = opening;
            result.sources.push('masters');
          }
        }).catch(() => {})
      );
    }

    if (useLichessDB) {
      promises.push(
        this.getLichessGames(fen).then(opening => {
          if (opening && opening.moves.length > 0) {
            result.lichessOpening = opening;
            result.sources.push('lichess');
          }
        }).catch(() => {})
      );
    }

    await Promise.all(promises);

    // Generar recomendaciones
    result.recommendations = this.generateRecommendations(result);

    return result;
  }

  /**
   * Genera recomendaciones de movimiento basadas en el análisis
   */
  private generateRecommendations(analysis: PositionAnalysis): MoveRecommendation[] {
    const recommendations: MoveRecommendation[] = [];

    // Prioridad 1: Tablebase (si está disponible)
    if (analysis.tablebase && analysis.tablebase.bestmove) {
      const tb = analysis.tablebase;
      const bestMove = tb.moves[0];
      const bestMoveStr: string = tb.bestmove as string;
      
      recommendations.push({
        move: bestMoveStr,
        san: bestMove?.san ?? bestMoveStr,
        score: 100,
        reason: `Movimiento perfecto del tablebase (${tb.category})`,
        source: 'tablebase',
        confidence: 'high',
        details: {
          mate: tb.dtm
        }
      });
    }

    // Prioridad 2: Cloud Analysis
    if (analysis.cloudAnalysis) {
      const cloud = analysis.cloudAnalysis;
      cloud.pvs.slice(0, 3).forEach((pv, index) => {
        const moves = pv.moves.split(' ');
        if (moves.length > 0) {
          const score = pv.mate !== undefined 
            ? (pv.mate > 0 ? 90 - index * 5 : -90 + index * 5)
            : Math.max(0, Math.min(85, 50 + (pv.cp ?? 0) / 100 * 10)) - index * 5;

          recommendations.push({
            move: moves[0],
            san: moves[0],
            score,
            reason: pv.mate !== undefined 
              ? `Mate en ${Math.abs(pv.mate)} movimientos`
              : `Evaluación: ${(pv.cp ?? 0) / 100 > 0 ? '+' : ''}${((pv.cp ?? 0) / 100).toFixed(2)}`,
            source: 'analysis',
            confidence: cloud.depth > 30 ? 'high' : cloud.depth > 20 ? 'medium' : 'low',
            details: {
              evaluation: pv.cp ? pv.cp / 100 : undefined,
              mate: pv.mate,
              depth: cloud.depth
            }
          });
        }
      });
    }

    // Prioridad 3: Opening Database
    const openingDB = analysis.masterOpening ?? analysis.lichessOpening;
    if (openingDB) {
      openingDB.moves.slice(0, 5).forEach((move, index) => {
        const total = move.white + move.draws + move.black;
        if (total > 0) {
          const winRate = (move.white + move.draws * 0.5) / total * 100;
          const popularity = total / (openingDB.white + openingDB.draws + openingDB.black) * 100;
          
          recommendations.push({
            move: move.uci,
            san: move.san,
            score: Math.max(0, Math.min(75, winRate * 0.7 + popularity * 0.3)) - index * 3,
            reason: `${move.san}: ${winRate.toFixed(1)}% efectividad en ${total} partidas`,
            source: 'opening',
            confidence: total > 1000 ? 'high' : total > 100 ? 'medium' : 'low',
            details: {
              winRate,
              popularity
            }
          });
        }
      });
    }

    // Ordenar por puntuación y eliminar duplicados
    const seen = new Set<string>();
    return recommendations
      .sort((a, b) => b.score - a.score)
      .filter(rec => {
        if (seen.has(rec.move)) return false;
        seen.add(rec.move);
        return true;
      });
  }

  /**
   * Obtiene estadísticas de movimientos desde una posición
   */
  async getMoveStatistics(
    fen: string,
    options: {
      useMasters?: boolean;
      minGames?: number;
    } = {}
  ): Promise<MoveStatistics[]> {
    const { useMasters = true, minGames = 10 } = options;
    
    const data = useMasters 
      ? await this.getMasterGames(fen)
      : await this.getLichessGames(fen);

    const totalGamesAll = data.white + data.draws + data.black;
    
    return data.moves
      .filter(move => (move.white + move.draws + move.black) >= minGames)
      .map(move => {
        const total = move.white + move.draws + move.black;
        return {
          ...move,
          totalGames: total,
          winRate: total > 0 ? (move.white / total) * 100 : 0,
          drawRate: total > 0 ? (move.draws / total) * 100 : 0,
          lossRate: total > 0 ? (move.black / total) * 100 : 0,
          popularity: totalGamesAll > 0 ? (total / totalGamesAll) * 100 : 0
        };
      })
      .sort((a, b) => b.totalGames - a.totalGames);
  }

  /**
   * Identifica la apertura de una secuencia de movimientos
   */
  async identifyOpening(moves: string[]): Promise<{ eco: string; name: string } | null> {
    // Empezar desde la posición inicial
    const startFen = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
    
    const data = await this.getMasterGames(startFen, { play: moves });
    return data.opening ?? null;
  }

  /**
   * Obtiene la mejor línea para estudiar una apertura
   */
  async getOpeningLine(
    openingMoves: string[],
    depth: number = 10
  ): Promise<string[]> {
    const line: string[] = [...openingMoves];
    const startFen = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
    
    for (let i = 0; i < depth; i++) {
      const data = await this.getMasterGames(startFen, { play: line });
      if (data.moves.length === 0) break;
      
      // Tomar el movimiento más popular
      const bestMove = data.moves[0];
      line.push(bestMove.uci);
    }
    
    return line;
  }
}

// ============================================
// INTERFACES DE RESULTADO
// ============================================

/** Análisis completo de una posición */
export interface PositionAnalysis {
  fen: string;
  sources: Array<'cloud' | 'tablebase' | 'masters' | 'lichess'>;
  cloudAnalysis?: CloudAnalysisResponse;
  tablebase?: TablebaseResponse;
  masterOpening?: OpeningExplorerResponse;
  lichessOpening?: OpeningExplorerResponse;
  recommendations: MoveRecommendation[];
}

// ============================================
// ERROR PERSONALIZADO
// ============================================

export class LichessAPIError extends Error {
  constructor(message: string, public status: number) {
    super(message);
    this.name = 'LichessAPIError';
  }
}

// ============================================
// INSTANCIA POR DEFECTO
// ============================================

/** Instancia por defecto del cliente Lichess */
export const lichess = new LichessAPI();
