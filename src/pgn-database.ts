/**
 * Procesador de Bases de Datos PGN
 * 
 * Permite cargar, parsear, indexar y buscar en archivos PGN
 * de cualquier tamaño (incluyendo bases de datos grandes como TWIC, Caissabase)
 */

import * as fs from 'fs';
import * as readline from 'readline';
import * as path from 'path';

// ============================================
// INTERFACES
// ============================================

/** Encabezados estándar de una partida PGN */
export interface PGNHeaders {
  Event?: string;
  Site?: string;
  Date?: string;
  Round?: string;
  White?: string;
  Black?: string;
  Result?: string;
  WhiteElo?: string;
  BlackElo?: string;
  ECO?: string;
  Opening?: string;
  Variation?: string;
  TimeControl?: string;
  Termination?: string;
  FEN?: string;
  SetUp?: string;
  Annotator?: string;
  PlyCount?: string;
  [key: string]: string | undefined;
}

/** Partida PGN parseada */
export interface PGNGame {
  /** ID único dentro de la base de datos */
  id: number;
  /** Encabezados de la partida */
  headers: PGNHeaders;
  /** Movimientos en notación SAN */
  moves: string[];
  /** Movimientos con comentarios y variantes */
  annotatedMoves?: AnnotatedMove[];
  /** Comentarios generales */
  comments?: string[];
  /** Resultado */
  result: GameResult;
  /** Posición inicial (si no es estándar) */
  startFen?: string;
  /** Número de jugadas */
  plyCount: number;
  /** Posición en el archivo (para búsqueda eficiente) */
  fileOffset?: number;
}

/** Movimiento con anotaciones */
export interface AnnotatedMove {
  /** Número de movimiento */
  moveNumber: number;
  /** Si es turno de negras */
  isBlack: boolean;
  /** Movimiento en SAN */
  san: string;
  /** Movimiento en UCI (si disponible) */
  uci?: string;
  /** Comentario del movimiento */
  comment?: string;
  /** NAG (Numeric Annotation Glyph) */
  nag?: string[];
  /** Variantes alternativas */
  variations?: AnnotatedMove[][];
  /** Tiempo del reloj (si disponible) */
  clock?: string;
  /** Evaluación del motor (si disponible) */
  eval?: number;
}

/** Resultado de la partida */
export type GameResult = '1-0' | '0-1' | '1/2-1/2' | '*';

/** Filtros de búsqueda */
export interface PGNSearchFilters {
  /** Nombre del jugador (blancas o negras) */
  player?: string;
  /** Solo como blancas */
  playerWhite?: string;
  /** Solo como negras */
  playerBlack?: string;
  /** Código ECO */
  eco?: string;
  /** Rango de ECO (ej: 'B20-B99' para Siciliana) */
  ecoRange?: { from: string; to: string };
  /** Nombre de la apertura */
  opening?: string;
  /** ELO mínimo de blancas */
  whiteEloMin?: number;
  /** ELO máximo de blancas */
  whiteEloMax?: number;
  /** ELO mínimo de negras */
  blackEloMin?: number;
  /** ELO máximo de negras */
  blackEloMax?: number;
  /** ELO mínimo promedio */
  averageEloMin?: number;
  /** Resultado específico */
  result?: GameResult;
  /** Fecha desde */
  dateFrom?: string;
  /** Fecha hasta */
  dateTo?: string;
  /** Evento específico */
  event?: string;
  /** Mínimo de jugadas */
  minPlyCount?: number;
  /** Máximo de jugadas */
  maxPlyCount?: number;
  /** Secuencia de movimientos inicial */
  moveSequence?: string[];
  /** Posición FEN a buscar */
  positionFen?: string;
  /** Número máximo de resultados */
  limit?: number;
}

/** Estadísticas de la base de datos */
export interface PGNDatabaseStats {
  /** Total de partidas */
  totalGames: number;
  /** Partidas por resultado */
  resultStats: {
    whiteWins: number;
    blackWins: number;
    draws: number;
    ongoing: number;
  };
  /** Rango de fechas */
  dateRange: {
    earliest?: string;
    latest?: string;
  };
  /** Jugadores únicos */
  uniquePlayers: number;
  /** Códigos ECO únicos */
  uniqueEcos: number;
  /** ELO promedio */
  averageElo?: number;
  /** Tamaño del archivo */
  fileSize: number;
}

