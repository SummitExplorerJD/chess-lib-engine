/**
 * Lector de Opening Books en formato Polyglot
 * 
 * El formato Polyglot (.bin) es un estándar para libros de aperturas
 * usado por muchos motores de ajedrez como Stockfish, Crafty, etc.
 * 
 * Estructura del formato:
 * - Cada entrada tiene 16 bytes
 * - Bytes 0-7: Zobrist hash de la posición (uint64)
 * - Bytes 8-9: Movimiento codificado (uint16)
 * - Bytes 10-11: Peso/frecuencia (uint16)
 * - Bytes 12-15: Learn data (uint32)
 */

import * as fs from 'fs';
import * as path from 'path';

// ============================================
// INTERFACES
// ============================================

/** Entrada en el libro de aperturas */
export interface BookEntry {
  /** Hash Zobrist de la posición */
  hash: bigint;
  /** Movimiento en formato interno */
  rawMove: number;
  /** Movimiento en formato UCI */
  move: string;
  /** Peso/frecuencia del movimiento */
  weight: number;
  /** Datos de aprendizaje */
  learn: number;
}

/** Movimiento con probabilidad calculada */
export interface BookMove {
  /** Movimiento en UCI */
  move: string;
  /** Movimiento en notación SAN (si está disponible) */
  san?: string;
  /** Peso original */
  weight: number;
  /** Probabilidad (0-100%) */
  probability: number;
  /** Datos de aprendizaje */
  learn: number;
}

/** Opciones para selección de movimiento */
export interface BookSelectionOptions {
  /** Usar pesos para selección probabilística */
  useWeights?: boolean;
  /** Temperatura para softmax (mayor = más aleatorio) */
  temperature?: number;
  /** Solo considerar los mejores N movimientos */
  topN?: number;
  /** Peso mínimo para considerar un movimiento */
  minWeight?: number;
}

/** Estadísticas del libro */
export interface BookStats {
  /** Tamaño del archivo en bytes */
  fileSize: number;
  /** Número total de entradas */
  totalEntries: number;
  /** Número de posiciones únicas */
  uniquePositions: number;
  /** Peso promedio */
  averageWeight: number;
  /** Peso máximo */
  maxWeight: number;
}

// ============================================
// CONSTANTES - Zobrist Hashing
// ============================================

// Constantes para generar hash Zobrist compatible con Polyglot
// Basado en el generador de números aleatorios del formato Polyglot

const RANDOM_SEED = BigInt('0x37b4b5d25e7e0f48');

function generateZobristTable(): bigint[][] {
  const table: bigint[][] = [];
  let seed = RANDOM_SEED;
  
  const nextRandom = (): bigint => {
    // Algoritmo de generación de Polyglot
    seed = seed ^ (seed >> BigInt(12));
    seed = seed ^ (seed << BigInt(25));
    seed = seed ^ (seed >> BigInt(27));
    return (seed * BigInt('0x2545F4914F6CDD1D')) & BigInt('0xFFFFFFFFFFFFFFFF');
  };

  // 12 tipos de piezas x 64 casillas = 768 valores
  for (let piece = 0; piece < 12; piece++) {
    table[piece] = [];
    for (let square = 0; square < 64; square++) {
      table[piece][square] = nextRandom();
    }
  }
  
  return table;
}

// Tablas Zobrist precalculadas
const ZOBRIST_PIECES = generateZobristTable();

// Valores adicionales para el hash
let _seed = RANDOM_SEED;
const nextSeed = (): bigint => {
  _seed = _seed ^ (_seed >> BigInt(12));
  _seed = _seed ^ (_seed << BigInt(25));
  _seed = _seed ^ (_seed >> BigInt(27));
  return (_seed * BigInt('0x2545F4914F6CDD1D')) & BigInt('0xFFFFFFFFFFFFFFFF');
};

// Skip 768 valores usados para piezas
for (let i = 0; i < 768; i++) nextSeed();

const ZOBRIST_CASTLING = [nextSeed(), nextSeed(), nextSeed(), nextSeed()];
const ZOBRIST_EN_PASSANT = Array.from({ length: 8 }, () => nextSeed());
const ZOBRIST_TURN = nextSeed();

// ============================================
// CLASE PRINCIPAL
// ============================================

