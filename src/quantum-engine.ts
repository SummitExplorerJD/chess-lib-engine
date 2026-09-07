/**
 * Motor principal de ajedrez cuántico
 */

import {
  Color,
  PieceType,
  Position,
  Move,
  MoveResult,
  CollapseResult,
  QuantumMoveType,
  positionToNotation,
  notationToPosition,
  positionsEqual,
  GameConfig,
  DEFAULT_CONFIG,
  QuantumDifficulty,
  GameMode,
  getConfigByDifficulty,
  createGameConfig
} from './types';
import { QuantumBoard } from './quantum-board';
import { QuantumPiece } from './quantum-piece';
import { MoveGenerator, GeneratedMove } from './move-generator';

export enum GameStatus {
  ONGOING = 'ongoing',
  CHECK = 'check',
  CHECKMATE = 'checkmate',
  STALEMATE = 'stalemate',
  DRAW = 'draw'
}

export interface GameState {
  status: GameStatus;
  currentTurn: Color;
  moveHistory: GeneratedMove[];
  collapseHistory: CollapseResult[];
  inCheck: Color | null;
  config: GameConfig;
}

export class QuantumChessEngine {
  private board: QuantumBoard;
  private moveGenerator: MoveGenerator;
  private currentTurn: Color;
  private moveHistory: GeneratedMove[];
  private collapseHistory: CollapseResult[];
  private gameStatus: GameStatus;
  private config: GameConfig;

  constructor(config?: Partial<GameConfig>) {
    this.config = config ? createGameConfig(config) : { ...DEFAULT_CONFIG };
    this.board = new QuantumBoard();
    this.moveGenerator = new MoveGenerator(this.board);
    this.currentTurn = Color.WHITE;
    this.moveHistory = [];
    this.collapseHistory = [];
    this.gameStatus = GameStatus.ONGOING;
  }

  // Obtener configuración actual
  getConfig(): GameConfig {
    return { ...this.config };
  }

  // Actualizar configuración (solo antes de iniciar el juego)
  setConfig(config: Partial<GameConfig>): void {
    this.config = createGameConfig(config);
  }

  // Establecer dificultad predefinida
  setDifficulty(difficulty: QuantumDifficulty): void {
    this.config = getConfigByDifficulty(difficulty);
  }

  // Iniciar nuevo juego con configuración opcional
  newGame(config?: Partial<GameConfig>): void {
    if (config) {
      this.config = createGameConfig(config);
    }
    
    this.board = new QuantumBoard();
    this.board.setupInitialPosition();
    this.moveGenerator.setBoard(this.board);
    this.currentTurn = Color.WHITE;
    this.moveHistory = [];
    this.collapseHistory = [];
    this.gameStatus = GameStatus.ONGOING;
  }

  // Obtener estado actual del juego
  getGameState(): GameState {
    return {
      status: this.gameStatus,
      currentTurn: this.currentTurn,
      moveHistory: [...this.moveHistory],
      collapseHistory: [...this.collapseHistory],
      inCheck: this.isInCheck(Color.WHITE) ? Color.WHITE : 
               this.isInCheck(Color.BLACK) ? Color.BLACK : null,
      config: { ...this.config }
    };
  }

  // Obtener tablero
  getBoard(): QuantumBoard {
    return this.board;
  }

  /**
   * Clona el motor actual de forma eficiente
   * Este método copia el estado directamente sin depender del historial de movimientos
   */
  clone(): QuantumChessEngine {
    const cloned = new QuantumChessEngine(this.config);
    
    // Clonar el tablero directamente
    cloned.board = this.board.clone();
    cloned.moveGenerator.setBoard(cloned.board);
    
    // Copiar estado del juego
    cloned.currentTurn = this.currentTurn;
    cloned.gameStatus = this.gameStatus;
    cloned.moveHistory = [...this.moveHistory];
    cloned.collapseHistory = [...this.collapseHistory];
    
    return cloned;
  }

  // Obtener piezas capturadas
  getCapturedPieces(): { white: QuantumPiece[]; black: QuantumPiece[] } {
    return {
      white: this.board.getCapturedPiecesByColor(Color.WHITE),
      black: this.board.getCapturedPiecesByColor(Color.BLACK)
    };
  }