/** Índice de aperturas */
export interface OpeningIndex {
  /** ECO -> IDs de partidas */
  byEco: Map<string, number[]>;
  /** Nombre de apertura -> IDs de partidas */
  byName: Map<string, number[]>;
  /** Secuencia de movimientos -> IDs de partidas */
  byMoves: Map<string, number[]>;
}

/** Índice de jugadores */
export interface PlayerIndex {
  /** Nombre -> IDs de partidas como blancas */
  asWhite: Map<string, number[]>;
  /** Nombre -> IDs de partidas como negras */
  asBlack: Map<string, number[]>;
}

// ============================================
// CLASE PRINCIPAL
// ============================================

export class PGNDatabase {
  private games: PGNGame[] = [];
  private playerIndex: PlayerIndex = {
    asWhite: new Map(),
    asBlack: new Map()
  };
  private openingIndex: OpeningIndex = {
    byEco: new Map(),
    byName: new Map(),
    byMoves: new Map()
  };
  private isLoaded: boolean = false;
  private filePath: string = '';
  private stats: PGNDatabaseStats | null = null;

  constructor() {}

  // ============================================
  // CARGA DE ARCHIVOS
  // ============================================

  /**
   * Carga un archivo PGN completo en memoria
   * Útil para archivos pequeños/medianos (< 100MB)
   */
  async load(filePath: string): Promise<void> {
    const absolutePath = path.resolve(filePath);
    
    if (!fs.existsSync(absolutePath)) {
      throw new PGNDatabaseError(`File not found: ${absolutePath}`);
    }

    const content = await fs.promises.readFile(absolutePath, 'utf-8');
    this.parseContent(content);
    this.filePath = absolutePath;
    this.isLoaded = true;
    this.buildIndexes();
    this.calculateStats();
  }

  /**
   * Carga un archivo PGN grande en streaming
   * Útil para archivos muy grandes (> 100MB)
   */
  async loadStreaming(
    filePath: string,
    options: {
      maxGames?: number;
      filter?: (headers: PGNHeaders) => boolean;
      onProgress?: (loaded: number, total?: number) => void;
    } = {}
  ): Promise<void> {
    const absolutePath = path.resolve(filePath);
    
    if (!fs.existsSync(absolutePath)) {
      throw new PGNDatabaseError(`File not found: ${absolutePath}`);
    }

    const stat = fs.statSync(absolutePath);
    const fileSize = stat.size;
    
    const fileStream = fs.createReadStream(absolutePath, { encoding: 'utf-8' });
    const rl = readline.createInterface({
      input: fileStream,
      crlfDelay: Infinity
    });

    let currentGame: Partial<PGNGame> = {};
    let currentHeaders: PGNHeaders = {};
    let currentMoves: string[] = [];
    let moveText = '';
    let inHeaders = false;
    let gameCount = 0;
    let bytesRead = 0;

    for await (const line of rl) {
      bytesRead += Buffer.byteLength(line, 'utf-8') + 1; // +1 for newline

      const trimmed = line.trim();

      if (trimmed.startsWith('[')) {
        // Header line
        if (!inHeaders && Object.keys(currentHeaders).length > 0) {
          // Previous game ended, save it
          if (moveText.trim()) {
            currentMoves = this.parseMoveText(moveText);
          }
          
          const game = this.createGame(currentHeaders, currentMoves, gameCount);
          
          if (!options.filter || options.filter(currentHeaders)) {
            this.games.push(game);
            gameCount++;
            
            if (options.onProgress) {
              options.onProgress(gameCount, undefined);
            }
            
            if (options.maxGames && gameCount >= options.maxGames) {
              break;
            }
          }

          currentHeaders = {};
          currentMoves = [];
          moveText = '';
        }

        inHeaders = true;
        const match = trimmed.match(/\[(\w+)\s+"(.*)"\]/);
        if (match) {
          currentHeaders[match[1]] = match[2];
        }
      } else if (trimmed === '') {
        if (inHeaders) {
          inHeaders = false;
        }
      } else if (!inHeaders) {
        // Move text
        moveText += ' ' + trimmed;
      }
    }

    // Don't forget the last game
    if (Object.keys(currentHeaders).length > 0) {
      if (moveText.trim()) {
        currentMoves = this.parseMoveText(moveText);
      }
      
      const game = this.createGame(currentHeaders, currentMoves, gameCount);
      
      if (!options.filter || options.filter(currentHeaders)) {
        this.games.push(game);
      }
    }

    this.filePath = absolutePath;
    this.isLoaded = true;
    this.buildIndexes();
    this.calculateStats();
  }

