/**
 * Variantes de Ajedrez
 * 
 * Implementa:
 * - Chess960 (Fischer Random)
 * - Handicap (jugar sin piezas)
 * - Ajedrez Atómico (variante cuántica)
 */

import {
  Color,
  PieceType,
  Position,
  GameConfig,
  DEFAULT_CONFIG,
  positionToNotation
} from './types';
import { QuantumBoard } from './quantum-board';
import { QuantumPiece } from './quantum-piece';

// ============================================
// INTERFACES
// ============================================

export interface Chess960Position {
  positionNumber: number; // 0-959
  pieces: PieceType[];    // Orden de piezas en la primera fila
  fen: string;
}

export interface HandicapConfig {
  removeQueen: boolean;
  removeRooks: number;      // 0, 1, o 2
  removeBishops: number;    // 0, 1, o 2
  removeKnights: number;    // 0, 1, o 2
  removePawns: number;      // 0-8
  handicappedColor: Color;
}

export enum VariantType {
  STANDARD = 'standard',
  CHESS960 = 'chess960',
  HANDICAP = 'handicap',
  ATOMIC = 'atomic',        // Capturas causan "explosiones"
  HORDE = 'horde',          // Un lado tiene muchos peones
  KING_OF_HILL = 'king_of_hill', // Gana quien lleve el rey al centro
  THREE_CHECK = 'three_check',   // Gana quien de 3 jaques
  QUANTUM_CHAOS = 'quantum_chaos' // Modo cuántico extremo
}

export interface VariantState {
  type: VariantType;
  chess960Position?: number;
  handicap?: HandicapConfig;
  checksGiven?: { white: number; black: number }; // Para Three Check
  kingReachedCenter?: Color | null; // Para King of the Hill
}

// ============================================
// CHESS960 (FISCHER RANDOM)
// ============================================

export class Chess960 {
  /**
   * Genera una posición Chess960 por número (0-959)
   */
  static generatePosition(positionNumber: number): Chess960Position {
    if (positionNumber < 0 || positionNumber > 959) {
      positionNumber = Math.floor(Math.random() * 960);
    }

    const pieces: (PieceType | null)[] = [null, null, null, null, null, null, null, null];
    let n = positionNumber;

    // 1. Colocar alfiles en casillas de diferente color
    const lightSquares = [1, 3, 5, 7]; // b, d, f, h
    const darkSquares = [0, 2, 4, 6];  // a, c, e, g
    
    const lightBishop = lightSquares[n % 4];
    n = Math.floor(n / 4);
    pieces[lightBishop] = PieceType.BISHOP;
    
    const darkBishop = darkSquares[n % 4];
    n = Math.floor(n / 4);
    pieces[darkBishop] = PieceType.BISHOP;

    // 2. Colocar la dama en una de las 6 casillas restantes
    const emptySquares1 = pieces.map((p, i) => p === null ? i : -1).filter(i => i !== -1);
    const queenIndex = emptySquares1[n % 6];
    n = Math.floor(n / 6);
    pieces[queenIndex] = PieceType.QUEEN;

    // 3. Colocar los caballos en 2 de las 5 casillas restantes
    const emptySquares2 = pieces.map((p, i) => p === null ? i : -1).filter(i => i !== -1);
    const knightPositions = this.getKnightPositions(n);
    pieces[emptySquares2[knightPositions[0]]] = PieceType.KNIGHT;
    pieces[emptySquares2[knightPositions[1]]] = PieceType.KNIGHT;

    // 4. Colocar torres y rey en las 3 casillas restantes (torre-rey-torre)
    const emptySquares3 = pieces.map((p, i) => p === null ? i : -1).filter(i => i !== -1);
    pieces[emptySquares3[0]] = PieceType.ROOK;
    pieces[emptySquares3[1]] = PieceType.KING;
    pieces[emptySquares3[2]] = PieceType.ROOK;

    return {
      positionNumber,
      pieces: pieces as PieceType[],
      fen: this.generateFEN(pieces as PieceType[])
    };
  }

  /**
   * Obtiene posiciones de caballos basado en el índice
   */
  private static getKnightPositions(n: number): [number, number] {
    // Hay 10 combinaciones posibles (5 choose 2)
    const combinations: [number, number][] = [
      [0, 1], [0, 2], [0, 3], [0, 4],
      [1, 2], [1, 3], [1, 4],
      [2, 3], [2, 4],
      [3, 4]
    ];
    return combinations[n % 10];
  }