  // Obtener movimientos legales para el turno actual
  getLegalMoves(includeQuantum?: boolean): GeneratedMove[] {
    // Si no se especifica, usar la configuración
    const useQuantum = includeQuantum ?? this.config.quantumDifficulty !== QuantumDifficulty.CLASSICAL;
    const allMoves = this.moveGenerator.generateAllMoves(this.currentTurn, useQuantum);
    
    // Filtrar según configuración y legalidad (no dejar rey en jaque)
    return allMoves.filter(move => {
      if (!this.isMoveAllowedByConfig(move)) return false;
      
      // Verificar que el movimiento no deja al rey en jaque
      return !this.wouldLeaveKingInCheck(move);
    });
  }

  // Verificar si un movimiento dejaría al rey en jaque
  private wouldLeaveKingInCheck(move: GeneratedMove): boolean {
    // Para movimientos cuánticos SPLIT, no verificamos (son más complejos)
    if (move.type === QuantumMoveType.SPLIT || move.type === QuantumMoveType.ENTANGLE) {
      return false;
    }

    // Clonar el tablero para simular
    const boardClone = this.board.clone();
    const piece = boardClone.getPiece(move.pieceId);
    
    if (!piece) return true;

    try {
      // Simular el movimiento clásico
      const to = move.to as Position;
      
      // Si hay captura, marcar la pieza capturada
      const capturedPiece = boardClone.getPieceAt(to);
      if (capturedPiece && capturedPiece.color !== piece.color) {
        boardClone.capturePiece(capturedPiece.id);
      }
      
      // Mover la pieza
      piece.classicalMove(move.from, to);
      
      // Verificar si el rey queda en jaque
      const tempGenerator = new MoveGenerator(boardClone);
      return this.checkIfKingAttacked(boardClone, this.currentTurn, tempGenerator);
    } catch {
      return true; // Si hay error, el movimiento es inválido
    }
  }

  // Verificar si un movimiento está permitido según la configuración
  private isMoveAllowedByConfig(move: GeneratedMove): boolean {
    switch (move.type) {
      case QuantumMoveType.SPLIT:
        if (!this.config.allowSplit) return false;
        // Verificar límite de superposiciones
        const piece = this.board.getPiece(move.pieceId);
        if (piece && piece.positions.length >= this.config.maxSuperpositions) {
          return false;
        }
        break;
      
      case QuantumMoveType.ENTANGLE:
        if (!this.config.allowEntangle) return false;
        // Verificar límite de entrelazamientos
        const entangledPiece = this.board.getPiece(move.pieceId);
        if (entangledPiece && entangledPiece.entangledPieces.length >= this.config.maxEntanglements) {
          return false;
        }
        break;
      
      case QuantumMoveType.MEASURE:
        if (!this.config.allowMeasure) return false;
        break;
    }
    
    return true;
  }

  // Ejecutar un movimiento
  makeMove(move: GeneratedMove): MoveResult {
    const result: MoveResult = {
      success: false,
      collapsed: [],
      newState: [],
      message: ''
    };

    // Verificar que es el turno correcto
    const piece = this.board.getPiece(move.pieceId);
    if (!piece) {
      result.message = 'Pieza no encontrada';
      return result;
    }

    if (piece.color !== this.currentTurn) {
      result.message = 'No es tu turno';
      return result;
    }

    try {
      switch (move.type) {
        case QuantumMoveType.CLASSICAL:
          this.executeClassicalMove(piece, move, result);
          break;
        case QuantumMoveType.SPLIT:
          this.executeSplitMove(piece, move, result);
          break;
        case QuantumMoveType.QUANTUM_CAPTURE:
          this.executeQuantumCapture(piece, move, result);
          break;
        case QuantumMoveType.ENTANGLE:
          this.executeEntangle(piece, move, result);
          break;
        case QuantumMoveType.MEASURE:
          this.executeMeasure(piece, move, result);
          break;
        default:
          result.message = 'Tipo de movimiento no soportado';
          return result;
      }

      if (result.success) {
        this.moveHistory.push(move);
        this.board.incrementMoveCount();
        this.switchTurn();
        this.updateGameStatus();
      }
    } catch (error) {
      result.message = error instanceof Error ? error.message : 'Error desconocido';
      result.success = false;
    }

    return result;
  }

