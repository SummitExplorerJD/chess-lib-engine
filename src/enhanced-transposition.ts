/**
 * Sistema de Tablas de Transposición Mejoradas
 * 
 * Implementación avanzada con soporte para diferentes esquemas de reemplazo,
 * estadísticas y persistencia
 */

import {
  Color,
  PieceType,
  Position
} from './types';
import { GeneratedMove } from './move-generator';

// ============================================
// INTERFACES
// ============================================

export enum NodeType {
  EXACT = 'exact',       // Valor exacto
  LOWER_BOUND = 'lower', // Alfa cutoff
  UPPER_BOUND = 'upper'  // Beta cutoff
}

export interface TranspositionEntry {
  hash: bigint;
  depth: number;
  score: number;
  nodeType: NodeType;
  bestMove: string | null;
  age: number;
  timestamp: number;
}

export interface TranspositionStats {
  hits: number;
  misses: number;
  collisions: number;
  overwrites: number;
  entriesUsed: number;
  memoryUsed: number;
  hitRate: number;
}

export enum ReplacementScheme {
  ALWAYS_REPLACE = 'always',
  DEPTH_PREFERRED = 'depth',
  TWO_TIER = 'two_tier',
  AGING = 'aging'
}

export interface TranspositionConfig {
  sizeMB: number;
  replacementScheme: ReplacementScheme;
  ageThreshold: number;
}

// ============================================
// CLASE: ZobristHasher
// ============================================

export class ZobristHasher {
  private pieceKeys: Map<string, bigint> = new Map();
  private sideToMove: bigint = 0n;
  private castlingKeys: bigint[] = [];
  private enPassantKeys: bigint[] = [];

  constructor(seed?: number) {
    this.initialize(seed);
  }

  /**
   * Inicializa las claves Zobrist
   */
  private initialize(seed: number = Date.now()): void {
    // Generador pseudo-aleatorio simple con semilla
    let state = BigInt(seed);
    const random64 = (): bigint => {
      // xorshift64
      state ^= state >> 12n;
      state ^= state << 25n;
      state ^= state >> 27n;
      return (state * 2685821657736338717n) & ((1n << 64n) - 1n);
    };

    // Claves para piezas en cada casilla
    const pieces = ['P', 'N', 'B', 'R', 'Q', 'K', 'p', 'n', 'b', 'r', 'q', 'k'];
    for (let rank = 0; rank < 8; rank++) {
      for (let file = 0; file < 8; file++) {
        for (const piece of pieces) {
          const key = `${piece}_${file}_${rank}`;
          this.pieceKeys.set(key, random64());
        }
      }
    }

    // Clave para turno
    this.sideToMove = random64();

    // Claves para enroque (4 bits: KQkq)
    for (let i = 0; i < 16; i++) {
      this.castlingKeys.push(random64());
    }

    // Claves para en passant (8 columnas)
    for (let i = 0; i < 8; i++) {
      this.enPassantKeys.push(random64());
    }
  }

  /**
   * Calcula hash completo de una posición
   */
  computeHash(
    board: Map<string, { piece: string; color: Color }>,
    turn: Color,
    castling: { K: boolean; Q: boolean; k: boolean; q: boolean },
    enPassant: Position | null
  ): bigint {
    let hash = 0n;

    // Piezas
    for (const [posKey, pieceInfo] of board) {
      const [file, rank] = posKey.split('_').map(Number);
      const pieceChar = pieceInfo.color === Color.WHITE 
        ? pieceInfo.piece.toUpperCase() 
        : pieceInfo.piece.toLowerCase();
      const key = `${pieceChar}_${file}_${rank}`;
      const pieceHash = this.pieceKeys.get(key);
      if (pieceHash) hash ^= pieceHash;
    }

    // Turno
    if (turn === Color.WHITE) {
      hash ^= this.sideToMove;
    }

    // Enroque
    let castlingIndex = 0;
    if (castling.K) castlingIndex |= 1;
    if (castling.Q) castlingIndex |= 2;
    if (castling.k) castlingIndex |= 4;
    if (castling.q) castlingIndex |= 8;
    hash ^= this.castlingKeys[castlingIndex];

    // En passant
    if (enPassant) {
      hash ^= this.enPassantKeys[enPassant.file];
    }

    return hash;
  }