  /**
   * Genera FEN para posición Chess960
   */
  private static generateFEN(pieces: PieceType[]): string {
    const pieceChars: Record<PieceType, string> = {
      [PieceType.KING]: 'k',
      [PieceType.QUEEN]: 'q',
      [PieceType.ROOK]: 'r',
      [PieceType.BISHOP]: 'b',
      [PieceType.KNIGHT]: 'n',
      [PieceType.PAWN]: 'p'
    };

    // Fila negra (8)
    const blackRow = pieces.map(p => pieceChars[p]).join('');
    
    // Fila blanca (1)
    const whiteRow = pieces.map(p => pieceChars[p].toUpperCase()).join('');
    
    // Filas de peones
    const blackPawns = 'pppppppp';
    const whitePawns = 'PPPPPPPP';
    
    // FEN completo
    return `${blackRow}/${blackPawns}/8/8/8/8/${whitePawns}/${whiteRow} w KQkq - 0 1`;
  }

  /**
   * Genera posición aleatoria
   */
  static generateRandomPosition(): Chess960Position {
    const positionNumber = Math.floor(Math.random() * 960);
    return this.generatePosition(positionNumber);
  }

  /**
   * Obtiene la posición estándar (518)
   */
  static getStandardPosition(): Chess960Position {
    return this.generatePosition(518);
  }

  /**
   * Configura un tablero con posición Chess960
   */
  static setupBoard(board: QuantumBoard, position: Chess960Position): void {
    // Limpiar tablero primero
    const allPieces = board.getAllActivePieces();
    for (const piece of allPieces) {
      board.capturePiece(piece.id);
    }

    // Colocar piezas blancas
    for (let file = 0; file < 8; file++) {
      const type = position.pieces[file];
      const piece = new QuantumPiece(
        `w${type[0]}${file}`,
        type,
        Color.WHITE,
        { file, rank: 0 }
      );
      board.registerPiece(piece);
    }

    // Peones blancos
    for (let file = 0; file < 8; file++) {
      const pawn = new QuantumPiece(
        `wp${file}`,
        PieceType.PAWN,
        Color.WHITE,
        { file, rank: 1 }
      );
      board.registerPiece(pawn);
    }

    // Piezas negras (misma disposición que blancas)
    for (let file = 0; file < 8; file++) {
      const type = position.pieces[file];
      const piece = new QuantumPiece(
        `b${type[0]}${file}`,
        type,
        Color.BLACK,
        { file, rank: 7 }
      );
      board.registerPiece(piece);
    }

    // Peones negros
    for (let file = 0; file < 8; file++) {
      const pawn = new QuantumPiece(
        `bp${file}`,
        PieceType.PAWN,
        Color.BLACK,
        { file, rank: 6 }
      );
      board.registerPiece(pawn);
    }
  }
}

// ============================================
// HANDICAP
// ============================================

export class HandicapGame {
  /**
   * Configuraciones de handicap predefinidas
   */
  static readonly QUEEN_ODDS: HandicapConfig = {
    removeQueen: true,
    removeRooks: 0,
    removeBishops: 0,
    removeKnights: 0,
    removePawns: 0,
    handicappedColor: Color.WHITE
  };

  static readonly ROOK_ODDS: HandicapConfig = {
    removeQueen: false,
    removeRooks: 1,
    removeBishops: 0,
    removeKnights: 0,
    removePawns: 0,
    handicappedColor: Color.WHITE
  };

  static readonly KNIGHT_ODDS: HandicapConfig = {
    removeQueen: false,
    removeRooks: 0,
    removeBishops: 0,
    removeKnights: 1,
    removePawns: 0,
    handicappedColor: Color.WHITE
  };

  static readonly PAWN_AND_MOVE: HandicapConfig = {
    removeQueen: false,
    removeRooks: 0,
    removeBishops: 0,
    removeKnights: 0,
    removePawns: 1,  // Peón f
    handicappedColor: Color.WHITE
  };

  static readonly TWO_PAWNS: HandicapConfig = {
    removeQueen: false,
    removeRooks: 0,
    removeBishops: 0,
    removeKnights: 0,
    removePawns: 2,  // Peones f y g
    handicappedColor: Color.WHITE
  };