  // Ejecutar movimiento clásico
  private executeClassicalMove(piece: QuantumPiece, move: GeneratedMove, result: MoveResult): void {
    const to = move.to as Position;

    // Manejar captura si hay pieza enemiga
    if (move.capturedPieceId) {
      const capturedPiece = this.board.getPiece(move.capturedPieceId);
      if (capturedPiece) {
        // Colapsar la pieza capturada primero
        const collapsedPos = this.board.collapsePiece(move.capturedPieceId);
        
        if (collapsedPos && positionsEqual(collapsedPos, to)) {
          // La pieza estaba ahí, capturarla
          this.board.capturePiece(move.capturedPieceId);
          result.collapsed.push({
            pieceId: move.capturedPieceId,
            collapsedPosition: collapsedPos,
            previousStates: capturedPiece.quantumState.getComponents(),
            probability: 1
          });
        }
      }
    }

    // Manejar captura al paso (en passant)
    if (move.isEnPassant && move.enPassantCapturePos && move.capturedPieceId) {
      const capturedPawn = this.board.getPiece(move.capturedPieceId);
      if (capturedPawn) {
        this.board.capturePiece(move.capturedPieceId);
        result.message = `Captura al paso: ${move.notation}`;
      }
    }

    // Manejar enroque
    if (move.isCastling && move.castlingRookFrom && move.castlingRookTo) {
      // Encontrar la torre
      const rooks = this.board.getPiecesByColor(piece.color)
        .filter(p => p.type === PieceType.ROOK && p.canBeAt(move.castlingRookFrom!));
      
      if (rooks.length > 0) {
        const rook = rooks[0];
        rook.classicalMove(move.castlingRookFrom, move.castlingRookTo);
      }
    }

    // Mover la pieza
    piece.classicalMove(move.from, to);

    // Manejar coronación
    if (move.isPromotion && move.promotionPiece) {
      const promotedPiece = this.board.promotePawn(piece.id, move.promotionPiece, to);
      if (promotedPiece) {
        result.message = `Coronación: ${piece.getSymbol()} → ${promotedPiece.getSymbol()}`;
      }
    }

    // Registrar último movimiento para en passant
    const isPawnDoubleMove = piece.type === PieceType.PAWN && 
      Math.abs(to.rank - move.from.rank) === 2;
    
    this.board.setLastMove({
      pieceId: piece.id,
      from: move.from,
      to: to,
      isPawnDoubleMove
    });

    result.success = true;
    if (!result.message) {
      result.message = `Movimiento: ${move.notation}`;
    }
  }

  // Ejecutar movimiento SPLIT (superposición)
  private executeSplitMove(piece: QuantumPiece, move: GeneratedMove, result: MoveResult): void {
    const toPositions = move.to as Position[];
    
    if (toPositions.length < 2) {
      throw new Error('SPLIT requiere al menos 2 destinos');
    }

    piece.split(move.from, toPositions);
    
    // Registrar el movimiento para en passant (aunque esté en superposición)
    this.board.setLastMove({
      pieceId: piece.id,
      from: move.from,
      to: toPositions[0], // Usar primera posición para tracking
      isPawnDoubleMove: false // SPLIT no cuenta como doble movimiento de peón
    });
    
    result.success = true;
    result.message = `Split cuántico: ${piece.getSymbol()} ahora está en superposición`;
  }