  /**
   * Actualiza hash incrementalmente al mover pieza
   */
  updateHashForMove(
    currentHash: bigint,
    fromFile: number,
    fromRank: number,
    toFile: number,
    toRank: number,
    piece: string,
    capturedPiece: string | null
  ): bigint {
    let hash = currentHash;

    // Remover pieza de origen
    const fromKey = `${piece}_${fromFile}_${fromRank}`;
    const fromHash = this.pieceKeys.get(fromKey);
    if (fromHash) hash ^= fromHash;

    // Agregar pieza en destino
    const toKey = `${piece}_${toFile}_${toRank}`;
    const toHash = this.pieceKeys.get(toKey);
    if (toHash) hash ^= toHash;

    // Remover pieza capturada
    if (capturedPiece) {
      const captureKey = `${capturedPiece}_${toFile}_${toRank}`;
      const captureHash = this.pieceKeys.get(captureKey);
      if (captureHash) hash ^= captureHash;
    }

    // Cambiar turno
    hash ^= this.sideToMove;

    return hash;
  }

  /**
   * Actualiza hash para cambio de enroque
   */
  updateHashForCastling(
    currentHash: bigint,
    oldCastling: number,
    newCastling: number
  ): bigint {
    return currentHash ^ this.castlingKeys[oldCastling] ^ this.castlingKeys[newCastling];
  }

  /**
   * Actualiza hash para en passant
   */
  updateHashForEnPassant(
    currentHash: bigint,
    oldEP: number | null,
    newEP: number | null
  ): bigint {
    let hash = currentHash;
    if (oldEP !== null) hash ^= this.enPassantKeys[oldEP];
    if (newEP !== null) hash ^= this.enPassantKeys[newEP];
    return hash;
  }
}

// ============================================
// CLASE: EnhancedTranspositionTable
// ============================================

export class EnhancedTranspositionTable {
  private entries: Map<string, TranspositionEntry>;
  private depthEntries: Map<string, TranspositionEntry>;  // Para two-tier
  private config: TranspositionConfig;
  private stats: TranspositionStats;
  private currentAge: number = 0;
  private maxEntries: number;

  constructor(config?: Partial<TranspositionConfig>) {
    this.config = {
      sizeMB: 64,
      replacementScheme: ReplacementScheme.DEPTH_PREFERRED,
      ageThreshold: 3,
      ...config
    };

    // Calcular máximo de entradas basado en tamaño
    // Cada entrada usa aproximadamente 64 bytes
    this.maxEntries = Math.floor((this.config.sizeMB * 1024 * 1024) / 64);
    
    this.entries = new Map();
    this.depthEntries = new Map();
    this.stats = this.createEmptyStats();
  }

  /**
   * Almacena una entrada
   */
  store(
    hash: bigint,
    depth: number,
    score: number,
    nodeType: NodeType,
    bestMove: string | null
  ): void {
    const key = hash.toString();
    const existing = this.entries.get(key);
    
    const newEntry: TranspositionEntry = {
      hash,
      depth,
      score,
      nodeType,
      bestMove,
      age: this.currentAge,
      timestamp: Date.now()
    };

    // Decidir si reemplazar
    const shouldReplace = this.shouldReplace(existing, newEntry);
    
    if (shouldReplace) {
      if (existing) {
        this.stats.overwrites++;
      }
      
      // Verificar límite de tamaño
      if (this.entries.size >= this.maxEntries) {
        this.evict();
      }
      
      this.entries.set(key, newEntry);

      // Two-tier: guardar también en tabla de profundidad
      if (this.config.replacementScheme === ReplacementScheme.TWO_TIER) {
        const depthExisting = this.depthEntries.get(key);
        if (!depthExisting || depthExisting.depth < depth) {
          this.depthEntries.set(key, newEntry);
        }
      }
    }
  }