export class OpeningBook {
  private entries: Map<string, BookEntry[]> = new Map();
  private buffer: Buffer | null = null;
  private isLoaded: boolean = false;
  private filePath: string = '';
  private stats: BookStats | null = null;

  constructor() {}

  // ============================================
  // CARGA DE ARCHIVO
  // ============================================

  /**
   * Carga un archivo de libro de aperturas Polyglot
   */
  async load(filePath: string): Promise<void> {
    const absolutePath = path.resolve(filePath);
    
    if (!fs.existsSync(absolutePath)) {
      throw new OpeningBookError(`File not found: ${absolutePath}`);
    }

    const stat = fs.statSync(absolutePath);
    if (stat.size % 16 !== 0) {
      throw new OpeningBookError('Invalid Polyglot book file (size not multiple of 16)');
    }

    this.buffer = await fs.promises.readFile(absolutePath);
    this.filePath = absolutePath;
    this.isLoaded = true;
    
    // Calcular estadísticas
    this.calculateStats();
  }

  /**
   * Carga desde un Buffer directamente
   */
  loadFromBuffer(buffer: Buffer): void {
    if (buffer.length % 16 !== 0) {
      throw new OpeningBookError('Invalid buffer (size not multiple of 16)');
    }

    this.buffer = buffer;
    this.isLoaded = true;
    this.calculateStats();
  }

  /**
   * Calcula estadísticas del libro
   */
  private calculateStats(): void {
    if (!this.buffer) return;

    const totalEntries = this.buffer.length / 16;
    const hashes = new Set<string>();
    let totalWeight = 0;
    let maxWeight = 0;

    for (let i = 0; i < totalEntries; i++) {
      const offset = i * 16;
      const hash = this.buffer.readBigUInt64BE(offset);
      const weight = this.buffer.readUInt16BE(offset + 10);
      
      hashes.add(hash.toString());
      totalWeight += weight;
      maxWeight = Math.max(maxWeight, weight);
    }

    this.stats = {
      fileSize: this.buffer.length,
      totalEntries,
      uniquePositions: hashes.size,
      averageWeight: totalEntries > 0 ? totalWeight / totalEntries : 0,
      maxWeight
    };
  }

  /**
   * Obtiene las estadísticas del libro
   */
  getStats(): BookStats | null {
    return this.stats;
  }

  // ============================================
  // BÚSQUEDA DE MOVIMIENTOS
  // ============================================

  /**
   * Busca movimientos para una posición dada por hash Zobrist
   */
  findByHash(hash: bigint): BookEntry[] {
    if (!this.buffer) {
      throw new OpeningBookError('Book not loaded');
    }

    const entries: BookEntry[] = [];
    const totalEntries = this.buffer.length / 16;

    // Búsqueda binaria para encontrar el primer match
    let left = 0;
    let right = totalEntries - 1;
    let firstMatch = -1;

    while (left <= right) {
      const mid = Math.floor((left + right) / 2);
      const entryHash = this.buffer.readBigUInt64BE(mid * 16);
      
      if (entryHash === hash) {
        firstMatch = mid;
        right = mid - 1; // Seguir buscando hacia la izquierda
      } else if (entryHash < hash) {
        left = mid + 1;
      } else {
        right = mid - 1;
      }
    }

    if (firstMatch === -1) return entries;

    // Recoger todos los matches consecutivos
    for (let i = firstMatch; i < totalEntries; i++) {
      const offset = i * 16;
      const entryHash = this.buffer.readBigUInt64BE(offset);
      
      if (entryHash !== hash) break;

      const rawMove = this.buffer.readUInt16BE(offset + 8);
      const weight = this.buffer.readUInt16BE(offset + 10);
      const learn = this.buffer.readUInt32BE(offset + 12);

      entries.push({
        hash,
        rawMove,
        move: this.decodeMove(rawMove),
        weight,
        learn
      });
    }

    return entries.sort((a, b) => b.weight - a.weight);
  }

  /**
   * Busca movimientos para una posición FEN
   */
  findByFen(fen: string): BookMove[] {
    const hash = this.computeHash(fen);
    const entries = this.findByHash(hash);
    
    const totalWeight = entries.reduce((sum, e) => sum + e.weight, 0);
    
    return entries.map(entry => ({
      move: entry.move,
      weight: entry.weight,
      probability: totalWeight > 0 ? (entry.weight / totalWeight) * 100 : 0,
      learn: entry.learn
    }));
  }