  // Ejecutar captura cuántica
  private executeQuantumCapture(piece: QuantumPiece, move: GeneratedMove, result: MoveResult): void {
    const to = move.to as Position;

    if (!move.capturedPieceId) {
      throw new Error('Captura cuántica sin pieza objetivo');
    }

    const capturedPiece = this.board.getPiece(move.capturedPieceId);
    if (!capturedPiece) {
      throw new Error('Pieza objetivo no encontrada');
    }

    // Manejar captura al paso cuántica
    const capturePosition = move.isEnPassant && move.enPassantCapturePos 
      ? move.enPassantCapturePos 
      : to;

    // Medir si la pieza está en la posición de captura
    const wasAtPosition = capturedPiece.measureAt(capturePosition);
    
    const collapseResult: CollapseResult = {
      pieceId: move.capturedPieceId,
      collapsedPosition: capturePosition,
      previousStates: [],
      probability: move.probability || 0
    };

    if (wasAtPosition) {
      // La pieza estaba ahí - captura exitosa
      this.board.capturePiece(move.capturedPieceId);
      piece.classicalMove(move.from, to);
      
      // Manejar coronación en captura cuántica
      if (move.isPromotion && move.promotionPiece) {
        const promotedPiece = this.board.promotePawn(piece.id, move.promotionPiece, to);
        if (promotedPiece) {
          result.message = `¡Captura cuántica + Coronación! → ${promotedPiece.getSymbol()}`;
        } else {
          result.message = `¡Captura cuántica exitosa en ${positionToNotation(to)}!`;
        }
      } else if (move.isEnPassant) {
        result.message = `¡Captura al paso cuántica exitosa!`;
      } else {
        result.message = `¡Captura cuántica exitosa! La pieza colapsó en ${positionToNotation(capturePosition)}`;
      }
    } else {
      // La pieza no estaba ahí - el atacante se mueve de todos modos
      piece.classicalMove(move.from, to);
      
      // Aún así puede haber coronación aunque no haya captura
      if (move.isPromotion && move.promotionPiece) {
        const promotedPiece = this.board.promotePawn(piece.id, move.promotionPiece, to);
        if (promotedPiece) {
          result.message = `Coronación a ${promotedPiece.getSymbol()} (sin captura - pieza no estaba ahí)`;
        }
      } else {
        result.message = `La pieza enemiga no estaba en ${positionToNotation(capturePosition)} - movimiento sin captura`;
      }
    }

    // Registrar último movimiento
    const isPawnDoubleMove = piece.type === PieceType.PAWN && 
      Math.abs(to.rank - move.from.rank) === 2;
    
    this.board.setLastMove({
      pieceId: piece.id,
      from: move.from,
      to: to,
      isPawnDoubleMove
    });

    result.collapsed.push(collapseResult);
    this.collapseHistory.push(collapseResult);
    result.success = true;
  }

  // Ejecutar entrelazamiento
  private executeEntangle(piece: QuantumPiece, move: GeneratedMove, result: MoveResult): void {
    if (!move.entangledPieceId) {
      throw new Error('Entrelazamiento sin pieza objetivo');
    }

    const success = this.board.createEntanglement(piece.id, move.entangledPieceId, 'opposite');
    
    if (success) {
      result.success = true;
      result.message = `Entrelazamiento creado: ${piece.id} ⊗ ${move.entangledPieceId}`;
    } else {
      throw new Error('No se pudo crear el entrelazamiento');
    }
  }

  // Ejecutar medición
  private executeMeasure(piece: QuantumPiece, move: GeneratedMove, result: MoveResult): void {
    const previousStates = piece.quantumState.getComponents();
    const collapsedPosition = this.board.collapsePiece(piece.id);

    if (collapsedPosition) {
      result.collapsed.push({
        pieceId: piece.id,
        collapsedPosition,
        previousStates,
        probability: piece.getProbability(collapsedPosition)
      });
      this.collapseHistory.push(result.collapsed[0]);
      result.success = true;
      result.message = `Medición: ${piece.getSymbol()} colapsó en ${positionToNotation(collapsedPosition)}`;
    } else {
      throw new Error('Error en la medición');
    }
  }

  // Verificar si un color está en jaque
  isInCheck(color: Color): boolean {
    const king = this.board.getKing(color);
    if (!king) return false;

    const enemyColor = color === Color.WHITE ? Color.BLACK : Color.WHITE;
    const kingPositions = king.positions;

    // Para cada posición posible del rey, verificar si está atacada
    for (const kingPos of kingPositions) {
      const kingProbability = king.getProbability(kingPos);
      
      // Generar ataques enemigos
      const enemyMoves = this.moveGenerator.generateAllMoves(enemyColor, false);
      
      for (const move of enemyMoves) {
        const to = move.to as Position;
        if (positionsEqual(to, kingPos)) {
          // Hay un ataque potencial, considerar probabilidades
          const piece = this.board.getPiece(move.pieceId);
          if (piece) {
            const attackProbability = piece.getProbability(move.from);
            if (attackProbability * kingProbability > 0.1) {
              return true;
            }
          }
        }
      }
    }

    return false;
  }

