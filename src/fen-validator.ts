/**
 * Sistema de Validación de FEN
 * 
 * Valida notación FEN completa con mensajes de error detallados
 */

import { Color, PieceType, Position, notationToPosition } from './types';

// ============================================
// INTERFACES
// ============================================

export interface FENValidationResult {
  valid: boolean;
  errors: FENValidationError[];
  warnings: FENValidationWarning[];
  normalizedFEN?: string;
  details?: FENDetails;
}

export interface FENValidationError {
  type: FENErrorType;
  message: string;
  position?: string;
  field?: string;
}

export interface FENValidationWarning {
  type: FENWarningType;
  message: string;
}

export interface FENDetails {
  pieces: PieceCount;
  boardValid: boolean;
  turnValid: boolean;
  castlingValid: boolean;
  enPassantValid: boolean;
  halfmoveValid: boolean;
  fullmoveValid: boolean;
  legalPosition: boolean;
}

export interface PieceCount {
  white: { [key in PieceType]?: number };
  black: { [key in PieceType]?: number };
  total: number;
}

export enum FENErrorType {
  INVALID_FORMAT = 'invalid_format',
  INVALID_PIECE_PLACEMENT = 'invalid_piece_placement',
  INVALID_TURN = 'invalid_turn',
  INVALID_CASTLING = 'invalid_castling',
  INVALID_EN_PASSANT = 'invalid_en_passant',
  INVALID_HALFMOVE = 'invalid_halfmove',
  INVALID_FULLMOVE = 'invalid_fullmove',
  MISSING_KING = 'missing_king',
  MULTIPLE_KINGS = 'multiple_kings',
  INVALID_PAWN_RANK = 'invalid_pawn_rank',
  KINGS_ADJACENT = 'kings_adjacent',
  BOTH_IN_CHECK = 'both_in_check',
  INVALID_CASTLING_STATE = 'invalid_castling_state'
}

export enum FENWarningType {
  TOO_MANY_PIECES = 'too_many_pieces',
  TOO_MANY_PAWNS = 'too_many_pawns',
  TOO_MANY_PROMOTIONS = 'too_many_promotions',
  UNUSUAL_MATERIAL = 'unusual_material',
  HIGH_HALFMOVE = 'high_halfmove',
  IMPOSSIBLE_EN_PASSANT = 'impossible_en_passant'
}

// ============================================
// CLASE: FENValidator
// ============================================

export class FENValidator {
  private static readonly PIECE_CHARS = 'pnbrqkPNBRQK';
  private static readonly VALID_RANKS = '12345678';
  private static readonly STARTING_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