  /**
   * Busca una entrada
   */
  probe(hash: bigint, depth: number): TranspositionEntry | null {
    const key = hash.toString();
    
    // Buscar en tabla principal
    let entry = this.entries.get(key);
    
    // Two-tier: también buscar en tabla de profundidad
    if (this.config.replacementScheme === ReplacementScheme.TWO_TIER) {
      const depthEntry = this.depthEntries.get(key);
      if (depthEntry && (!entry || depthEntry.depth > entry.depth)) {
        entry = depthEntry;
      }
    }

    if (!entry) {
      this.stats.misses++;
      return null;
    }

    // Verificar colisión de hash
    if (entry.hash !== hash) {
      this.stats.collisions++;
      return null;
    }

    this.stats.hits++;
    return entry;
  }

  /**
   * Obtiene el mejor movimiento almacenado
   */
  getBestMove(hash: bigint): string | null {
    const entry = this.probe(hash, 0);
    return entry?.bestMove || null;
  }

  /**
   * Decide si reemplazar entrada existente
   */
  private shouldReplace(existing: TranspositionEntry | undefined, newEntry: TranspositionEntry): boolean {
    if (!existing) return true;

    switch (this.config.replacementScheme) {
      case ReplacementScheme.ALWAYS_REPLACE:
        return true;

      case ReplacementScheme.DEPTH_PREFERRED:
        // Reemplazar si nueva entrada tiene mayor profundidad
        // o si la existente es muy vieja
        if (newEntry.depth >= existing.depth) return true;
        if (this.currentAge - existing.age > this.config.ageThreshold) return true;
        return false;

      case ReplacementScheme.TWO_TIER:
        // En two-tier, siempre reemplazar la tabla principal
        return true;

      case ReplacementScheme.AGING:
        // Ponderar profundidad y edad
        const depthDiff = newEntry.depth - existing.depth;
        const ageDiff = this.currentAge - existing.age;
        return depthDiff >= 0 || ageDiff > this.config.ageThreshold;

      default:
        return true;
    }
  }

  /**
   * Evicta entradas antiguas cuando la tabla está llena
   */
  private evict(): void {
    const toDelete: string[] = [];
    
    // Encontrar entradas más antiguas
    for (const [key, entry] of this.entries) {
      if (this.currentAge - entry.age > this.config.ageThreshold) {
        toDelete.push(key);
      }
      // Eliminar aproximadamente 10% de las entradas
      if (toDelete.length >= Math.floor(this.maxEntries * 0.1)) {
        break;
      }
    }

    // Si no hay suficientes antiguas, eliminar las de menor profundidad
    if (toDelete.length < Math.floor(this.maxEntries * 0.05)) {
      const entriesByDepth = Array.from(this.entries.entries())
        .sort((a, b) => a[1].depth - b[1].depth)
        .slice(0, Math.floor(this.maxEntries * 0.05));
      
      for (const [key] of entriesByDepth) {
        if (!toDelete.includes(key)) {
          toDelete.push(key);
        }
      }
    }

    for (const key of toDelete) {
      this.entries.delete(key);
    }
  }

  /**
   * Incrementa la edad (llamar cada nueva búsqueda)
   */
  newSearch(): void {
    this.currentAge++;
  }

  /**
   * Limpia la tabla
   */
  clear(): void {
    this.entries.clear();
    this.depthEntries.clear();
    this.stats = this.createEmptyStats();
    this.currentAge = 0;
  }