  // Verificar jaque mate
  isCheckmate(color: Color): boolean {
    if (!this.isInCheck(color)) return false;
    
    // Verificar si hay algún movimiento que escape del jaque
    const savedTurn = this.currentTurn;
    this.currentTurn = color;
    
    const legalMoves = this.getLegalMoves(false);
    
    for (const move of legalMoves) {
      // Simular el movimiento
      const boardClone = this.board.clone();
      const piece = boardClone.getPiece(move.pieceId);
      
      if (piece) {
        try {
          piece.classicalMove(move.from, move.to as Position);
          
          // Verificar si sigue en jaque
          const tempGenerator = new MoveGenerator(boardClone);
          const stillInCheck = this.checkIfKingAttacked(boardClone, color, tempGenerator);
          
          if (!stillInCheck) {
            this.currentTurn = savedTurn;
            return false;
          }
        } catch {
          // Movimiento inválido, continuar
        }
      }
    }

    this.currentTurn = savedTurn;
    return true;
  }

  // Verificar si el rey está atacado
  private checkIfKingAttacked(board: QuantumBoard, color: Color, generator: MoveGenerator): boolean {
    const king = board.getKing(color);
    if (!king) return true;

    const enemyColor = color === Color.WHITE ? Color.BLACK : Color.WHITE;
    const kingPositions = king.positions;

    for (const kingPos of kingPositions) {
      const enemyMoves = generator.generateAllMoves(enemyColor, false);
      
      for (const move of enemyMoves) {
        const to = move.to as Position;
        if (positionsEqual(to, kingPos)) {
          return true;
        }
      }
    }

    return false;
  }

  // Actualizar estado del juego
  private updateGameStatus(): void {
    const currentColor = this.currentTurn;
    
    if (this.isCheckmate(currentColor)) {
      this.gameStatus = GameStatus.CHECKMATE;
    } else if (this.isInCheck(currentColor)) {
      this.gameStatus = GameStatus.CHECK;
    } else if (this.getLegalMoves(false).length === 0) {
      this.gameStatus = GameStatus.STALEMATE;
    } else {
      this.gameStatus = GameStatus.ONGOING;
    }
  }

  // Cambiar turno
  private switchTurn(): void {
    this.currentTurn = this.currentTurn === Color.WHITE ? Color.BLACK : Color.WHITE;
  }

  // Forzar medición de todas las piezas superpuestas
  forceCollapseAll(): CollapseResult[] {
    const results: CollapseResult[] = [];
    
    for (const piece of this.board.getAllActivePieces()) {
      if (piece.isSuperposed) {
        const previousStates = piece.quantumState.getComponents();
        const collapsedPos = this.board.collapsePiece(piece.id);
        
        if (collapsedPos) {
          results.push({
            pieceId: piece.id,
            collapsedPosition: collapsedPos,
            previousStates,
            probability: 1
          });
        }
      }
    }

    this.collapseHistory.push(...results);
    return results;
  }

  // Obtener pieza por notación de casilla
  getPieceAt(notation: string): QuantumPiece[] {
    const position = notationToPosition(notation);
    return this.board.getPiecesAt(position);
  }

  // Renderizar tablero
  printBoard(): string {
    return this.board.toString();
  }

  // Renderizar estado detallado
  printDetailedState(): string {
    let output = this.board.toDetailedString();
    output += `\nTurno: ${this.currentTurn}`;
    output += `\nEstado: ${this.gameStatus}`;
    output += `\nMovimientos: ${this.moveHistory.length}`;
    
    if (this.moveHistory.length > 0) {
      const lastMoves = this.moveHistory.slice(-5);
      output += '\n\nÚltimos movimientos:';
      for (const move of lastMoves) {
        output += `\n  ${move.notation}${move.isQuantum ? ' (cuántico)' : ''}`;
      }
    }

    return output;
  }

  // Deshacer último movimiento (simplificado)
  undoLastMove(): boolean {
    // Nota: En un motor completo, necesitarías guardar estados completos
    // Por ahora, solo removemos de la historia
    if (this.moveHistory.length === 0) return false;
    
    this.moveHistory.pop();
    this.switchTurn();
    return true;
  }

  // Evaluar posición (simplificado para demo)
  evaluatePosition(): number {
    const pieceValues: Record<PieceType, number> = {
      [PieceType.PAWN]: 1,
      [PieceType.KNIGHT]: 3,
      [PieceType.BISHOP]: 3,
      [PieceType.ROOK]: 5,
      [PieceType.QUEEN]: 9,
      [PieceType.KING]: 0
    };

    let score = 0;

    for (const piece of this.board.getAllActivePieces()) {
      const value = pieceValues[piece.type];
      const multiplier = piece.color === Color.WHITE ? 1 : -1;
      
      // Considerar probabilidad de existencia si está en superposición
      const avgProbability = piece.isSuperposed 
        ? piece.positions.reduce((sum, pos) => sum + piece.getProbability(pos), 0) / piece.positions.length
        : 1;
      
      score += value * multiplier * avgProbability;
    }

    return score;
  }