  /**
   * Selecciona un movimiento del libro
   */
  selectMove(
    fen: string,
    options: BookSelectionOptions = {}
  ): BookMove | null {
    const {
      useWeights = true,
      temperature = 1.0,
      topN,
      minWeight = 0
    } = options;

    let moves = this.findByFen(fen);
    
    if (moves.length === 0) return null;

    // Filtrar por peso mínimo
    if (minWeight > 0) {
      moves = moves.filter(m => m.weight >= minWeight);
      if (moves.length === 0) return null;
    }

    // Limitar a los mejores N
    if (topN && topN > 0) {
      moves = moves.slice(0, topN);
    }

    if (!useWeights) {
      // Selección uniforme
      return moves[Math.floor(Math.random() * moves.length)];
    }

    // Selección probabilística con softmax y temperatura
    const weights = moves.map(m => Math.exp(m.weight / temperature));
    const totalWeight = weights.reduce((a, b) => a + b, 0);
    
    let random = Math.random() * totalWeight;
    for (let i = 0; i < moves.length; i++) {
      random -= weights[i];
      if (random <= 0) {
        return moves[i];
      }
    }

    return moves[moves.length - 1];
  }

  /**
   * Verifica si una posición está en el libro
   */
  hasPosition(fen: string): boolean {
    const hash = this.computeHash(fen);
    const entries = this.findByHash(hash);
    return entries.length > 0;
  }

  // ============================================
  // CODIFICACIÓN/DECODIFICACIÓN
  // ============================================

  /**
   * Decodifica un movimiento del formato Polyglot a UCI
   */
  private decodeMove(rawMove: number): string {
    const toFile = rawMove & 0x7;
    const toRank = (rawMove >> 3) & 0x7;
    const fromFile = (rawMove >> 6) & 0x7;
    const fromRank = (rawMove >> 9) & 0x7;
    const promotion = (rawMove >> 12) & 0x7;

    const files = 'abcdefgh';
    const from = files[fromFile] + (fromRank + 1);
    const to = files[toFile] + (toRank + 1);

    let move = from + to;

    // Agregar pieza de promoción
    if (promotion > 0) {
      const pieces = ['', 'n', 'b', 'r', 'q'];
      move += pieces[promotion];
    }

    // Manejar enroques (Polyglot usa notación especial)
    if (from === 'e1' && to === 'h1') move = 'e1g1'; // O-O blancas
    if (from === 'e1' && to === 'a1') move = 'e1c1'; // O-O-O blancas
    if (from === 'e8' && to === 'h8') move = 'e8g8'; // O-O negras
    if (from === 'e8' && to === 'a8') move = 'e8c8'; // O-O-O negras

    return move;
  }

  /**
   * Codifica un movimiento UCI al formato Polyglot
   */
  encodeMove(uci: string): number {
    const files = 'abcdefgh';
    
    let move = uci.toLowerCase();
    
    // Convertir enroques a notación Polyglot
    if (move === 'e1g1') move = 'e1h1';
    if (move === 'e1c1') move = 'e1a1';
    if (move === 'e8g8') move = 'e8h8';
    if (move === 'e8c8') move = 'e8a8';

    const fromFile = files.indexOf(move[0]);
    const fromRank = parseInt(move[1]) - 1;
    const toFile = files.indexOf(move[2]);
    const toRank = parseInt(move[3]) - 1;

    let rawMove = toFile | (toRank << 3) | (fromFile << 6) | (fromRank << 9);

    // Promoción
    if (move.length === 5) {
      const pieces = { 'n': 1, 'b': 2, 'r': 3, 'q': 4 };
      const promo = pieces[move[4] as keyof typeof pieces] ?? 0;
      rawMove |= (promo << 12);
    }

    return rawMove;
  }

  // ============================================
  // HASH ZOBRIST
  // ============================================