  /**
   * Obtiene estadísticas
   */
  getStats(): TranspositionStats {
    this.stats.entriesUsed = this.entries.size;
    this.stats.memoryUsed = this.entries.size * 64;  // Aproximado
    this.stats.hitRate = this.stats.hits + this.stats.misses > 0
      ? this.stats.hits / (this.stats.hits + this.stats.misses)
      : 0;
    
    return { ...this.stats };
  }

  /**
   * Crea estadísticas vacías
   */
  private createEmptyStats(): TranspositionStats {
    return {
      hits: 0,
      misses: 0,
      collisions: 0,
      overwrites: 0,
      entriesUsed: 0,
      memoryUsed: 0,
      hitRate: 0
    };
  }

  /**
   * Prefetch - carga entrada en caché (hint para CPU)
   */
  prefetch(hash: bigint): void {
    // En JavaScript no tenemos control directo de caché de CPU,
    // pero podemos pre-buscar para tener la entrada lista
    const key = hash.toString();
    this.entries.get(key);  // Touch para caché de Map
  }

  /**
   * Extrae el valor correcto según tipo de nodo
   */
  static extractValue(
    entry: TranspositionEntry,
    alpha: number,
    beta: number,
    depth: number
  ): number | null {
    if (entry.depth < depth) return null;

    switch (entry.nodeType) {
      case NodeType.EXACT:
        return entry.score;
      
      case NodeType.LOWER_BOUND:
        if (entry.score >= beta) return entry.score;
        break;
      
      case NodeType.UPPER_BOUND:
        if (entry.score <= alpha) return entry.score;
        break;
    }

    return null;
  }

  /**
   * Estima el factor de uso
   */
  hashFull(): number {
    return Math.floor((this.entries.size / this.maxEntries) * 1000);
  }

  /**
   * Redimensiona la tabla
   */
  resize(newSizeMB: number): void {
    this.config.sizeMB = newSizeMB;
    this.maxEntries = Math.floor((newSizeMB * 1024 * 1024) / 64);
    
    // Evictar si es necesario
    while (this.entries.size > this.maxEntries) {
      this.evict();
    }
  }

  /**
   * Exporta la tabla para persistencia
   */
  export(): string {
    const data = {
      entries: Array.from(this.entries.entries()).map(([key, entry]) => ({
        key,
        ...entry,
        hash: entry.hash.toString()
      })),
      age: this.currentAge,
      stats: this.stats
    };
    return JSON.stringify(data);
  }

  /**
   * Importa tabla desde persistencia
   */
  import(data: string): void {
    try {
      const parsed = JSON.parse(data);
      this.clear();
      
      for (const entry of parsed.entries) {
        const restored: TranspositionEntry = {
          ...entry,
          hash: BigInt(entry.hash)
        };
        this.entries.set(entry.key, restored);
      }
      
      this.currentAge = parsed.age || 0;
      this.stats = parsed.stats || this.createEmptyStats();
    } catch (e) {
      console.error('Error importing transposition table:', e);
    }
  }
}

// ============================================
// KILLER MOVES & HISTORY HEURISTIC
// ============================================

export class MoveOrderingTables {
  private killerMoves: Map<number, string[]>;  // ply -> [move1, move2]
  private historyScores: Map<string, number>;  // move -> score
  private counterMoves: Map<string, string>;   // prevMove -> counterMove
  private maxKillers: number = 2;

  constructor() {
    this.killerMoves = new Map();
    this.historyScores = new Map();
    this.counterMoves = new Map();
  }

  /**
   * Registra un killer move
   */
  addKiller(ply: number, move: string): void {
    let killers = this.killerMoves.get(ply);
    if (!killers) {
      killers = [];
      this.killerMoves.set(ply, killers);
    }

    // No duplicar
    if (killers.includes(move)) return;

    // Agregar al frente, mantener máximo
    killers.unshift(move);
    if (killers.length > this.maxKillers) {
      killers.pop();
    }
  }

