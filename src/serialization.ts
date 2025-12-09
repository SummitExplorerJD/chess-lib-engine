/**
 * Módulo de Serialización para el Motor de Ajedrez Cuántico
 * 
 * Soporta los formatos:
 * - PGN (Portable Game Notation) - Ajedrez clásico
 * - FEN (Forsyth-Edwards Notation) - Posiciones
 * - QPGN (Quantum PGN) - Ajedrez cuántico
 * - JSON - Formato completo (clásico + cuántico)
 */

import {
  Color,
  PieceType,
  Position,
  Move,
  QuantumMoveType,
  GameConfig,
  CollapseResult,
  ComplexNumber,
  QuantumStateComponent,
  positionToNotation,
  notationToPosition,
  GameMode,
  QuantumDifficulty,
  DEFAULT_CONFIG,
  CLASSICAL_CONFIG
} from './types';

// ============================================
// INTERFACES PARA EXPORTACIÓN
// ============================================

/** Metadatos de la partida */
export interface GameMetadata {
  event?: string;
  site?: string;
  date?: string;
  round?: string;
  white?: string;
  black?: string;
  result?: string;
  timeControl?: string;
  // Específicos de ajedrez cuántico
  variant?: 'standard' | 'quantum';
  quantumDifficulty?: QuantumDifficulty;
  quantumRules?: string;
}

/** Representación de una pieza para serialización */
export interface SerializedPiece {
  id: string;
  type: PieceType;
  color: Color;
  positions: Position[];
  amplitudes?: ComplexNumber[];
  probabilities?: number[];
  entangledWith?: string[];
  hasMoved?: boolean;
}

/** Movimiento serializado */
export interface SerializedMove {
  moveNumber: number;
  color: Color;
  type: QuantumMoveType;
  notation: string;
  from: Position;
  to: Position | Position[];
  pieceType: PieceType;
  pieceId: string;
  capturedPieceId?: string;
  isCheck?: boolean;
  isCheckmate?: boolean;
  isPromotion?: boolean;
  promotionPiece?: PieceType;
  isEnPassant?: boolean;
  isCastling?: boolean;
  castlingSide?: 'kingside' | 'queenside';
  // Específicos cuánticos
  isQuantum?: boolean;
  probability?: number;
  entangledPieceId?: string;
  collapseResult?: CollapseResult;
  timestamp?: number;
}

/** Estado completo del juego para JSON */
export interface SerializedGame {
  format: 'quantum-chess-json';
  version: '1.0';
  metadata: GameMetadata;
  config: GameConfig;
  initialPosition: string; // FEN
  currentPosition: string; // FEN
  pieces: SerializedPiece[];
  moves: SerializedMove[];
  collapses: CollapseResult[];
  currentTurn: Color;
  moveCount: number;
  halfMoveClock: number;
  gameOver: boolean;
  result?: '1-0' | '0-1' | '1/2-1/2' | '*';
  endReason?: string;
  // Estado cuántico
  quantumState: {
    activeSuperpositons: number;
    activeEntanglements: number;
    totalCollapses: number;
  };
}

// ============================================
// CLASE FEN SERIALIZER
// ============================================

export class FENSerializer {
  private static readonly PIECE_SYMBOLS: Record<PieceType, string> = {
    [PieceType.KING]: 'k',
    [PieceType.QUEEN]: 'q',
    [PieceType.ROOK]: 'r',
    [PieceType.BISHOP]: 'b',
    [PieceType.KNIGHT]: 'n',
    [PieceType.PAWN]: 'p'
  };

  private static readonly SYMBOL_TO_PIECE: Record<string, PieceType> = {
    'k': PieceType.KING,
    'q': PieceType.QUEEN,
    'r': PieceType.ROOK,
    'b': PieceType.BISHOP,
    'n': PieceType.KNIGHT,
    'p': PieceType.PAWN
  };