  /**
   * Parsea contenido PGN desde un string
   */
  loadFromString(content: string): void {
    this.parseContent(content);
    this.isLoaded = true;
    this.buildIndexes();
    this.calculateStats();
  }

  // ============================================
  // PARSING
  // ============================================

  private parseContent(content: string): void {
    const lines = content.split(/\r?\n/);
    
    let currentHeaders: PGNHeaders = {};
    let moveText = '';
    let inHeaders = false;
    let gameCount = 0;

    for (const line of lines) {
      const trimmed = line.trim();

      if (trimmed.startsWith('[')) {
        if (!inHeaders && Object.keys(currentHeaders).length > 0) {
          // Previous game ended
          const moves = this.parseMoveText(moveText);
          const game = this.createGame(currentHeaders, moves, gameCount);
          this.games.push(game);
          gameCount++;

          currentHeaders = {};
          moveText = '';
        }

        inHeaders = true;
        const match = trimmed.match(/\[(\w+)\s+"(.*)"\]/);
        if (match) {
          currentHeaders[match[1]] = match[2];
        }
      } else if (trimmed === '') {
        if (inHeaders) {
          inHeaders = false;
        }
      } else if (!inHeaders) {
        moveText += ' ' + trimmed;
      }
    }

    // Last game
    if (Object.keys(currentHeaders).length > 0) {
      const moves = this.parseMoveText(moveText);
      const game = this.createGame(currentHeaders, moves, gameCount);
      this.games.push(game);
    }
  }