  // ============================================
  // MÉTODOS DE SERIALIZACIÓN
  // ============================================

  /**
   * Exporta el juego a formato JSON
   */
  exportToJSON(metadata?: GameMetadata): SerializedGame {
    const pieces: SerializedPiece[] = [];
    
    for (const piece of this.board.getAllActivePieces()) {
      pieces.push({
        id: piece.id,
        type: piece.type,
        color: piece.color,
        positions: [...piece.positions],
        amplitudes: piece.quantumState.states.map(s => s.amplitude),
        probabilities: piece.positions.map(p => piece.getProbability(p)),
        entangledWith: [...piece.entangledPieces],
        hasMoved: piece.hasMoved
      });
    }

    const serializedMoves: SerializedMove[] = this.moveHistory.map((move, index) => ({
      moveNumber: Math.floor(index / 2) + 1,
      color: index % 2 === 0 ? Color.WHITE : Color.BLACK,
      type: move.type,
      notation: move.notation,
      from: move.from,
      to: move.to,
      pieceType: this.board.getPiece(move.pieceId)?.type || PieceType.PAWN,
      pieceId: move.pieceId,
      capturedPieceId: move.capturedPieceId,
      isCheck: false, // TODO: calcular
      isCheckmate: false,
      isPromotion: move.isPromotion,
      promotionPiece: move.promotionPiece,
      isEnPassant: move.isEnPassant,
      isCastling: move.isCastling,
      castlingSide: move.isCastling 
        ? ((move.to as Position).file > move.from.file ? 'kingside' : 'queenside')
        : undefined,
      isQuantum: move.isQuantum,
      probability: move.probability,
      entangledPieceId: move.entangledPieceId,
      timestamp: Date.now()
    }));

    // Generar FEN actual
    const currentFEN = this.generateCurrentFEN();

    // Contar estados cuánticos
    let superpositions = 0;
    let entanglements = 0;
    for (const piece of this.board.getAllActivePieces()) {
      if (piece.isSuperposed) superpositions++;
      entanglements += piece.entangledPieces.length;
    }
    entanglements = Math.floor(entanglements / 2); // Cada entrelazamiento cuenta doble

    const isQuantum = this.config.quantumDifficulty !== QuantumDifficulty.CLASSICAL;

    return {
      format: 'quantum-chess-json',
      version: '1.0',
      metadata: {
        event: metadata?.event || 'Quantum Chess Game',
        site: metadata?.site || 'Quantum Chess Engine',
        date: metadata?.date || new Date().toISOString().split('T')[0],
        round: metadata?.round || '1',
        white: metadata?.white || 'Player 1',
        black: metadata?.black || 'Player 2',
        result: this.getResultString(),
        variant: isQuantum ? 'quantum' : 'standard',
        quantumDifficulty: this.config.quantumDifficulty
      },
      config: { ...this.config },
      initialPosition: FENSerializer.STARTING_FEN,
      currentPosition: currentFEN,
      pieces,
      moves: serializedMoves,
      collapses: [...this.collapseHistory],
      currentTurn: this.currentTurn,
      moveCount: this.moveHistory.length,
      halfMoveClock: 0,
      gameOver: this.gameStatus === GameStatus.CHECKMATE || this.gameStatus === GameStatus.STALEMATE,
      result: this.getResultString(),
      endReason: this.getEndReason(),
      quantumState: {
        activeSuperpositons: superpositions,
        activeEntanglements: entanglements,
        totalCollapses: this.collapseHistory.length
      }
    };
  }

  /**
   * Exporta el juego a formato PGN (solo movimientos clásicos)
   */
  exportToPGN(metadata?: GameMetadata): string {
    const game = this.exportToJSON(metadata);
    return PGNSerializer.generate(game.moves, game.metadata, game.result || '*');
  }

  /**
   * Exporta el juego a formato QPGN (incluye movimientos cuánticos)
   */
  exportToQPGN(metadata?: GameMetadata): string {
    const game = this.exportToJSON(metadata);
    return QPGNSerializer.generate(game.moves, game.metadata, game.result || '*');
  }