  /**
   * Genera FEN desde el estado del tablero
   */
  static generate(
    pieces: SerializedPiece[],
    currentTurn: Color,
    castlingRights: { whiteKingside: boolean; whiteQueenside: boolean; blackKingside: boolean; blackQueenside: boolean },
    enPassantTarget: Position | null,
    halfMoveClock: number,
    fullMoveNumber: number
  ): string {
    // 1. Posición de las piezas
    const board: (string | null)[][] = Array(8).fill(null).map(() => Array(8).fill(null));
    
    for (const piece of pieces) {
      // Para piezas en superposición, usar la primera posición (o marcar con ~)
      const pos = piece.positions[0];
      if (pos) {
        const symbol = this.PIECE_SYMBOLS[piece.type];
        const char = piece.color === Color.WHITE ? symbol.toUpperCase() : symbol;
        // Agregar ~ si está en superposición
        board[7 - pos.rank][pos.file] = piece.positions.length > 1 ? `${char}~` : char;
      }
    }

    // Convertir tablero a string FEN
    const rows: string[] = [];
    for (const row of board) {
      let fenRow = '';
      let emptyCount = 0;
      
      for (const cell of row) {
        if (cell === null) {
          emptyCount++;
        } else {
          if (emptyCount > 0) {
            fenRow += emptyCount;
            emptyCount = 0;
          }
          fenRow += cell;
        }
      }
      
      if (emptyCount > 0) {
        fenRow += emptyCount;
      }
      
      rows.push(fenRow);
    }

    const positionStr = rows.join('/');

    // 2. Turno
    const turnStr = currentTurn === Color.WHITE ? 'w' : 'b';

    // 3. Derechos de enroque
    let castlingStr = '';
    if (castlingRights.whiteKingside) castlingStr += 'K';
    if (castlingRights.whiteQueenside) castlingStr += 'Q';
    if (castlingRights.blackKingside) castlingStr += 'k';
    if (castlingRights.blackQueenside) castlingStr += 'q';
    if (castlingStr === '') castlingStr = '-';

    // 4. En passant
    const enPassantStr = enPassantTarget 
      ? positionToNotation(enPassantTarget)
      : '-';

    // 5. Contador de medios movimientos
    const halfMoveStr = halfMoveClock.toString();

    // 6. Número de movimiento completo
    const fullMoveStr = fullMoveNumber.toString();

    return `${positionStr} ${turnStr} ${castlingStr} ${enPassantStr} ${halfMoveStr} ${fullMoveStr}`;
  }

  /**
   * Parsea un FEN string
   */
  static parse(fen: string): {
    pieces: Array<{ type: PieceType; color: Color; position: Position }>;
    currentTurn: Color;
    castlingRights: { whiteKingside: boolean; whiteQueenside: boolean; blackKingside: boolean; blackQueenside: boolean };
    enPassantTarget: Position | null;
    halfMoveClock: number;
    fullMoveNumber: number;
  } {
    const parts = fen.trim().split(' ');
    
    if (parts.length < 4) {
      throw new Error('FEN inválido: formato incompleto');
    }

    // 1. Parsear posición
    const pieces: Array<{ type: PieceType; color: Color; position: Position }> = [];
    const rows = parts[0].split('/');
    
    for (let rankIdx = 0; rankIdx < 8; rankIdx++) {
      const row = rows[rankIdx];
      let fileIdx = 0;
      
      for (const char of row) {
        if (char >= '1' && char <= '8') {
          fileIdx += parseInt(char);
        } else if (char !== '~') { // Ignorar marcador de superposición
          const isWhite = char === char.toUpperCase();
          const pieceType = this.SYMBOL_TO_PIECE[char.toLowerCase()];
          
          if (pieceType) {
            pieces.push({
              type: pieceType,
              color: isWhite ? Color.WHITE : Color.BLACK,
              position: { file: fileIdx, rank: 7 - rankIdx }
            });
          }
          fileIdx++;
        }
      }
    }

    // 2. Turno
    const currentTurn = parts[1] === 'w' ? Color.WHITE : Color.BLACK;

    // 3. Derechos de enroque
    const castlingStr = parts[2] || '-';
    const castlingRights = {
      whiteKingside: castlingStr.includes('K'),
      whiteQueenside: castlingStr.includes('Q'),
      blackKingside: castlingStr.includes('k'),
      blackQueenside: castlingStr.includes('q')
    };

    // 4. En passant
    const enPassantStr = parts[3] || '-';
    const enPassantTarget = enPassantStr !== '-' 
      ? notationToPosition(enPassantStr)
      : null;

    // 5. Contador de medios movimientos
    const halfMoveClock = parts[4] ? parseInt(parts[4]) : 0;

    // 6. Número de movimiento
    const fullMoveNumber = parts[5] ? parseInt(parts[5]) : 1;

    return {
      pieces,
      currentTurn,
      castlingRights,
      enPassantTarget,
      halfMoveClock,
      fullMoveNumber
    };
  }