  /**
   * Calcula el hash Zobrist de una posición FEN
   * Compatible con el formato Polyglot
   */
  computeHash(fen: string): bigint {
    const parts = fen.split(' ');
    const board = parts[0];
    const turn = parts[1] ?? 'w';
    const castling = parts[2] ?? '-';
    const enPassant = parts[3] ?? '-';

    let hash = BigInt(0);

    // Parsear el tablero
    const rows = board.split('/');
    let square = 56; // a8 en índice

    for (const row of rows) {
      let file = 0;
      for (const char of row) {
        if (char >= '1' && char <= '8') {
          file += parseInt(char);
        } else {
          const pieceIndex = this.getPieceIndex(char);
          if (pieceIndex >= 0) {
            hash ^= ZOBRIST_PIECES[pieceIndex][square + file];
          }
          file++;
        }
      }
      square -= 8;
    }

    // Turno
    if (turn === 'w') {
      hash ^= ZOBRIST_TURN;
    }

    // Enroque
    if (castling.includes('K')) hash ^= ZOBRIST_CASTLING[0];
    if (castling.includes('Q')) hash ^= ZOBRIST_CASTLING[1];
    if (castling.includes('k')) hash ^= ZOBRIST_CASTLING[2];
    if (castling.includes('q')) hash ^= ZOBRIST_CASTLING[3];

    // En passant
    if (enPassant !== '-') {
      const file = 'abcdefgh'.indexOf(enPassant[0]);
      if (file >= 0) {
        hash ^= ZOBRIST_EN_PASSANT[file];
      }
    }

    return hash;
  }

  /**
   * Convierte un carácter de pieza a índice Polyglot
   */
  private getPieceIndex(piece: string): number {
    // Polyglot usa: bp, wp, bn, wn, bb, wb, br, wr, bq, wq, bk, wk
    // Índices: 0-11
    const map: Record<string, number> = {
      'P': 1,  // white pawn
      'N': 3,  // white knight
      'B': 5,  // white bishop
      'R': 7,  // white rook
      'Q': 9,  // white queen
      'K': 11, // white king
      'p': 0,  // black pawn
      'n': 2,  // black knight
      'b': 4,  // black bishop
      'r': 6,  // black rook
      'q': 8,  // black queen
      'k': 10  // black king
    };
    return map[piece] ?? -1;
  }

  // ============================================
  // CREACIÓN DE LIBROS
  // ============================================

  /**
   * Crea un nuevo libro de aperturas vacío
   */
  static create(): OpeningBookBuilder {
    return new OpeningBookBuilder();
  }
}

// ============================================
// BUILDER PARA CREAR LIBROS
// ============================================

export class OpeningBookBuilder {
  private entries: BookEntry[] = [];
  private book: OpeningBook = new OpeningBook();

  /**
   * Agrega una entrada al libro
   */
  addEntry(fen: string, move: string, weight: number = 100): this {
    const hash = this.book.computeHash(fen);
    const rawMove = this.book.encodeMove(move);

    this.entries.push({
      hash,
      rawMove,
      move,
      weight,
      learn: 0
    });

    return this;
  }

  /**
   * Agrega múltiples movimientos para una posición
   */
  addMoves(fen: string, moves: Array<{ move: string; weight?: number }>): this {
    for (const { move, weight } of moves) {
      this.addEntry(fen, move, weight ?? 100);
    }
    return this;
  }

  /**
   * Agrega una línea de apertura completa
   */
  addLine(moves: string[], weights?: number[]): this {
    // Esta función requeriría simular los movimientos para calcular los FEN
    // Por ahora, es un placeholder
    console.warn('addLine requires position simulation - use addEntry with FEN instead');
    return this;
  }

  /**
   * Construye el libro y lo guarda en un archivo
   */
  async save(filePath: string): Promise<void> {
    // Ordenar entradas por hash
    this.entries.sort((a, b) => {
      if (a.hash < b.hash) return -1;
      if (a.hash > b.hash) return 1;
      return b.weight - a.weight;
    });

    // Crear buffer
    const buffer = Buffer.alloc(this.entries.length * 16);
    
    for (let i = 0; i < this.entries.length; i++) {
      const entry = this.entries[i];
      const offset = i * 16;
      
      buffer.writeBigUInt64BE(entry.hash, offset);
      buffer.writeUInt16BE(entry.rawMove, offset + 8);
      buffer.writeUInt16BE(entry.weight, offset + 10);
      buffer.writeUInt32BE(entry.learn, offset + 12);
    }

    await fs.promises.writeFile(filePath, buffer);
  }