  /**
   * Valida una cadena FEN completa
   */
  static validate(fen: string): FENValidationResult {
    const result: FENValidationResult = {
      valid: true,
      errors: [],
      warnings: []
    };

    // Normalizar espacios
    const normalizedFEN = fen.trim().replace(/\s+/g, ' ');
    const parts = normalizedFEN.split(' ');

    // Verificar número de campos
    if (parts.length < 4 || parts.length > 6) {
      result.errors.push({
        type: FENErrorType.INVALID_FORMAT,
        message: `FEN debe tener 4-6 campos, encontrados: ${parts.length}`
      });
      result.valid = false;
      return result;
    }

    // Agregar campos faltantes con valores por defecto
    while (parts.length < 6) {
      if (parts.length === 4) parts.push('0');  // halfmove
      else if (parts.length === 5) parts.push('1');  // fullmove
    }

    // Validar cada campo
    const pieceResult = this.validatePiecePlacement(parts[0]);
    const turnResult = this.validateTurn(parts[1]);
    const castlingResult = this.validateCastling(parts[2], parts[0]);
    const enPassantResult = this.validateEnPassant(parts[3], parts[1], parts[0]);
    const halfmoveResult = this.validateHalfmove(parts[4]);
    const fullmoveResult = this.validateFullmove(parts[5]);

    // Agregar errores
    result.errors.push(...pieceResult.errors);
    result.errors.push(...turnResult.errors);
    result.errors.push(...castlingResult.errors);
    result.errors.push(...enPassantResult.errors);
    result.errors.push(...halfmoveResult.errors);
    result.errors.push(...fullmoveResult.errors);

    // Agregar advertencias
    result.warnings.push(...pieceResult.warnings);
    result.warnings.push(...castlingResult.warnings);
    result.warnings.push(...enPassantResult.warnings);
    result.warnings.push(...halfmoveResult.warnings);

    // Validaciones legales adicionales
    if (pieceResult.board) {
      const legalityErrors = this.validatePositionLegality(pieceResult.board, parts[1]);
      result.errors.push(...legalityErrors);
    }

    // Determinar si es válido
    result.valid = result.errors.length === 0;

    // Generar FEN normalizado si es válido
    if (result.valid) {
      result.normalizedFEN = parts.join(' ');
    }

    // Detalles
    result.details = {
      pieces: pieceResult.pieceCount || { white: {}, black: {}, total: 0 },
      boardValid: pieceResult.errors.length === 0,
      turnValid: turnResult.errors.length === 0,
      castlingValid: castlingResult.errors.length === 0,
      enPassantValid: enPassantResult.errors.length === 0,
      halfmoveValid: halfmoveResult.errors.length === 0,
      fullmoveValid: fullmoveResult.errors.length === 0,
      legalPosition: result.errors.length === 0
    };

    return result;
  }