  /**
   * Verifica si es killer move
   */
  isKiller(ply: number, move: string): boolean {
    const killers = this.killerMoves.get(ply);
    return killers?.includes(move) || false;
  }

  /**
   * Obtiene killer moves para un ply
   */
  getKillers(ply: number): string[] {
    return this.killerMoves.get(ply) || [];
  }

  /**
   * Actualiza puntuación de historia
   */
  updateHistory(move: string, depth: number, isGood: boolean): void {
    const current = this.historyScores.get(move) || 0;
    const delta = depth * depth;  // Ponderar por profundidad
    
    if (isGood) {
      this.historyScores.set(move, current + delta);
    } else {
      // Reducir puntuación de movimientos que fallaron
      this.historyScores.set(move, Math.max(0, current - delta / 2));
    }
  }

  /**
   * Obtiene puntuación de historia
   */
  getHistoryScore(move: string): number {
    return this.historyScores.get(move) || 0;
  }

  /**
   * Registra counter move
   */
  setCounterMove(previousMove: string, counterMove: string): void {
    this.counterMoves.set(previousMove, counterMove);
  }

  /**
   * Obtiene counter move
   */
  getCounterMove(previousMove: string): string | null {
    return this.counterMoves.get(previousMove) || null;
  }

  /**
   * Limpia para nueva partida
   */
  clear(): void {
    this.killerMoves.clear();
    this.historyScores.clear();
    this.counterMoves.clear();
  }

  /**
   * Limpia para nueva búsqueda (mantiene historia)
   */
  newSearch(): void {
    this.killerMoves.clear();
    
    // Reducir puntuaciones de historia gradualmente
    for (const [move, score] of this.historyScores) {
      this.historyScores.set(move, Math.floor(score / 2));
    }
  }

  /**
   * Ordena movimientos usando todas las heurísticas
   */
  orderMoves(
    moves: GeneratedMove[],
    ply: number,
    ttMove: string | null,
    previousMove: string | null
  ): GeneratedMove[] {
    return moves.sort((a, b) => {
      // 1. TT move primero
      if (ttMove) {
        if (a.notation === ttMove) return -1;
        if (b.notation === ttMove) return 1;
      }

      // 2. Capturas (ordenadas por MVV-LVA)
      const aIsCapture = a.capturedPieceId !== undefined;
      const bIsCapture = b.capturedPieceId !== undefined;
      if (aIsCapture && !bIsCapture) return -1;
      if (!aIsCapture && bIsCapture) return 1;
      if (aIsCapture && bIsCapture) {
        return this.mvvLva(b) - this.mvvLva(a);
      }

      // 3. Killer moves
      const aIsKiller = this.isKiller(ply, a.notation);
      const bIsKiller = this.isKiller(ply, b.notation);
      if (aIsKiller && !bIsKiller) return -1;
      if (!aIsKiller && bIsKiller) return 1;

      // 4. Counter move
      if (previousMove) {
        const counter = this.getCounterMove(previousMove);
        if (a.notation === counter) return -1;
        if (b.notation === counter) return 1;
      }

      // 5. Historia
      const aHistory = this.getHistoryScore(a.notation);
      const bHistory = this.getHistoryScore(b.notation);
      return bHistory - aHistory;
    });
  }

  /**
   * MVV-LVA (Most Valuable Victim - Least Valuable Attacker)
   */
  private mvvLva(move: GeneratedMove): number {
    const victimValues: Record<string, number> = {
      [PieceType.PAWN]: 1,
      [PieceType.KNIGHT]: 3,
      [PieceType.BISHOP]: 3,
      [PieceType.ROOK]: 5,
      [PieceType.QUEEN]: 9,
      [PieceType.KING]: 100
    };

    // Simplificación: sin información del tipo de pieza capturada,
    // retornamos un valor base si hay captura
    return move.capturedPieceId ? 5 : 0;
  }
}