  /**
   * Construye y devuelve el libro en memoria
   */
  build(): OpeningBook {
    // Ordenar entradas
    this.entries.sort((a, b) => {
      if (a.hash < b.hash) return -1;
      if (a.hash > b.hash) return 1;
      return b.weight - a.weight;
    });

    // Crear buffer
    const buffer = Buffer.alloc(this.entries.length * 16);
    
    for (let i = 0; i < this.entries.length; i++) {
      const entry = this.entries[i];
      const offset = i * 16;
      
      buffer.writeBigUInt64BE(entry.hash, offset);
      buffer.writeUInt16BE(entry.rawMove, offset + 8);
      buffer.writeUInt16BE(entry.weight, offset + 10);
      buffer.writeUInt32BE(entry.learn, offset + 12);
    }

    const book = new OpeningBook();
    book.loadFromBuffer(buffer);
    return book;
  }
}

// ============================================
// ERROR PERSONALIZADO
// ============================================

export class OpeningBookError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'OpeningBookError';
  }
}

// ============================================
// LIBROS PRECONFIGURADOS
// ============================================

/** Aperturas comunes en formato simple */
export const COMMON_OPENINGS = {
  // Posición inicial
  START: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
  
  // Respuestas a 1.e4
  SICILIAN: 'rnbqkbnr/pp1ppppp/8/2p5/4P3/8/PPPP1PPP/RNBQKBNR w KQkq c6 0 2',
  FRENCH: 'rnbqkbnr/pppp1ppp/4p3/8/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2',
  CARO_KANN: 'rnbqkbnr/pp1ppppp/2p5/8/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2',
  
  // Respuestas a 1.d4
  QUEENS_GAMBIT: 'rnbqkbnr/ppp1pppp/8/3p4/2PP4/8/PP2PPPP/RNBQKBNR b KQkq c3 0 2',
  KINGS_INDIAN: 'rnbqkb1r/pppppp1p/5np1/8/2PP4/8/PP2PPPP/RNBQKBNR w KQkq - 0 3',
  NIMZO_INDIAN: 'rnbqk2r/pppp1ppp/4pn2/8/1bPP4/2N5/PP2PPPP/R1BQKBNR w KQkq - 2 4',
  
  // Aperturas inglesa
  ENGLISH: 'rnbqkbnr/pppppppp/8/8/2P5/8/PP1PPPPP/RNBQKBNR b KQkq c3 0 1'
};

/**
 * Crea un libro de aperturas básico con las aperturas más comunes
 */
export function createBasicOpeningBook(): OpeningBook {
  const builder = OpeningBook.create();
  
  // Posición inicial - movimientos principales
  builder.addMoves(COMMON_OPENINGS.START, [
    { move: 'e2e4', weight: 100 },  // 1.e4
    { move: 'd2d4', weight: 95 },   // 1.d4
    { move: 'c2c4', weight: 50 },   // 1.c4
    { move: 'g1f3', weight: 45 }    // 1.Nf3
  ]);

  // Después de 1.e4 - respuestas
  const afterE4 = 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1';
  builder.addMoves(afterE4, [
    { move: 'c7c5', weight: 100 },  // Siciliana
    { move: 'e7e5', weight: 95 },   // Abierta
    { move: 'e7e6', weight: 60 },   // Francesa
    { move: 'c7c6', weight: 55 },   // Caro-Kann
    { move: 'd7d5', weight: 40 }    // Escandinava
  ]);

  // Después de 1.d4 - respuestas
  const afterD4 = 'rnbqkbnr/pppppppp/8/8/3P4/8/PPP1PPPP/RNBQKBNR b KQkq d3 0 1';
  builder.addMoves(afterD4, [
    { move: 'd7d5', weight: 100 },  // Gambito Dama
    { move: 'g8f6', weight: 95 },   // India
    { move: 'f7f5', weight: 30 }    // Holandesa
  ]);

  // Siciliana - respuestas blancas
  builder.addMoves(COMMON_OPENINGS.SICILIAN, [
    { move: 'g1f3', weight: 100 },  // Open Sicilian
    { move: 'b1c3', weight: 60 },   // Closed Sicilian
    { move: 'c2c3', weight: 40 }    // Alapin
  ]);

  return builder.build();
}