  /**
   * Valida la colocación de piezas
   */
  private static validatePiecePlacement(placement: string): {
    errors: FENValidationError[];
    warnings: FENValidationWarning[];
    board?: string[][];
    pieceCount?: PieceCount;
  } {
    const errors: FENValidationError[] = [];
    const warnings: FENValidationWarning[] = [];
    const board: string[][] = [];
    const pieceCount: PieceCount = {
      white: {},
      black: {},
      total: 0
    };

    const ranks = placement.split('/');

    // Debe haber 8 filas
    if (ranks.length !== 8) {
      errors.push({
        type: FENErrorType.INVALID_PIECE_PLACEMENT,
        message: `Debe haber 8 filas, encontradas: ${ranks.length}`,
        field: 'piece_placement'
      });
      return { errors, warnings };
    }

    // Validar cada fila
    for (let rankIdx = 0; rankIdx < 8; rankIdx++) {
      const rank = ranks[rankIdx];
      const boardRank: string[] = [];
      let fileCount = 0;

      for (const char of rank) {
        if (this.PIECE_CHARS.includes(char)) {
          // Es una pieza
          boardRank.push(char);
          fileCount++;

          // Contar pieza
          const color = char === char.toUpperCase() ? 'white' : 'black';
          const type = char.toUpperCase() as PieceType;
          pieceCount[color][type] = (pieceCount[color][type] || 0) + 1;
          pieceCount.total++;

          // Verificar peones en primera/última fila
          if (char.toLowerCase() === 'p' && (rankIdx === 0 || rankIdx === 7)) {
            errors.push({
              type: FENErrorType.INVALID_PAWN_RANK,
              message: `Peón en fila ${rankIdx === 0 ? '8' : '1'} (posición ilegal)`,
              position: `fila ${8 - rankIdx}`
            });
          }
        } else if (this.VALID_RANKS.includes(char)) {
          // Es un número de casillas vacías
          const emptyCount = parseInt(char);
          for (let i = 0; i < emptyCount; i++) {
            boardRank.push('');
          }
          fileCount += emptyCount;
        } else {
          errors.push({
            type: FENErrorType.INVALID_PIECE_PLACEMENT,
            message: `Carácter inválido '${char}' en fila ${8 - rankIdx}`,
            field: 'piece_placement'
          });
        }
      }

      // Verificar que hay 8 columnas
      if (fileCount !== 8) {
        errors.push({
          type: FENErrorType.INVALID_PIECE_PLACEMENT,
          message: `Fila ${8 - rankIdx} tiene ${fileCount} casillas, debe tener 8`,
          field: 'piece_placement'
        });
      }

      board.push(boardRank);
    }

    // Verificar reyes
    if ((pieceCount.white[PieceType.KING] || 0) !== 1) {
      errors.push({
        type: pieceCount.white[PieceType.KING] === 0 
          ? FENErrorType.MISSING_KING 
          : FENErrorType.MULTIPLE_KINGS,
        message: `Blancas tienen ${pieceCount.white[PieceType.KING] || 0} reyes, debe ser 1`
      });
    }
    if ((pieceCount.black[PieceType.KING] || 0) !== 1) {
      errors.push({
        type: pieceCount.black[PieceType.KING] === 0 
          ? FENErrorType.MISSING_KING 
          : FENErrorType.MULTIPLE_KINGS,
        message: `Negras tienen ${pieceCount.black[PieceType.KING] || 0} reyes, debe ser 1`
      });
    }

    // Advertencias sobre cantidad de piezas
    const whitePawns = pieceCount.white[PieceType.PAWN] || 0;
    const blackPawns = pieceCount.black[PieceType.PAWN] || 0;
    
    if (whitePawns > 8) {
      warnings.push({
        type: FENWarningType.TOO_MANY_PAWNS,
        message: `Blancas tienen ${whitePawns} peones (máximo normal: 8)`
      });
    }
    if (blackPawns > 8) {
      warnings.push({
        type: FENWarningType.TOO_MANY_PAWNS,
        message: `Negras tienen ${blackPawns} peones (máximo normal: 8)`
      });
    }

    // Verificar promociones excesivas
    const whiteQueens = pieceCount.white[PieceType.QUEEN] || 0;
    const blackQueens = pieceCount.black[PieceType.QUEEN] || 0;
    
    if (whiteQueens > 1 + (8 - whitePawns)) {
      warnings.push({
        type: FENWarningType.TOO_MANY_PROMOTIONS,
        message: `Blancas tienen ${whiteQueens} damas (posiblemente demasiadas promociones)`
      });
    }
    if (blackQueens > 1 + (8 - blackPawns)) {
      warnings.push({
        type: FENWarningType.TOO_MANY_PROMOTIONS,
        message: `Negras tienen ${blackQueens} damas (posiblemente demasiadas promociones)`
      });
    }

    return { errors, warnings, board, pieceCount };
  }

  /**
   * Valida el campo de turno
   */
  private static validateTurn(turn: string): {
    errors: FENValidationError[];
    warnings: FENValidationWarning[];
  } {
    const errors: FENValidationError[] = [];
    const warnings: FENValidationWarning[] = [];

    if (turn !== 'w' && turn !== 'b') {
      errors.push({
        type: FENErrorType.INVALID_TURN,
        message: `Turno inválido '${turn}', debe ser 'w' o 'b'`,
        field: 'turn'
      });
    }

    return { errors, warnings };
  }