  /**
   * Aplica handicap al tablero
   */
  static applyHandicap(board: QuantumBoard, config: HandicapConfig): string[] {
    const removed: string[] = [];
    const color = config.handicappedColor;
    const pieces = board.getPiecesByColor(color);

    // Remover dama
    if (config.removeQueen) {
      const queen = pieces.find(p => p.type === PieceType.QUEEN);
      if (queen) {
        board.capturePiece(queen.id);
        removed.push('Queen');
      }
    }

    // Remover torres
    const rooks = pieces.filter(p => p.type === PieceType.ROOK);
    for (let i = 0; i < Math.min(config.removeRooks, rooks.length); i++) {
      board.capturePiece(rooks[i].id);
      removed.push('Rook');
    }

    // Remover alfiles
    const bishops = pieces.filter(p => p.type === PieceType.BISHOP);
    for (let i = 0; i < Math.min(config.removeBishops, bishops.length); i++) {
      board.capturePiece(bishops[i].id);
      removed.push('Bishop');
    }

    // Remover caballos
    const knights = pieces.filter(p => p.type === PieceType.KNIGHT);
    for (let i = 0; i < Math.min(config.removeKnights, knights.length); i++) {
      board.capturePiece(knights[i].id);
      removed.push('Knight');
    }

    // Remover peones (empezando por f, luego g, e, h, d, c, b, a)
    const pawnOrder = [5, 6, 4, 7, 3, 2, 1, 0]; // Orden de columnas
    const pawns = pieces.filter(p => p.type === PieceType.PAWN);
    let pawnsRemoved = 0;
    
    for (const file of pawnOrder) {
      if (pawnsRemoved >= config.removePawns) break;
      
      const pawn = pawns.find(p => p.positions[0]?.file === file);
      if (pawn) {
        board.capturePiece(pawn.id);
        removed.push(`Pawn (${String.fromCharCode(97 + file)})`);
        pawnsRemoved++;
      }
    }

    return removed;
  }

  /**
   * Genera FEN con handicap
   */
  static generateHandicapFEN(config: HandicapConfig): string {
    // Comenzar con posición estándar y remover piezas
    let fen = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR';
    
    const color = config.handicappedColor;
    const isWhite = color === Color.WHITE;
    const rows = fen.split('/');
    
    const mainRow = isWhite ? 7 : 0;
    const pawnRow = isWhite ? 6 : 1;
    
    // Procesar fila principal
    let mainRowPieces = rows[mainRow].split('');
    
    if (config.removeQueen) {
      const queenIndex = mainRowPieces.indexOf(isWhite ? 'Q' : 'q');
      if (queenIndex !== -1) mainRowPieces[queenIndex] = '1';
    }
    
    rows[mainRow] = this.compressRow(mainRowPieces.join(''));
    
    // Procesar peones
    let pawnRowPieces = rows[pawnRow].split('');
    const pawnChar = isWhite ? 'P' : 'p';
    const pawnOrder = [5, 6, 4, 7, 3, 2, 1, 0];
    let pawnsRemoved = 0;
    
    for (const file of pawnOrder) {
      if (pawnsRemoved >= config.removePawns) break;
      if (pawnRowPieces[file] === pawnChar) {
        pawnRowPieces[file] = '1';
        pawnsRemoved++;
      }
    }
    
    rows[pawnRow] = this.compressRow(pawnRowPieces.join(''));
    
    return rows.join('/') + ' w KQkq - 0 1';
  }

  /**
   * Comprime una fila FEN (convierte 111 en 3, etc.)
   */
  private static compressRow(row: string): string {
    return row.replace(/1+/g, match => match.length.toString());
  }
}

// ============================================
// VARIANTES ESPECIALES
// ============================================

export class SpecialVariants {
  /**
   * Three-Check: Verificar si alguien ganó por 3 jaques
   */
  static checkThreeCheckWin(checksGiven: { white: number; black: number }): Color | null {
    if (checksGiven.white >= 3) return Color.WHITE;
    if (checksGiven.black >= 3) return Color.BLACK;
    return null;
  }