  private parseMoveText(text: string): string[] {
    // Eliminar comentarios
    let cleaned = text.replace(/\{[^}]*\}/g, '');
    // Eliminar variantes
    cleaned = cleaned.replace(/\([^)]*\)/g, '');
    // Eliminar NAGs
    cleaned = cleaned.replace(/\$\d+/g, '');
    // Eliminar números de movimiento
    cleaned = cleaned.replace(/\d+\.+/g, '');
    // Eliminar resultados
    cleaned = cleaned.replace(/1-0|0-1|1\/2-1\/2|\*/g, '');
    
    // Dividir y filtrar
    return cleaned
      .split(/\s+/)
      .map(m => m.trim())
      .filter(m => m.length > 0 && /^[a-hKQRBNO]/.test(m));
  }

  private parseAnnotatedMoves(text: string): AnnotatedMove[] {
    const moves: AnnotatedMove[] = [];
    // Implementación más compleja para extraer comentarios, variantes, etc.
    // Por ahora, usar versión simple
    const simpleMoves = this.parseMoveText(text);
    
    for (let i = 0; i < simpleMoves.length; i++) {
      moves.push({
        moveNumber: Math.floor(i / 2) + 1,
        isBlack: i % 2 === 1,
        san: simpleMoves[i]
      });
    }

    return moves;
  }

  private createGame(headers: PGNHeaders, moves: string[], id: number): PGNGame {
    const result = (headers.Result as GameResult) ?? '*';
    
    return {
      id,
      headers,
      moves,
      result,
      startFen: headers.FEN,
      plyCount: moves.length
    };
  }

  // ============================================
  // INDEXACIÓN
  // ============================================

  private buildIndexes(): void {
    // Limpiar índices
    this.playerIndex = { asWhite: new Map(), asBlack: new Map() };
    this.openingIndex = { byEco: new Map(), byName: new Map(), byMoves: new Map() };

    for (const game of this.games) {
      // Índice de jugadores
      if (game.headers.White) {
        const name = game.headers.White.toLowerCase();
        if (!this.playerIndex.asWhite.has(name)) {
          this.playerIndex.asWhite.set(name, []);
        }
        this.playerIndex.asWhite.get(name)!.push(game.id);
      }

      if (game.headers.Black) {
        const name = game.headers.Black.toLowerCase();
        if (!this.playerIndex.asBlack.has(name)) {
          this.playerIndex.asBlack.set(name, []);
        }
        this.playerIndex.asBlack.get(name)!.push(game.id);
      }

      // Índice de aperturas
      if (game.headers.ECO) {
        const eco = game.headers.ECO.toUpperCase();
        if (!this.openingIndex.byEco.has(eco)) {
          this.openingIndex.byEco.set(eco, []);
        }
        this.openingIndex.byEco.get(eco)!.push(game.id);
      }

      if (game.headers.Opening) {
        const opening = game.headers.Opening.toLowerCase();
        if (!this.openingIndex.byName.has(opening)) {
          this.openingIndex.byName.set(opening, []);
        }
        this.openingIndex.byName.get(opening)!.push(game.id);
      }

      // Índice por primeros movimientos (para búsqueda de posiciones)
      if (game.moves.length >= 4) {
        const key = game.moves.slice(0, 4).join(' ').toLowerCase();
        if (!this.openingIndex.byMoves.has(key)) {
          this.openingIndex.byMoves.set(key, []);
        }
        this.openingIndex.byMoves.get(key)!.push(game.id);
      }
    }
  }

  private calculateStats(): void {
    const stats: PGNDatabaseStats = {
      totalGames: this.games.length,
      resultStats: {
        whiteWins: 0,
        blackWins: 0,
        draws: 0,
        ongoing: 0
      },
      dateRange: {},
      uniquePlayers: 0,
      uniqueEcos: this.openingIndex.byEco.size,
      fileSize: 0
    };

    const players = new Set<string>();
    let totalElo = 0;
    let eloCount = 0;
    let earliestDate: string | undefined;
    let latestDate: string | undefined;

    for (const game of this.games) {
      // Resultados
      switch (game.result) {
        case '1-0': stats.resultStats.whiteWins++; break;
        case '0-1': stats.resultStats.blackWins++; break;
        case '1/2-1/2': stats.resultStats.draws++; break;
        default: stats.resultStats.ongoing++; break;
      }

      // Jugadores
      if (game.headers.White) players.add(game.headers.White.toLowerCase());
      if (game.headers.Black) players.add(game.headers.Black.toLowerCase());

      // ELO
      if (game.headers.WhiteElo) {
        const elo = parseInt(game.headers.WhiteElo);
        if (!isNaN(elo)) {
          totalElo += elo;
          eloCount++;
        }
      }
      if (game.headers.BlackElo) {
        const elo = parseInt(game.headers.BlackElo);
        if (!isNaN(elo)) {
          totalElo += elo;
          eloCount++;
        }
      }

      // Fechas
      if (game.headers.Date && game.headers.Date !== '????.??.??') {
        const date = game.headers.Date;
        if (!earliestDate || date < earliestDate) earliestDate = date;
        if (!latestDate || date > latestDate) latestDate = date;
      }
    }

    stats.uniquePlayers = players.size;
    stats.averageElo = eloCount > 0 ? Math.round(totalElo / eloCount) : undefined;
    stats.dateRange = { earliest: earliestDate, latest: latestDate };

    if (this.filePath && fs.existsSync(this.filePath)) {
      stats.fileSize = fs.statSync(this.filePath).size;
    }

    this.stats = stats;
  }

  // ============================================
  // BÚSQUEDA
  // ============================================

  /**
   * Busca partidas con filtros
   */
  search(filters: PGNSearchFilters): PGNGame[] {
    let results = [...this.games];

    // Filtrar por jugador (ambos colores)
    if (filters.player) {
      const player = filters.player.toLowerCase();
      const whiteIds = this.playerIndex.asWhite.get(player) ?? [];
      const blackIds = this.playerIndex.asBlack.get(player) ?? [];
      const ids = new Set([...whiteIds, ...blackIds]);
      results = results.filter(g => ids.has(g.id));
    }

    // Filtrar solo como blancas
    if (filters.playerWhite) {
      const ids = new Set(this.playerIndex.asWhite.get(filters.playerWhite.toLowerCase()) ?? []);
      results = results.filter(g => ids.has(g.id));
    }

    // Filtrar solo como negras
    if (filters.playerBlack) {
      const ids = new Set(this.playerIndex.asBlack.get(filters.playerBlack.toLowerCase()) ?? []);
      results = results.filter(g => ids.has(g.id));
    }

    // Filtrar por ECO
    if (filters.eco) {
      const ids = new Set(this.openingIndex.byEco.get(filters.eco.toUpperCase()) ?? []);
      results = results.filter(g => ids.has(g.id));
    }

    // Filtrar por rango ECO
    if (filters.ecoRange) {
      const { from, to } = filters.ecoRange;
      results = results.filter(g => {
        const eco = g.headers.ECO?.toUpperCase();
        return eco && eco >= from.toUpperCase() && eco <= to.toUpperCase();
      });
    }

    // Filtrar por apertura
    if (filters.opening) {
      const opening = filters.opening.toLowerCase();
      results = results.filter(g => 
        g.headers.Opening?.toLowerCase().includes(opening) ||
        g.headers.Variation?.toLowerCase().includes(opening)
      );
    }

    // Filtrar por ELO
    if (filters.whiteEloMin !== undefined) {
      results = results.filter(g => {
        const elo = parseInt(g.headers.WhiteElo ?? '0');
        return elo >= filters.whiteEloMin!;
      });
    }

    if (filters.whiteEloMax !== undefined) {
      results = results.filter(g => {
        const elo = parseInt(g.headers.WhiteElo ?? '9999');
        return elo <= filters.whiteEloMax!;
      });
    }

    if (filters.blackEloMin !== undefined) {
      results = results.filter(g => {
        const elo = parseInt(g.headers.BlackElo ?? '0');
        return elo >= filters.blackEloMin!;
      });
    }

    if (filters.blackEloMax !== undefined) {
      results = results.filter(g => {
        const elo = parseInt(g.headers.BlackElo ?? '9999');
        return elo <= filters.blackEloMax!;
      });
    }

    if (filters.averageEloMin !== undefined) {
      results = results.filter(g => {
        const whiteElo = parseInt(g.headers.WhiteElo ?? '0');
        const blackElo = parseInt(g.headers.BlackElo ?? '0');
        const avg = (whiteElo + blackElo) / 2;
        return avg >= filters.averageEloMin!;
      });
    }

    // Filtrar por resultado
    if (filters.result) {
      results = results.filter(g => g.result === filters.result);
    }

    // Filtrar por fecha
    if (filters.dateFrom) {
      results = results.filter(g => {
        const date = g.headers.Date;
        return date && date >= filters.dateFrom!;
      });
    }

    if (filters.dateTo) {
      results = results.filter(g => {
        const date = g.headers.Date;
        return date && date <= filters.dateTo!;
      });
    }

    // Filtrar por evento
    if (filters.event) {
      const event = filters.event.toLowerCase();
      results = results.filter(g => 
        g.headers.Event?.toLowerCase().includes(event)
      );
    }

    // Filtrar por número de jugadas
    if (filters.minPlyCount !== undefined) {
      results = results.filter(g => g.plyCount >= filters.minPlyCount!);
    }

    if (filters.maxPlyCount !== undefined) {
      results = results.filter(g => g.plyCount <= filters.maxPlyCount!);
    }

    // Filtrar por secuencia de movimientos
    if (filters.moveSequence && filters.moveSequence.length > 0) {
      results = results.filter(g => {
        for (let i = 0; i < filters.moveSequence!.length; i++) {
          if (g.moves[i]?.toLowerCase() !== filters.moveSequence![i].toLowerCase()) {
            return false;
          }
        }
        return true;
      });
    }

    // Aplicar límite
    if (filters.limit) {
      results = results.slice(0, filters.limit);
    }

    return results;
  }

  /**
   * Obtiene una partida por ID
   */
  getGame(id: number): PGNGame | undefined {
    return this.games[id];
  }

  /**
   * Obtiene todas las partidas
   */
  getAllGames(): PGNGame[] {
    return [...this.games];
  }

  /**
   * Obtiene estadísticas de la base de datos
   */
  getStats(): PGNDatabaseStats | null {
    return this.stats;
  }

  /**
   * Obtiene partidas de un jugador específico
   */
  getPlayerGames(playerName: string): {
    asWhite: PGNGame[];
    asBlack: PGNGame[];
    all: PGNGame[];
  } {
    const name = playerName.toLowerCase();
    const whiteIds = this.playerIndex.asWhite.get(name) ?? [];
    const blackIds = this.playerIndex.asBlack.get(name) ?? [];

    return {
      asWhite: whiteIds.map(id => this.games[id]),
      asBlack: blackIds.map(id => this.games[id]),
      all: [...new Set([...whiteIds, ...blackIds])].map(id => this.games[id])
    };
  }

  /**
   * Obtiene estadísticas de un jugador
   */
  getPlayerStats(playerName: string): PlayerStats {
    const games = this.getPlayerGames(playerName);
    
    const stats: PlayerStats = {
      playerName,
      totalGames: games.all.length,
      asWhite: {
        games: games.asWhite.length,
        wins: 0,
        losses: 0,
        draws: 0
      },
      asBlack: {
        games: games.asBlack.length,
        wins: 0,
        losses: 0,
        draws: 0
      },
      winRate: 0,
      mostPlayedOpenings: [],
      averageOpponentElo: 0
    };

    let totalOpponentElo = 0;
    let opponentEloCount = 0;
    const openingCounts = new Map<string, number>();

    for (const game of games.asWhite) {
      switch (game.result) {
        case '1-0': stats.asWhite.wins++; break;
        case '0-1': stats.asWhite.losses++; break;
        case '1/2-1/2': stats.asWhite.draws++; break;
      }
      
      if (game.headers.BlackElo) {
        const elo = parseInt(game.headers.BlackElo);
        if (!isNaN(elo)) {
          totalOpponentElo += elo;
          opponentEloCount++;
        }
      }

      if (game.headers.ECO) {
        openingCounts.set(
          game.headers.ECO,
          (openingCounts.get(game.headers.ECO) ?? 0) + 1
        );
      }
    }

    for (const game of games.asBlack) {
      switch (game.result) {
        case '1-0': stats.asBlack.losses++; break;
        case '0-1': stats.asBlack.wins++; break;
        case '1/2-1/2': stats.asBlack.draws++; break;
      }

      if (game.headers.WhiteElo) {
        const elo = parseInt(game.headers.WhiteElo);
        if (!isNaN(elo)) {
          totalOpponentElo += elo;
          opponentEloCount++;
        }
      }

      if (game.headers.ECO) {
        openingCounts.set(
          game.headers.ECO,
          (openingCounts.get(game.headers.ECO) ?? 0) + 1
        );
      }
    }

    const totalWins = stats.asWhite.wins + stats.asBlack.wins;
    const totalDraws = stats.asWhite.draws + stats.asBlack.draws;
    stats.winRate = stats.totalGames > 0 
      ? (totalWins + totalDraws * 0.5) / stats.totalGames * 100 
      : 0;

    stats.averageOpponentElo = opponentEloCount > 0 
      ? Math.round(totalOpponentElo / opponentEloCount) 
      : 0;

    stats.mostPlayedOpenings = [...openingCounts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([eco, count]) => ({ eco, count }));

    return stats;
  }

  /**
   * Obtiene estadísticas de una apertura
   */
  getOpeningStats(eco: string): OpeningStats {
    const games = this.search({ eco });
    
    const stats: OpeningStats = {
      eco,
      name: games[0]?.headers.Opening ?? eco,
      totalGames: games.length,
      whiteWins: 0,
      blackWins: 0,
      draws: 0,
      whiteWinRate: 0,
      drawRate: 0,
      averageLength: 0,
      topPlayers: []
    };

    let totalLength = 0;
    const playerCounts = new Map<string, number>();

    for (const game of games) {
      switch (game.result) {
        case '1-0': stats.whiteWins++; break;
        case '0-1': stats.blackWins++; break;
        case '1/2-1/2': stats.draws++; break;
      }

      totalLength += game.plyCount;

      if (game.headers.White) {
        playerCounts.set(
          game.headers.White,
          (playerCounts.get(game.headers.White) ?? 0) + 1
        );
      }
      if (game.headers.Black) {
        playerCounts.set(
          game.headers.Black,
          (playerCounts.get(game.headers.Black) ?? 0) + 1
        );
      }
    }

    if (stats.totalGames > 0) {
      stats.whiteWinRate = (stats.whiteWins / stats.totalGames) * 100;
      stats.drawRate = (stats.draws / stats.totalGames) * 100;
      stats.averageLength = Math.round(totalLength / stats.totalGames);
    }

    stats.topPlayers = [...playerCounts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([name, count]) => ({ name, games: count }));

    return stats;
  }

  // ============================================
  // EXPORTACIÓN
  // ============================================

  /**
   * Exporta partidas a formato PGN
   */
  toPGN(games?: PGNGame[]): string {
    const gamesToExport = games ?? this.games;
    const parts: string[] = [];

    for (const game of gamesToExport) {
      // Headers
      const headers = Object.entries(game.headers)
        .map(([key, value]) => `[${key} "${value}"]`)
        .join('\n');
      
      // Moves
      const movesFormatted = this.formatMoves(game.moves);
      
      parts.push(`${headers}\n\n${movesFormatted} ${game.result}\n`);
    }

    return parts.join('\n');
  }

  private formatMoves(moves: string[]): string {
    const parts: string[] = [];
    
    for (let i = 0; i < moves.length; i++) {
      if (i % 2 === 0) {
        parts.push(`${Math.floor(i / 2) + 1}.`);
      }
      parts.push(moves[i]);
    }

    // Wrap at ~80 chars
    let result = '';
    let lineLength = 0;
    
    for (const part of parts) {
      if (lineLength + part.length + 1 > 80) {
        result += '\n';
        lineLength = 0;
      }
      result += (lineLength > 0 ? ' ' : '') + part;
      lineLength += part.length + 1;
    }

    return result;
  }

  /**
   * Guarda partidas en un archivo PGN
   */
  async save(filePath: string, games?: PGNGame[]): Promise<void> {
    const content = this.toPGN(games);
    await fs.promises.writeFile(filePath, content, 'utf-8');
  }
}