  /** FEN de la posición inicial estándar */
  static readonly STARTING_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
}

// ============================================
// CLASE PGN SERIALIZER
// ============================================

export class PGNSerializer {
  /**
   * Genera PGN desde los movimientos
   */
  static generate(
    moves: SerializedMove[],
    metadata: GameMetadata,
    result: string = '*'
  ): string {
    const lines: string[] = [];

    // Headers
    lines.push(`[Event "${metadata.event || '?'}"]`);
    lines.push(`[Site "${metadata.site || '?'}"]`);
    lines.push(`[Date "${metadata.date || new Date().toISOString().split('T')[0].replace(/-/g, '.')}"]`);
    lines.push(`[Round "${metadata.round || '?'}"]`);
    lines.push(`[White "${metadata.white || '?'}"]`);
    lines.push(`[Black "${metadata.black || '?'}"]`);
    lines.push(`[Result "${result}"]`);
    
    if (metadata.variant === 'quantum') {
      lines.push(`[Variant "Quantum Chess"]`);
      if (metadata.quantumDifficulty) {
        lines.push(`[QuantumDifficulty "${metadata.quantumDifficulty}"]`);
      }
    }

    lines.push('');

    // Movimientos (solo clásicos para PGN estándar)
    const classicalMoves = moves.filter(m => !m.isQuantum);
    const moveText: string[] = [];
    
    for (let i = 0; i < classicalMoves.length; i += 2) {
      const moveNum = Math.floor(i / 2) + 1;
      const whiteMove = classicalMoves[i];
      const blackMove = classicalMoves[i + 1];

      let line = `${moveNum}. ${whiteMove.notation}`;
      if (blackMove) {
        line += ` ${blackMove.notation}`;
      }
      moveText.push(line);
    }

    // Wrap lines at ~80 characters
    let currentLine = '';
    for (const move of moveText) {
      if (currentLine.length + move.length + 1 > 80) {
        lines.push(currentLine.trim());
        currentLine = move + ' ';
      } else {
        currentLine += move + ' ';
      }
    }
    if (currentLine.trim()) {
      lines.push(currentLine.trim() + ' ' + result);
    } else if (moveText.length === 0) {
      lines.push(result);
    }

    return lines.join('\n');
  }

  /**
   * Parsea un PGN string
   */
  static parse(pgn: string): {
    metadata: GameMetadata;
    moves: string[];
    result: string;
  } {
    const lines = pgn.split('\n');
    const metadata: GameMetadata = {};
    let movesText = '';
    let inMoves = false;

    for (const line of lines) {
      const trimmed = line.trim();
      
      if (trimmed.startsWith('[')) {
        // Header
        const match = trimmed.match(/\[(\w+)\s+"(.*)"\]/);
        if (match) {
          const [, key, value] = match;
          switch (key.toLowerCase()) {
            case 'event': metadata.event = value; break;
            case 'site': metadata.site = value; break;
            case 'date': metadata.date = value; break;
            case 'round': metadata.round = value; break;
            case 'white': metadata.white = value; break;
            case 'black': metadata.black = value; break;
            case 'result': metadata.result = value; break;
            case 'variant': 
              metadata.variant = value.toLowerCase().includes('quantum') ? 'quantum' : 'standard';
              break;
            case 'quantumdifficulty':
              metadata.quantumDifficulty = value as QuantumDifficulty;
              break;
          }
        }
      } else if (trimmed.length > 0) {
        inMoves = true;
        movesText += ' ' + trimmed;
      }
    }

    // Parsear movimientos
    const moves: string[] = [];
    // Remover números de movimiento y resultado
    const cleanedMoves = movesText
      .replace(/\d+\./g, '')
      .replace(/1-0|0-1|1\/2-1\/2|\*/g, '')
      .replace(/\{[^}]*\}/g, '') // Remover comentarios
      .replace(/\([^)]*\)/g, '') // Remover variantes
      .trim();
    
    const moveTokens = cleanedMoves.split(/\s+/).filter(m => m.length > 0);
    moves.push(...moveTokens);

    // Extraer resultado
    const resultMatch = movesText.match(/(1-0|0-1|1\/2-1\/2|\*)$/);
    const result = resultMatch ? resultMatch[1] : '*';

    return { metadata, moves, result };
  }
}