  /**
   * Valida derechos de enroque
   */
  private static validateCastling(castling: string, placement: string): {
    errors: FENValidationError[];
    warnings: FENValidationWarning[];
  } {
    const errors: FENValidationError[] = [];
    const warnings: FENValidationWarning[] = [];

    if (castling === '-') {
      return { errors, warnings };
    }

    // Verificar caracteres válidos
    const validChars = 'KQkq';
    for (const char of castling) {
      if (!validChars.includes(char)) {
        errors.push({
          type: FENErrorType.INVALID_CASTLING,
          message: `Carácter de enroque inválido '${char}'`,
          field: 'castling'
        });
      }
    }

    // Verificar duplicados
    const seen = new Set<string>();
    for (const char of castling) {
      if (seen.has(char)) {
        errors.push({
          type: FENErrorType.INVALID_CASTLING,
          message: `Derecho de enroque duplicado '${char}'`,
          field: 'castling'
        });
      }
      seen.add(char);
    }

    // Verificar consistencia con posición
    const ranks = placement.split('/');
    const rank1 = ranks[7];  // Fila 1 (blancas)
    const rank8 = ranks[0];  // Fila 8 (negras)

    // Verificar rey y torres en posición inicial
    if (castling.includes('K') || castling.includes('Q')) {
      // Rey blanco debe estar en e1
      if (!rank1.includes('K') || rank1.indexOf('K') !== rank1.lastIndexOf('K')) {
        // Hay 0 o más de 1 rey en la fila - verificar posición
        const pieces = this.expandRank(rank1);
        if (pieces[4] !== 'K') {
          warnings.push({
            type: FENWarningType.UNUSUAL_MATERIAL,
            message: 'Enroque blanco declarado pero rey no está en e1'
          });
        }
      }
      
      if (castling.includes('K')) {
        const pieces = this.expandRank(rank1);
        if (pieces[7] !== 'R') {
          errors.push({
            type: FENErrorType.INVALID_CASTLING_STATE,
            message: 'O-O blanco pero no hay torre en h1',
            field: 'castling'
          });
        }
      }
      
      if (castling.includes('Q')) {
        const pieces = this.expandRank(rank1);
        if (pieces[0] !== 'R') {
          errors.push({
            type: FENErrorType.INVALID_CASTLING_STATE,
            message: 'O-O-O blanco pero no hay torre en a1',
            field: 'castling'
          });
        }
      }
    }

    if (castling.includes('k') || castling.includes('q')) {
      if (castling.includes('k')) {
        const pieces = this.expandRank(rank8);
        if (pieces[7] !== 'r') {
          errors.push({
            type: FENErrorType.INVALID_CASTLING_STATE,
            message: 'O-O negro pero no hay torre en h8',
            field: 'castling'
          });
        }
      }
      
      if (castling.includes('q')) {
        const pieces = this.expandRank(rank8);
        if (pieces[0] !== 'r') {
          errors.push({
            type: FENErrorType.INVALID_CASTLING_STATE,
            message: 'O-O-O negro pero no hay torre en a8',
            field: 'castling'
          });
        }
      }
    }

    return { errors, warnings };
  }

  /**
   * Expande una fila FEN a 8 caracteres
   */
  private static expandRank(rank: string): string[] {
    const result: string[] = [];
    for (const char of rank) {
      if (this.PIECE_CHARS.includes(char)) {
        result.push(char);
      } else if (this.VALID_RANKS.includes(char)) {
        const count = parseInt(char);
        for (let i = 0; i < count; i++) {
          result.push('');
        }
      }
    }
    return result;
  }

  /**
   * Valida casilla de en passant
   */
  private static validateEnPassant(ep: string, turn: string, placement: string): {
    errors: FENValidationError[];
    warnings: FENValidationWarning[];
  } {
    const errors: FENValidationError[] = [];
    const warnings: FENValidationWarning[] = [];

    if (ep === '-') {
      return { errors, warnings };
    }

    // Verificar formato de casilla
    if (!/^[a-h][36]$/.test(ep)) {
      errors.push({
        type: FENErrorType.INVALID_EN_PASSANT,
        message: `Casilla de en passant inválida '${ep}'`,
        field: 'en_passant'
      });
      return { errors, warnings };
    }

    // Verificar fila correcta según turno
    const epRank = ep[1];
    if (turn === 'w' && epRank !== '6') {
      errors.push({
        type: FENErrorType.INVALID_EN_PASSANT,
        message: `Con turno blanco, en passant debe estar en fila 6`,
        field: 'en_passant'
      });
    }
    if (turn === 'b' && epRank !== '3') {
      errors.push({
        type: FENErrorType.INVALID_EN_PASSANT,
        message: `Con turno negro, en passant debe estar en fila 3`,
        field: 'en_passant'
      });
    }

    // Verificar que hay un peón que pudo haber avanzado dos casillas
    const file = ep.charCodeAt(0) - 97;  // 'a' = 0
    const ranks = placement.split('/');
    
    if (turn === 'w') {
      // Debe haber peón negro en la fila 5 (índice 3 en el array)
      const rank5 = this.expandRank(ranks[3]);
      if (rank5[file] !== 'p') {
        warnings.push({
          type: FENWarningType.IMPOSSIBLE_EN_PASSANT,
          message: `No hay peón negro en ${String.fromCharCode(97 + file)}5 para justificar en passant`
        });
      }
    } else {
      // Debe haber peón blanco en la fila 4 (índice 4 en el array)
      const rank4 = this.expandRank(ranks[4]);
      if (rank4[file] !== 'P') {
        warnings.push({
          type: FENWarningType.IMPOSSIBLE_EN_PASSANT,
          message: `No hay peón blanco en ${String.fromCharCode(97 + file)}4 para justificar en passant`
        });
      }
    }

    return { errors, warnings };
  }