  /**
   * Exporta la posición actual a FEN
   */
  exportToFEN(): string {
    return this.generateCurrentFEN();
  }

  /**
   * Exporta el juego al formato especificado
   */
  export(format: 'json' | 'pgn' | 'qpgn' | 'fen', metadata?: GameMetadata): string {
    switch (format) {
      case 'json':
        return JSON.stringify(this.exportToJSON(metadata), null, 2);
      case 'pgn':
        return this.exportToPGN(metadata);
      case 'qpgn':
        return this.exportToQPGN(metadata);
      case 'fen':
        return this.exportToFEN();
      default:
        throw new Error(`Formato no soportado: ${format}`);
    }
  }

  /**
   * Importa un juego desde JSON
   */
  importFromJSON(json: string | SerializedGame): void {
    const game = typeof json === 'string' ? JSONSerializer.parse(json) : json;
    
    // Aplicar configuración
    this.config = { ...game.config };
    
    // Reiniciar tablero
    this.board = new QuantumBoard();
    
    // Si hay posición inicial personalizada, cargarla
    if (game.initialPosition && game.initialPosition !== FENSerializer.STARTING_FEN) {
      this.loadPositionFromFEN(game.initialPosition);
    } else {
      this.board.setupInitialPosition();
    }
    
    this.moveGenerator.setBoard(this.board);
    
    // Reiniciar estado
    this.currentTurn = Color.WHITE;
    this.collapseHistory = [];
    this.moveHistory = [];
    
    // Reproducir movimientos guardados
    if (game.moves && game.moves.length > 0) {
      for (const savedMove of game.moves) {
        // Obtener movimientos legales
        const legalMoves = this.getLegalMoves(true);
        
        // Buscar el movimiento que coincida
        let matchedMove: GeneratedMove | undefined;
        
        // 1. Intentar coincidencia exacta por posiciones from/to (más confiable)
        matchedMove = legalMoves.find(m => 
          m.from.file === savedMove.from.file &&
          m.from.rank === savedMove.from.rank &&
          (Array.isArray(savedMove.to) 
            ? (Array.isArray(m.to) && 
               savedMove.to.length === m.to.length &&
               savedMove.to.every((t, i) => 
                 t.file === (m.to as Position[])[i].file && 
                 t.rank === (m.to as Position[])[i].rank
               ))
            : (!Array.isArray(m.to) && 
               (m.to as Position).file === (savedMove.to as Position).file && 
               (m.to as Position).rank === (savedMove.to as Position).rank)
          ) &&
          m.type === savedMove.type
        );
        
        // 2. Intentar coincidencia por notación exacta
        if (!matchedMove) {
          matchedMove = legalMoves.find(m => m.notation === savedMove.notation);
        }
        
        // 3. Intentar coincidencia por notación normalizada (sin posición origen)
        if (!matchedMove) {
          const normalizeNotation = (n: string) => 
            n.replace(/[a-h][1-8]x/g, 'x') // "Bg5xe7" -> "Bxe7"
             .replace(/[+#]/g, '');         // Quitar jaque/mate
          
          const savedNorm = normalizeNotation(savedMove.notation);
          matchedMove = legalMoves.find(m => normalizeNotation(m.notation) === savedNorm);
        }
        
        // 4. Intentar por pieceId y tipo
        if (!matchedMove) {
          matchedMove = legalMoves.find(m => 
            m.pieceId === savedMove.pieceId &&
            m.type === savedMove.type
          );
        }
        
        if (matchedMove) {
          // Si hay promoción, asegurar que el tipo de promoción coincida
          if (savedMove.isPromotion && savedMove.promotionPiece) {
            matchedMove = {
              ...matchedMove,
              isPromotion: true,
              promotionPiece: savedMove.promotionPiece
            };
          }
          
          const result = this.makeMove(matchedMove);
          if (!result.success) {
            console.warn(`No se pudo reproducir movimiento ${savedMove.notation}: ${result.message}`);
            break;
          }
        } else {
          console.warn(`No se encontró movimiento legal para: ${savedMove.notation}`);
          break;
        }
      }
    }
    
    // Restaurar colapsos (si no se pudieron reproducir los movimientos)
    if (game.collapses && game.collapses.length > this.collapseHistory.length) {
      this.collapseHistory = [...game.collapses];
    }
    
    this.updateGameStatus();
  }

  /**
   * Importa posición desde FEN
   */
  importFromFEN(fen: string): void {
    this.loadPositionFromFEN(fen);
    this.moveHistory = [];
    this.collapseHistory = [];
    this.updateGameStatus();
  }

  /**
   * Carga una posición desde FEN
   */
  private loadPositionFromFEN(fen: string): void {
    const parsed = FENSerializer.parse(fen);
    
    // Reiniciar tablero sin piezas
    this.board = new QuantumBoard();
    
    // Colocar piezas
    for (const pieceData of parsed.pieces) {
      const piece = new QuantumPiece(
        `${pieceData.color[0]}${pieceData.type[0]}${pieceData.position.file}${pieceData.position.rank}`,
        pieceData.type,
        pieceData.color,
        pieceData.position
      );
      this.board.registerPiece(piece);
    }
    
    this.currentTurn = parsed.currentTurn;
    this.moveGenerator.setBoard(this.board);
    
    // TODO: Restaurar derechos de enroque y en passant
  }

  /**
   * Genera FEN de la posición actual
   */
  private generateCurrentFEN(): string {
    const pieces: SerializedPiece[] = [];
    
    for (const piece of this.board.getAllActivePieces()) {
      pieces.push({
        id: piece.id,
        type: piece.type,
        color: piece.color,
        positions: [...piece.positions]
      });
    }

    // Determinar derechos de enroque
    const castlingRights = {
      whiteKingside: this.canCastleKingside(Color.WHITE),
      whiteQueenside: this.canCastleQueenside(Color.WHITE),
      blackKingside: this.canCastleKingside(Color.BLACK),
      blackQueenside: this.canCastleQueenside(Color.BLACK)
    };

    // Buscar objetivo de en passant
    const lastMove = this.board.getLastMove();
    let enPassantTarget: Position | null = null;
    if (lastMove && lastMove.isPawnDoubleMove) {
      // Determinar color basado en la posición
      const direction = lastMove.to.rank > lastMove.from.rank ? -1 : 1;
      enPassantTarget = {
        file: lastMove.to.file,
        rank: lastMove.to.rank + direction
      };
    }

    return FENSerializer.generate(
      pieces,
      this.currentTurn,
      castlingRights,
      enPassantTarget,
      0, // halfMoveClock
      Math.floor(this.moveHistory.length / 2) + 1
    );
  }

  private canCastleKingside(color: Color): boolean {
    const king = this.board.getKing(color);
    if (!king || king.hasMoved) return false;
    
    const rookFile = 7;
    const rank = color === Color.WHITE ? 0 : 7;
    const rook = this.board.getPieceAt({ file: rookFile, rank });
    
    return rook !== null && rook.type === PieceType.ROOK && !rook.hasMoved;
  }

  private canCastleQueenside(color: Color): boolean {
    const king = this.board.getKing(color);
    if (!king || king.hasMoved) return false;
    
    const rookFile = 0;
    const rank = color === Color.WHITE ? 0 : 7;
    const rook = this.board.getPieceAt({ file: rookFile, rank });
    
    return rook !== null && rook.type === PieceType.ROOK && !rook.hasMoved;
  }

  private getResultString(): '1-0' | '0-1' | '1/2-1/2' | '*' {
    if (this.gameStatus === GameStatus.CHECKMATE) {
      return this.currentTurn === Color.WHITE ? '0-1' : '1-0';
    }
    if (this.gameStatus === GameStatus.STALEMATE || this.gameStatus === GameStatus.DRAW) {
      return '1/2-1/2';
    }
    return '*';
  }

  private getEndReason(): string | undefined {
    switch (this.gameStatus) {
      case GameStatus.CHECKMATE:
        return `Jaque mate - Ganan las ${this.currentTurn === Color.WHITE ? 'negras' : 'blancas'}`;
      case GameStatus.STALEMATE:
        return 'Tablas por ahogado';
      case GameStatus.DRAW:
        return 'Tablas';
      default:
        return undefined;
    }
  }
}

// Importaciones necesarias para serialización (al final para evitar dependencias circulares)
import {
  SerializedGame,
  SerializedPiece,
  SerializedMove,
  GameMetadata,
  FENSerializer,
  PGNSerializer,
  QPGNSerializer,
  JSONSerializer
} from './serialization';