// ============================================
// CLASE QPGN SERIALIZER (Quantum PGN)
// ============================================

export class QPGNSerializer {
  /**
   * Notación cuántica:
   * - SPLIT: e2^e3/e4 (pieza en e2 se divide a e3 y e4)
   * - MERGE: e3+e4>e4 (estados en e3 y e4 se fusionan en e4)
   * - ENTANGLE: Nb1~Ng8 (caballo b1 entrelazado con caballo g8)
   * - MEASURE: ?e4 (medir/colapsar pieza en e4)
   * - QUANTUM_CAPTURE: Qxe5? (captura con incertidumbre)
   */
  static generate(
    moves: SerializedMove[],
    metadata: GameMetadata,
    result: string = '*'
  ): string {
    const lines: string[] = [];

    // Headers (incluir todos los de PGN + específicos cuánticos)
    lines.push(`[Event "${metadata.event || '?'}"]`);
    lines.push(`[Site "${metadata.site || '?'}"]`);
    lines.push(`[Date "${metadata.date || new Date().toISOString().split('T')[0].replace(/-/g, '.')}"]`);
    lines.push(`[Round "${metadata.round || '?'}"]`);
    lines.push(`[White "${metadata.white || '?'}"]`);
    lines.push(`[Black "${metadata.black || '?'}"]`);
    lines.push(`[Result "${result}"]`);
    lines.push(`[Variant "Quantum Chess"]`);
    lines.push(`[QuantumDifficulty "${metadata.quantumDifficulty || 'intermediate'}"]`);
    
    lines.push('');

    // Movimientos con notación cuántica
    const moveText: string[] = [];
    let moveNum = 1;
    let isWhiteTurn = true;

    for (const move of moves) {
      let notation = move.notation;

      // Añadir anotaciones de probabilidad si es cuántico
      if (move.isQuantum && move.probability !== undefined && move.probability < 1) {
        notation += `{p=${(move.probability * 100).toFixed(0)}%}`;
      }

      // Añadir resultado de colapso si existe
      if (move.collapseResult) {
        const collapsedPos = positionToNotation(move.collapseResult.collapsedPosition);
        notation += `{→${collapsedPos}}`;
      }

      if (isWhiteTurn) {
        moveText.push(`${moveNum}. ${notation}`);
      } else {
        moveText[moveText.length - 1] += ` ${notation}`;
        moveNum++;
      }
      
      isWhiteTurn = !isWhiteTurn;
    }

    // Wrap lines
    let currentLine = '';
    for (const move of moveText) {
      if (currentLine.length + move.length + 1 > 80) {
        lines.push(currentLine.trim());
        currentLine = move + ' ';
      } else {
        currentLine += move + ' ';
      }
    }
    if (currentLine.trim()) {
      lines.push(currentLine.trim() + ' ' + result);
    } else if (moveText.length === 0) {
      lines.push(result);
    }

    return lines.join('\n');
  }

  /**
   * Parsea QPGN - extiende el parser de PGN
   */
  static parse(qpgn: string): {
    metadata: GameMetadata;
    moves: Array<{ notation: string; probability?: number; collapsePosition?: string }>;
    result: string;
  } {
    const base = PGNSerializer.parse(qpgn);
    
    const moves: Array<{ notation: string; probability?: number; collapsePosition?: string }> = [];
    
    for (const moveStr of base.moves) {
      let notation = moveStr;
      let probability: number | undefined;
      let collapsePosition: string | undefined;

      // Extraer probabilidad {p=XX%}
      const probMatch = notation.match(/\{p=(\d+)%\}/);
      if (probMatch) {
        probability = parseInt(probMatch[1]) / 100;
        notation = notation.replace(probMatch[0], '');
      }

      // Extraer posición de colapso {→XX}
      const collapseMatch = notation.match(/\{→([a-h][1-8])\}/);
      if (collapseMatch) {
        collapsePosition = collapseMatch[1];
        notation = notation.replace(collapseMatch[0], '');
      }

      moves.push({ notation, probability, collapsePosition });
    }

    return {
      metadata: { ...base.metadata, variant: 'quantum' },
      moves,
      result: base.result
    };
  }
}

// ============================================
// CLASE JSON SERIALIZER
// ============================================