  /**
   * Valida contador de medio movimiento
   */
  private static validateHalfmove(halfmove: string): {
    errors: FENValidationError[];
    warnings: FENValidationWarning[];
  } {
    const errors: FENValidationError[] = [];
    const warnings: FENValidationWarning[] = [];

    const num = parseInt(halfmove);
    
    if (isNaN(num) || num < 0 || !Number.isInteger(num)) {
      errors.push({
        type: FENErrorType.INVALID_HALFMOVE,
        message: `Contador de medio movimiento inválido '${halfmove}'`,
        field: 'halfmove'
      });
    } else if (num >= 100) {
      warnings.push({
        type: FENWarningType.HIGH_HALFMOVE,
        message: `Contador de medio movimiento muy alto (${num}), regla de 50 movimientos aplica a 100`
      });
    }

    return { errors, warnings };
  }

  /**
   * Valida número de movimiento completo
   */
  private static validateFullmove(fullmove: string): {
    errors: FENValidationError[];
    warnings: FENValidationWarning[];
  } {
    const errors: FENValidationError[] = [];
    const warnings: FENValidationWarning[] = [];

    const num = parseInt(fullmove);
    
    if (isNaN(num) || num < 1 || !Number.isInteger(num)) {
      errors.push({
        type: FENErrorType.INVALID_FULLMOVE,
        message: `Número de movimiento inválido '${fullmove}'`,
        field: 'fullmove'
      });
    }

    return { errors, warnings };
  }

  /**
   * Valida legalidad de la posición
   */
  private static validatePositionLegality(board: string[][], turn: string): FENValidationError[] {
    const errors: FENValidationError[] = [];

    // Encontrar posiciones de los reyes
    let whiteKingPos: Position | null = null;
    let blackKingPos: Position | null = null;

    for (let rank = 0; rank < 8; rank++) {
      for (let file = 0; file < 8; file++) {
        if (board[rank][file] === 'K') {
          whiteKingPos = { file, rank: 7 - rank };
        }
        if (board[rank][file] === 'k') {
          blackKingPos = { file, rank: 7 - rank };
        }
      }
    }

    // Verificar reyes adyacentes
    if (whiteKingPos && blackKingPos) {
      const fileDiff = Math.abs(whiteKingPos.file - blackKingPos.file);
      const rankDiff = Math.abs(whiteKingPos.rank - blackKingPos.rank);
      
      if (fileDiff <= 1 && rankDiff <= 1) {
        errors.push({
          type: FENErrorType.KINGS_ADJACENT,
          message: 'Los reyes están adyacentes (posición ilegal)'
        });
      }
    }

    // Verificar que el jugador que NO tiene el turno no esté en jaque
    // (porque eso significaría que el último movimiento fue ilegal)
    const opponentColor = turn === 'w' ? Color.BLACK : Color.WHITE;
    const opponentKingPos = turn === 'w' ? blackKingPos : whiteKingPos;
    
    if (opponentKingPos && this.isSquareAttacked(board, opponentKingPos, opponentColor)) {
      errors.push({
        type: FENErrorType.BOTH_IN_CHECK,
        message: `El ${opponentColor === Color.WHITE ? 'blanco' : 'negro'} está en jaque pero no tiene el turno (posición ilegal)`
      });
    }

    return errors;
  }