  /**
   * King of the Hill: Verificar si el rey llegó al centro
   */
  static checkKingOfTheHill(board: QuantumBoard): Color | null {
    const centerSquares: Position[] = [
      { file: 3, rank: 3 }, { file: 3, rank: 4 },
      { file: 4, rank: 3 }, { file: 4, rank: 4 }
    ];

    const whiteKing = board.getKing(Color.WHITE);
    const blackKing = board.getKing(Color.BLACK);

    if (whiteKing && !whiteKing.isSuperposed) {
      const pos = whiteKing.positions[0];
      if (centerSquares.some(c => c.file === pos.file && c.rank === pos.rank)) {
        return Color.WHITE;
      }
    }

    if (blackKing && !blackKing.isSuperposed) {
      const pos = blackKing.positions[0];
      if (centerSquares.some(c => c.file === pos.file && c.rank === pos.rank)) {
        return Color.BLACK;
      }
    }

    return null;
  }

  /**
   * Atomic Chess: Obtener casillas afectadas por explosión
   */
  static getExplosionSquares(captureSquare: Position): Position[] {
    const squares: Position[] = [captureSquare];
    
    for (let df = -1; df <= 1; df++) {
      for (let dr = -1; dr <= 1; dr++) {
        if (df === 0 && dr === 0) continue;
        
        const pos: Position = {
          file: captureSquare.file + df,
          rank: captureSquare.rank + dr
        };
        
        if (pos.file >= 0 && pos.file < 8 && pos.rank >= 0 && pos.rank < 8) {
          squares.push(pos);
        }
      }
    }
    
    return squares;
  }

  /**
   * Aplica explosión atómica
   */
  static applyAtomicExplosion(board: QuantumBoard, captureSquare: Position): string[] {
    const destroyed: string[] = [];
    const explosionSquares = this.getExplosionSquares(captureSquare);
    
    for (const square of explosionSquares) {
      const piece = board.getPieceAt(square);
      if (piece && piece.type !== PieceType.PAWN) {
        // Peones sobreviven a explosiones
        board.capturePiece(piece.id);
        destroyed.push(`${piece.getSymbol()} en ${positionToNotation(square)}`);
      }
    }
    
    return destroyed;
  }

  /**
   * Horde: Configuración inicial
   */
  static setupHorde(board: QuantumBoard): void {
    // Negro juega normalmente
    // Blanco tiene 36 peones
    
    // Limpiar tablero
    for (const piece of board.getAllActivePieces()) {
      board.capturePiece(piece.id);
    }

    // Piezas negras normales
    const blackPieces: [PieceType, number][] = [
      [PieceType.ROOK, 0], [PieceType.KNIGHT, 1], [PieceType.BISHOP, 2],
      [PieceType.QUEEN, 3], [PieceType.KING, 4],
      [PieceType.BISHOP, 5], [PieceType.KNIGHT, 6], [PieceType.ROOK, 7]
    ];

    for (const [type, file] of blackPieces) {
      const piece = new QuantumPiece(
        `b${type[0]}${file}`,
        type,
        Color.BLACK,
        { file, rank: 7 }
      );
      board.registerPiece(piece);
    }

    // Peones negros
    for (let file = 0; file < 8; file++) {
      const pawn = new QuantumPiece(
        `bp${file}`,
        PieceType.PAWN,
        Color.BLACK,
        { file, rank: 6 }
      );
      board.registerPiece(pawn);
    }

    // Horda de peones blancos (filas 1-4 + algunas en 5)
    let pawnId = 0;
    for (let rank = 0; rank <= 4; rank++) {
      for (let file = 0; file < 8; file++) {
        // Fila 5 solo tiene peones en columnas b, c, f, g
        if (rank === 4 && ![1, 2, 5, 6].includes(file)) continue;
        
        const pawn = new QuantumPiece(
          `wp${pawnId++}`,
          PieceType.PAWN,
          Color.WHITE,
          { file, rank }
        );
        board.registerPiece(pawn);
      }
    }
  }