// ============================================
// INTERFACES ADICIONALES
// ============================================

export interface PlayerStats {
  playerName: string;
  totalGames: number;
  asWhite: {
    games: number;
    wins: number;
    losses: number;
    draws: number;
  };
  asBlack: {
    games: number;
    wins: number;
    losses: number;
    draws: number;
  };
  winRate: number;
  mostPlayedOpenings: Array<{ eco: string; count: number }>;
  averageOpponentElo: number;
}

export interface OpeningStats {
  eco: string;
  name: string;
  totalGames: number;
  whiteWins: number;
  blackWins: number;
  draws: number;
  whiteWinRate: number;
  drawRate: number;
  averageLength: number;
  topPlayers: Array<{ name: string; games: number }>;
}

// ============================================
// ERROR PERSONALIZADO
// ============================================

export class PGNDatabaseError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'PGNDatabaseError';
  }
}

// ============================================
// UTILIDADES
// ============================================

/**
 * Descarga una base de datos desde una URL
 */
export async function downloadPGNDatabase(
  url: string,
  destPath: string,
  onProgress?: (downloaded: number, total?: number) => void
): Promise<void> {
  const response = await fetch(url);
  
  if (!response.ok) {
    throw new PGNDatabaseError(`Failed to download: ${response.status} ${response.statusText}`);
  }

  const contentLength = response.headers.get('content-length');
  const total = contentLength ? parseInt(contentLength) : undefined;
  
  const reader = response.body?.getReader();
  if (!reader) {
    throw new PGNDatabaseError('Failed to get response reader');
  }

  const chunks: Uint8Array[] = [];
  let downloaded = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    
    chunks.push(value);
    downloaded += value.length;
    
    if (onProgress) {
      onProgress(downloaded, total);
    }
  }

  const buffer = Buffer.concat(chunks);
  await fs.promises.writeFile(destPath, buffer);
}

/**
 * Crea una instancia de PGNDatabase y carga el archivo
 */
export async function loadPGNDatabase(filePath: string): Promise<PGNDatabase> {
  const db = new PGNDatabase();
  await db.load(filePath);
  return db;
}