  /**
   * Verifica si una casilla está atacada
   */
  private static isSquareAttacked(board: string[][], pos: Position, byColor: Color): boolean {
    const attackerIsWhite = byColor === Color.WHITE;
    
    for (let rank = 0; rank < 8; rank++) {
      for (let file = 0; file < 8; file++) {
        const piece = board[7 - rank][file];
        if (!piece) continue;
        
        const pieceIsWhite = piece === piece.toUpperCase();
        if (pieceIsWhite !== attackerIsWhite) continue;
        
        const from: Position = { file, rank };
        if (this.canPieceAttack(board, from, pos, piece)) {
          return true;
        }
      }
    }
    
    return false;
  }

  /**
   * Verifica si una pieza puede atacar una casilla
   */
  private static canPieceAttack(board: string[][], from: Position, to: Position, piece: string): boolean {
    const df = to.file - from.file;
    const dr = to.rank - from.rank;
    const absDF = Math.abs(df);
    const absDR = Math.abs(dr);
    const pieceType = piece.toLowerCase();

    switch (pieceType) {
      case 'p':
        const direction = piece === 'P' ? 1 : -1;
        return absDF === 1 && dr === direction;
      
      case 'n':
        return (absDF === 2 && absDR === 1) || (absDF === 1 && absDR === 2);
      
      case 'b':
        if (absDF !== absDR || absDF === 0) return false;
        return !this.isPathBlocked(board, from, to);
      
      case 'r':
        if (df !== 0 && dr !== 0) return false;
        return !this.isPathBlocked(board, from, to);
      
      case 'q':
        if (df !== 0 && dr !== 0 && absDF !== absDR) return false;
        return !this.isPathBlocked(board, from, to);
      
      case 'k':
        return absDF <= 1 && absDR <= 1;
      
      default:
        return false;
    }
  }

  /**
   * Verifica si el camino está bloqueado
   */
  private static isPathBlocked(board: string[][], from: Position, to: Position): boolean {
    const df = Math.sign(to.file - from.file);
    const dr = Math.sign(to.rank - from.rank);
    
    let currentFile = from.file + df;
    let currentRank = from.rank + dr;
    
    while (currentFile !== to.file || currentRank !== to.rank) {
      if (board[7 - currentRank][currentFile]) return true;
      currentFile += df;
      currentRank += dr;
    }
    
    return false;
  }

  /**
   * Genera un FEN válido a partir de una posición parcial
   */
  static generateFEN(options: {
    placement: string;
    turn?: 'w' | 'b';
    castling?: string;
    enPassant?: string;
    halfmove?: number;
    fullmove?: number;
  }): string {
    return [
      options.placement,
      options.turn || 'w',
      options.castling || '-',
      options.enPassant || '-',
      options.halfmove?.toString() || '0',
      options.fullmove?.toString() || '1'
    ].join(' ');
  }

  /**
   * Valida y retorna mensaje amigable
   */
  static validateWithMessage(fen: string): { valid: boolean; message: string } {
    const result = this.validate(fen);
    
    if (result.valid) {
      return {
        valid: true,
        message: 'FEN válido' + (result.warnings.length > 0 
          ? ` (${result.warnings.length} advertencia${result.warnings.length > 1 ? 's' : ''})`
          : '')
      };
    }
    
    const firstError = result.errors[0];
    return {
      valid: false,
      message: `FEN inválido: ${firstError.message}`
    };
  }
}