export class JSONSerializer {
  /**
   * Genera JSON completo del juego
   * Funciona para ajedrez clásico y cuántico
   */
  static generate(game: SerializedGame): string {
    return JSON.stringify(game, null, 2);
  }

  /**
   * Genera JSON compacto (sin formato)
   */
  static generateCompact(game: SerializedGame): string {
    return JSON.stringify(game);
  }

  /**
   * Parsea JSON a SerializedGame
   */
  static parse(json: string): SerializedGame {
    const parsed = JSON.parse(json);
    
    // Validar formato
    if (parsed.format !== 'quantum-chess-json') {
      throw new Error('Formato JSON no reconocido. Se esperaba "quantum-chess-json"');
    }

    // Validar versión
    if (!parsed.version || !parsed.version.startsWith('1.')) {
      console.warn('Versión de formato no reconocida, intentando parsear de todas formas');
    }

    return parsed as SerializedGame;
  }

  /**
   * Crea un SerializedGame vacío con valores por defecto
   */
  static createEmpty(config: GameConfig = DEFAULT_CONFIG, metadata: GameMetadata = {}): SerializedGame {
    const isQuantum = config.quantumDifficulty !== QuantumDifficulty.CLASSICAL;
    
    return {
      format: 'quantum-chess-json',
      version: '1.0',
      metadata: {
        ...metadata,
        variant: isQuantum ? 'quantum' : 'standard',
        quantumDifficulty: config.quantumDifficulty,
        date: metadata.date || new Date().toISOString().split('T')[0]
      },
      config,
      initialPosition: FENSerializer.STARTING_FEN,
      currentPosition: FENSerializer.STARTING_FEN,
      pieces: [],
      moves: [],
      collapses: [],
      currentTurn: Color.WHITE,
      moveCount: 0,
      halfMoveClock: 0,
      gameOver: false,
      result: '*',
      quantumState: {
        activeSuperpositons: 0,
        activeEntanglements: 0,
        totalCollapses: 0
      }
    };
  }

  /**
   * Valida que un objeto sea un SerializedGame válido
   */
  static validate(obj: unknown): { valid: boolean; errors: string[] } {
    const errors: string[] = [];

    if (!obj || typeof obj !== 'object') {
      return { valid: false, errors: ['El objeto no es válido'] };
    }

    const game = obj as Partial<SerializedGame>;

    if (game.format !== 'quantum-chess-json') {
      errors.push('Campo "format" debe ser "quantum-chess-json"');
    }

    if (!game.version) {
      errors.push('Campo "version" es requerido');
    }

    if (!game.metadata || typeof game.metadata !== 'object') {
      errors.push('Campo "metadata" es requerido y debe ser un objeto');
    }

    if (!game.config || typeof game.config !== 'object') {
      errors.push('Campo "config" es requerido y debe ser un objeto');
    }

    if (!Array.isArray(game.moves)) {
      errors.push('Campo "moves" debe ser un array');
    }

    if (!Array.isArray(game.pieces)) {
      errors.push('Campo "pieces" debe ser un array');
    }

    if (!game.currentTurn || ![Color.WHITE, Color.BLACK].includes(game.currentTurn)) {
      errors.push('Campo "currentTurn" debe ser "white" o "black"');
    }

    return { valid: errors.length === 0, errors };
  }
}

// ============================================
// CLASE PRINCIPAL: GameSerializer
// ============================================

export type ExportFormat = 'pgn' | 'fen' | 'qpgn' | 'json';

export class GameSerializer {
  /**
   * Exporta el juego al formato especificado
   */
  static export(
    game: SerializedGame,
    format: ExportFormat
  ): string {
    switch (format) {
      case 'fen':
        return game.currentPosition;
      
      case 'pgn':
        return PGNSerializer.generate(
          game.moves,
          game.metadata,
          game.result || '*'
        );
      
      case 'qpgn':
        return QPGNSerializer.generate(
          game.moves,
          game.metadata,
          game.result || '*'
        );
      
      case 'json':
        return JSONSerializer.generate(game);
      
      default:
        throw new Error(`Formato no soportado: ${format}`);
    }
  }