  /**
   * Quantum Chaos: Configuración con superposiciones iniciales
   */
  static setupQuantumChaos(board: QuantumBoard): void {
    // Configuración normal pero con piezas menores en superposición
    board.setupInitialPosition();
    
    // Poner caballos y alfiles en superposición
    const piecesToSplit = board.getAllActivePieces()
      .filter(p => p.type === PieceType.KNIGHT || p.type === PieceType.BISHOP);
    
    for (const piece of piecesToSplit) {
      const pos = piece.positions[0];
      const direction = piece.color === Color.WHITE ? 1 : -1;
      
      // Calcular segunda posición
      const secondPos: Position = {
        file: pos.file,
        rank: pos.rank + direction * 2
      };
      
      if (secondPos.rank >= 0 && secondPos.rank < 8) {
        piece.split(pos, [pos, secondPos]);
      }
    }
  }
}

// ============================================
// GESTOR DE VARIANTES
// ============================================

export class VariantManager {
  private currentVariant: VariantState;
  private board: QuantumBoard;

  constructor(board: QuantumBoard) {
    this.board = board;
    this.currentVariant = { type: VariantType.STANDARD };
  }

  /**
   * Configura una variante
   */
  setupVariant(type: VariantType, options?: Partial<VariantState>): void {
    this.currentVariant = { type, ...options };

    switch (type) {
      case VariantType.CHESS960:
        const position = options?.chess960Position !== undefined
          ? Chess960.generatePosition(options.chess960Position)
          : Chess960.generateRandomPosition();
        Chess960.setupBoard(this.board, position);
        this.currentVariant.chess960Position = position.positionNumber;
        break;

      case VariantType.HANDICAP:
        this.board.setupInitialPosition();
        if (options?.handicap) {
          HandicapGame.applyHandicap(this.board, options.handicap);
        }
        break;

      case VariantType.HORDE:
        SpecialVariants.setupHorde(this.board);
        break;

      case VariantType.THREE_CHECK:
        this.board.setupInitialPosition();
        this.currentVariant.checksGiven = { white: 0, black: 0 };
        break;

      case VariantType.KING_OF_HILL:
        this.board.setupInitialPosition();
        this.currentVariant.kingReachedCenter = null;
        break;

      case VariantType.QUANTUM_CHAOS:
        SpecialVariants.setupQuantumChaos(this.board);
        break;

      default:
        this.board.setupInitialPosition();
    }
  }

  /**
   * Registra un jaque (para Three-Check)
   */
  recordCheck(color: Color): void {
    if (this.currentVariant.type === VariantType.THREE_CHECK && this.currentVariant.checksGiven) {
      if (color === Color.WHITE) {
        this.currentVariant.checksGiven.white++;
      } else {
        this.currentVariant.checksGiven.black++;
      }
    }
  }

  /**
   * Verifica condiciones de victoria especiales
   */
  checkSpecialVictory(): { winner: Color | null; reason: string } | null {
    switch (this.currentVariant.type) {
      case VariantType.THREE_CHECK:
        if (this.currentVariant.checksGiven) {
          const winner = SpecialVariants.checkThreeCheckWin(this.currentVariant.checksGiven);
          if (winner) {
            return { winner, reason: 'Three checks!' };
          }
        }
        break;

      case VariantType.KING_OF_HILL:
        const hillWinner = SpecialVariants.checkKingOfTheHill(this.board);
        if (hillWinner) {
          return { winner: hillWinner, reason: 'King reached the center!' };
        }
        break;
    }

    return null;
  }

  /**
   * Obtiene el estado actual de la variante
   */
  getVariantState(): VariantState {
    return { ...this.currentVariant };
  }

  /**
   * Obtiene descripción de la variante
   */
  getVariantDescription(): string {
    switch (this.currentVariant.type) {
      case VariantType.CHESS960:
        return `Chess960 - Posición #${this.currentVariant.chess960Position}`;
      case VariantType.HANDICAP:
        return 'Handicap Game';
      case VariantType.ATOMIC:
        return 'Atomic Chess - Las capturas causan explosiones';
      case VariantType.HORDE:
        return 'Horde - Blancos tienen 36 peones vs piezas normales';
      case VariantType.KING_OF_HILL:
        return 'King of the Hill - Gana quien lleve el rey al centro';
      case VariantType.THREE_CHECK:
        const checks = this.currentVariant.checksGiven;
        return `Three-Check - W: ${checks?.white || 0}/3, B: ${checks?.black || 0}/3`;
      case VariantType.QUANTUM_CHAOS:
        return 'Quantum Chaos - Piezas comienzan en superposición';
      default:
        return 'Standard Chess';
    }
  }
}