  /**
   * Importa desde el formato especificado
   */
  static import(
    data: string,
    format: ExportFormat,
    config?: Partial<GameConfig>
  ): SerializedGame | { fen: ReturnType<typeof FENSerializer.parse> } | { pgn: ReturnType<typeof PGNSerializer.parse> } | { qpgn: ReturnType<typeof QPGNSerializer.parse> } {
    switch (format) {
      case 'fen':
        return { fen: FENSerializer.parse(data) };
      
      case 'pgn':
        return { pgn: PGNSerializer.parse(data) };
      
      case 'qpgn':
        return { qpgn: QPGNSerializer.parse(data) };
      
      case 'json':
        return JSONSerializer.parse(data);
      
      default:
        throw new Error(`Formato no soportado: ${format}`);
    }
  }

  /**
   * Detecta automáticamente el formato de un string
   */
  static detectFormat(data: string): ExportFormat | null {
    const trimmed = data.trim();

    // JSON
    if (trimmed.startsWith('{') && trimmed.includes('"quantum-chess-json"')) {
      return 'json';
    }

    // PGN/QPGN (tienen headers con corchetes)
    if (trimmed.startsWith('[')) {
      // Verificar si es QPGN (tiene Variant "Quantum Chess")
      if (trimmed.includes('Variant "Quantum Chess"') || trimmed.includes('QuantumDifficulty')) {
        return 'qpgn';
      }
      return 'pgn';
    }

    // FEN (posición de tablero con espacios)
    if (/^[rnbqkpRNBQKP1-8\/~]+\s+[wb]\s+[KQkq-]+/.test(trimmed)) {
      return 'fen';
    }

    return null;
  }

  /**
   * Importa detectando automáticamente el formato
   */
  static autoImport(data: string): {
    format: ExportFormat;
    data: ReturnType<typeof GameSerializer.import>;
  } {
    const format = this.detectFormat(data);
    
    if (!format) {
      throw new Error('No se pudo detectar el formato del archivo');
    }

    return {
      format,
      data: this.import(data, format)
    };
  }

  /**
   * Convierte entre formatos
   */
  static convert(
    data: string,
    fromFormat: ExportFormat,
    toFormat: ExportFormat,
    config?: GameConfig
  ): string {
    // Si es JSON, podemos convertir a cualquier formato
    if (fromFormat === 'json') {
      const game = JSONSerializer.parse(data);
      return this.export(game, toFormat);
    }

    // Para otros formatos, necesitamos crear un SerializedGame primero
    // Esto requeriría más contexto del juego
    throw new Error(
      `Conversión directa de ${fromFormat} a ${toFormat} no soportada. ` +
      `Usa JSON como formato intermedio.`
    );
  }
}

// ============================================
// UTILIDADES
// ============================================

/**
 * Genera notación para movimiento cuántico
 */
export function generateQuantumNotation(move: Move, pieceSymbol: string): string {
  const from = positionToNotation(move.from);
  
  switch (move.type) {
    case QuantumMoveType.SPLIT:
      if (Array.isArray(move.to)) {
        const targets = move.to.map(p => positionToNotation(p)).join('/');
        return `${from}^${targets}`;
      }
      break;
    
    case QuantumMoveType.MERGE:
      if (Array.isArray(move.to)) {
        const sources = move.to.map(p => positionToNotation(p)).join('+');
        return `${sources}>${from}`;
      }
      break;
    
    case QuantumMoveType.ENTANGLE:
      const target = Array.isArray(move.to) ? move.to[0] : move.to;
      return `${pieceSymbol}${from}~${positionToNotation(target)}`;
    
    case QuantumMoveType.MEASURE:
      return `?${from}`;
    
    case QuantumMoveType.QUANTUM_CAPTURE:
      const capTarget = Array.isArray(move.to) ? move.to[0] : move.to;
      return `${pieceSymbol}x${positionToNotation(capTarget)}?`;
  }

  // Movimiento clásico
  const to = Array.isArray(move.to) ? move.to[0] : move.to;
  return `${pieceSymbol}${positionToNotation(to)}`;
}

/**
 * Extensiones de archivo para cada formato
 */
export const FORMAT_EXTENSIONS: Record<ExportFormat, string> = {
  pgn: '.pgn',
  fen: '.fen',
  qpgn: '.qpgn',
  json: '.chess.json'
};

/**
 * MIME types para cada formato
 */
export const FORMAT_MIME_TYPES: Record<ExportFormat, string> = {
  pgn: 'application/x-chess-pgn',
  fen: 'text/plain',
  qpgn: 'application/x-quantum-chess-pgn',
  json: 'application/json'
};
