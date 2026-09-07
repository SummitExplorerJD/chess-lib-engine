import { component$, useSignal, useStore, $, useVisibleTask$, noSerialize, type NoSerialize } from '@builder.io/qwik';

// Importamos directamente de los archivos fuente
import { Color, PieceType, CLASSICAL_CONFIG, BEGINNER_CONFIG, ADVANCED_CONFIG, EXPERT_CONFIG } from 'chess-engine';
import type { Position, GameConfig, GameMetadata } from 'chess-engine';
import type { GeneratedMove } from 'chess-engine';
import { QuantumChessEngine, GameStatus } from 'chess-engine';
import { ChessAI, AIDifficulty, createAIWithDifficulty } from 'chess-engine';
import { ChessClock, BULLET_1_0, BULLET_2_1, BLITZ_3_0, BLITZ_5_0, BLITZ_5_3, RAPID_10_0, RAPID_15_10, CLASSICAL_30_0 } from 'chess-engine';
import type { TimeControlConfig } from 'chess-engine';
import { TacticalAnalyzer, PositionalEvaluator, HeatmapGenerator, Chess960, importGameFromFEN, importGameFromJSON, PGNSerializer, LichessPuzzleAPI, PuzzleManager, PuzzleDifficulty, DIFFICULTY_RANGES } from 'chess-engine';
import type { TacticalAnalysis, PositionalEvaluation, HeatmapData, Puzzle } from 'chess-engine';

// ============================================
// TIPOS Y CONSTANTES
// ============================================

const PIECE_SYMBOLS: Record<PieceType, { white: string; black: string }> = {
  [PieceType.KING]: { white: '♔', black: '♚' },
  [PieceType.QUEEN]: { white: '♕', black: '♛' },
  [PieceType.ROOK]: { white: '♖', black: '♜' },
  [PieceType.BISHOP]: { white: '♗', black: '♝' },
  [PieceType.KNIGHT]: { white: '♘', black: '♞' },
  [PieceType.PAWN]: { white: '♙', black: '♟' },
};

type GameModeType = 'classical' | 'quantum-basic' | 'quantum-advanced' | 'quantum-expert' | 'chess960' | 'chess960-quantum-basic' | 'chess960-quantum-advanced' | 'chess960-quantum-expert';
type OpponentType = 'human' | 'ai';
type TimeControlOption = 'unlimited' | 'bullet-1' | 'bullet-2' | 'blitz-3' | 'blitz-5' | 'blitz-5-3' | 'rapid-10' | 'rapid-15' | 'classical-30';
type AnalysisTab = 'none' | 'tactical' | 'positional' | 'heatmap';

// Función helper pura para verificar modos Chess960 (fuera del componente para serialización Qwik)
const isChess960Mode = (mode: GameModeType): boolean => {
  return mode === 'chess960' || 
         mode === 'chess960-quantum-basic' || 
         mode === 'chess960-quantum-advanced' || 
         mode === 'chess960-quantum-expert';
};

interface GameSettings {
  gameMode: GameModeType;
  opponentType: OpponentType;
  aiDifficulty: AIDifficulty;
  timeControl: TimeControlOption;
  playerColor: Color;
  randomColor: boolean;
  chess960Position?: number;
}

interface BoardPiece {
  type: PieceType;
  color: Color;
  isQuantum: boolean;
  probability: number;
}

interface GameRefs {
  engine: NoSerialize<QuantumChessEngine> | null;
  ai: NoSerialize<ChessAI> | null;
  clock: NoSerialize<ChessClock> | null;
  tacticalAnalyzer: NoSerialize<TacticalAnalyzer> | null;
  positionalEvaluator: NoSerialize<PositionalEvaluator> | null;
  heatmapGenerator: NoSerialize<HeatmapGenerator> | null;
}

// ============================================
// FUNCIONES AUXILIARES (fuera del componente)
// ============================================

function getPieceSymbol(type: PieceType, color: Color): string {
  const symbols = PIECE_SYMBOLS[type];
  return color === Color.WHITE ? symbols.white : symbols.black;
}

function posToAlgebraic(pos: Position): string {
  const files = 'abcdefgh';
  return `${files[pos.file]}${pos.rank + 1}`;
}

function getGameConfig(mode: GameModeType): GameConfig {
  switch (mode) {
    case 'classical': return CLASSICAL_CONFIG;
    case 'quantum-basic': return BEGINNER_CONFIG;
    case 'quantum-advanced': return ADVANCED_CONFIG;
    case 'quantum-expert': return EXPERT_CONFIG;
    case 'chess960': return CLASSICAL_CONFIG; // Chess960 usa config clásica
    case 'chess960-quantum-basic': return BEGINNER_CONFIG; // Chess960 + Cuántico básico
    case 'chess960-quantum-advanced': return ADVANCED_CONFIG; // Chess960 + Cuántico avanzado
    case 'chess960-quantum-expert': return EXPERT_CONFIG; // Chess960 + Cuántico experto
    default: return CLASSICAL_CONFIG;
  }
}

function getTimeControlConfig(option: TimeControlOption): TimeControlConfig | null {
  switch (option) {
    case 'bullet-1': return BULLET_1_0;
    case 'bullet-2': return BULLET_2_1;
    case 'blitz-3': return BLITZ_3_0;
    case 'blitz-5': return BLITZ_5_0;
    case 'blitz-5-3': return BLITZ_5_3;
    case 'rapid-10': return RAPID_10_0;
    case 'rapid-15': return RAPID_15_10;
    case 'classical-30': return CLASSICAL_30_0;
    default: return null;
  }
}

function formatTime(ms: number): string {
  const totalSeconds = Math.floor(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${seconds.toString().padStart(2, '0')}`;
}

// ============================================
// COMPONENTE PRINCIPAL
// ============================================

export const ChessBoard = component$(() => {
  // Referencias del motor usando noSerialize
  const refs = useStore<GameRefs>({
    engine: null,
    ai: null,
    clock: null,
    tacticalAnalyzer: null,
    positionalEvaluator: null,
    heatmapGenerator: null,
  });
  
  // Configuración
  const settings = useStore<GameSettings>({
    gameMode: 'classical',
    opponentType: 'ai',
    aiDifficulty: AIDifficulty.MEDIUM,
    timeControl: 'unlimited',
    playerColor: Color.WHITE,
    randomColor: false,
    chess960Position: undefined,
  });

  // Estado del juego
  const gameState = useStore({
    phase: 'config' as 'config' | 'playing' | 'ended',
    selectedSquare: null as Position | null,
    validMoves: [] as GeneratedMove[],
    gameStatus: 'ongoing' as string,
    currentTurn: Color.WHITE as Color,
    moveHistory: [] as string[],
    isQuantumMode: false,
    quantumTargets: [] as Position[],
    message: '',
    isAIThinking: false,
    winner: null as string | null,
    whiteTime: 0,
    blackTime: 0,
    activeAnalysisTab: 'none' as AnalysisTab,
    tacticalAnalysis: null as TacticalAnalysis | null,
    positionalEval: null as PositionalEvaluation | null,
    heatmapData: null as HeatmapData | null,
    showTacticalPanel: false,
    showPositionalPanel: false,
    showImportModal: false,
    showExportModal: false,
    showPuzzleModal: false,
    importText: '',
    exportFormat: 'pgn' as 'fen' | 'pgn' | 'json',
    exportedContent: '',
    // Puzzle state
    currentPuzzle: null as Puzzle | null,
    puzzleLoading: false,
    puzzleSolution: [] as string[],
    puzzleMoveIndex: 0,
  });

  // Estado del tablero (8x8)
  const board = useStore<{ squares: (BoardPiece | null)[][] }>({
    squares: Array(8).fill(null).map(() => Array(8).fill(null))
  });

  // Piezas capturadas
  const captured = useStore<{ white: BoardPiece[], black: BoardPiece[] }>({
    white: [],
    black: []
  });
  
  // Trigger para forzar re-renders
  const updateCounter = useSignal(0);

  // Iniciar partida
  const startGame = $(() => {
    // Si es color aleatorio, asignar ahora
    if (settings.randomColor) {
      settings.playerColor = Math.random() < 0.5 ? Color.WHITE : Color.BLACK;
    }
    
    // Crear motor
    const gameConfig = getGameConfig(settings.gameMode);
    const engine = new QuantumChessEngine(gameConfig);
    engine.newGame();
    
    // Si es Chess960 (cualquier variante), configurar posición
    if (isChess960Mode(settings.gameMode)) {
      const board = engine.getBoard();
      const position = settings.chess960Position !== undefined 
        ? Chess960.generatePosition(settings.chess960Position)
        : Chess960.generateRandomPosition();
      Chess960.setupBoard(board, position);
      settings.chess960Position = position.positionNumber;
    }
    
    refs.engine = noSerialize(engine);

    // Crear IA si es necesario
    if (settings.opponentType === 'ai') {
      refs.ai = noSerialize(createAIWithDifficulty(engine, settings.aiDifficulty));
    } else {
      refs.ai = null;
    }

    // Crear reloj si es necesario
    const timeConfig = getTimeControlConfig(settings.timeControl);
    if (timeConfig) {
      const clock = new ChessClock(timeConfig);
      refs.clock = noSerialize(clock);
      gameState.whiteTime = timeConfig.initialTime;
      gameState.blackTime = timeConfig.initialTime;
      clock.start(Color.WHITE);
    } else {
      refs.clock = null;
    }

    // Crear analizadores
    refs.tacticalAnalyzer = noSerialize(new TacticalAnalyzer(engine.getBoard()));
    refs.positionalEvaluator = noSerialize(new PositionalEvaluator(engine.getBoard()));
    refs.heatmapGenerator = noSerialize(new HeatmapGenerator());

    // Resetear estado
    gameState.phase = 'playing';
    gameState.selectedSquare = null;
    gameState.validMoves = [];
    gameState.moveHistory = [];
    gameState.isQuantumMode = false;
    gameState.quantumTargets = [];
    gameState.isAIThinking = false;
    gameState.winner = null;
    gameState.activeAnalysisTab = 'none';
    gameState.tacticalAnalysis = null;
    gameState.positionalEval = null;
    gameState.heatmapData = null;

    // Nombre del modo
    const modeNames: Record<GameModeType, string> = {
      'classical': 'Clásico',
      'quantum-basic': 'Cuántico Básico',
      'quantum-advanced': 'Cuántico Avanzado',
      'quantum-expert': 'Cuántico Experto',
      'chess960': `Chess960 #${settings.chess960Position}`,
      'chess960-quantum-basic': `Chess960 #${settings.chess960Position} + Cuántico Básico`,
      'chess960-quantum-advanced': `Chess960 #${settings.chess960Position} + Cuántico Avanzado`,
      'chess960-quantum-expert': `Chess960 #${settings.chess960Position} + Cuántico Experto`
    };
    gameState.message = `¡Partida ${modeNames[settings.gameMode]} iniciada! Blancas mueven.`;

    // ===== INLINE: Sincronizar tablero =====
    const engineBoard = engine.getBoard();
    for (let rank = 0; rank < 8; rank++) {
      for (let file = 0; file < 8; file++) {
        const piece = engineBoard.getPieceAt({ file, rank });
        if (piece) {
          board.squares[rank][file] = {
            type: piece.type,
            color: piece.color,
            isQuantum: piece.positions.length > 1,
            probability: piece.getProbability({ file, rank })
          };
        } else {
          board.squares[rank][file] = null;
        }
      }
    }
    const state = engine.getGameState();
    gameState.currentTurn = state.currentTurn;
    gameState.gameStatus = state.status as string;
    updateCounter.value++;
  });

  // Actualizar reloj
  // eslint-disable-next-line qwik/no-use-visible-task
  useVisibleTask$(({ cleanup }) => {
    const interval = setInterval(() => {
      const clock = refs.clock;
      if (clock && gameState.phase === 'playing') {
        const clockState = clock.getState();
        gameState.whiteTime = clockState.white.timeRemaining;
        gameState.blackTime = clockState.black.timeRemaining;
        
        if (clockState.gameOverByTime) {
          const winner = clockState.winnerByTime === Color.WHITE ? 'Blancas' : 'Negras';
          gameState.winner = winner;
          gameState.phase = 'ended';
          gameState.message = `⏱️ ¡Tiempo agotado! Ganan las ${winner}`;
        }
      }
    }, 100);

    cleanup(() => clearInterval(interval));
  });

  // Click en casilla
  const handleSquareClick = $((file: number, rank: number) => {
    const engine = refs.engine;
    if (!engine || gameState.phase !== 'playing') return;
    if (gameState.isAIThinking) return;
    
    // Si es turno de la IA, no permitir mover
    if (settings.opponentType === 'ai' && gameState.currentTurn !== settings.playerColor) return;

    const clickedPos: Position = { file, rank };
    const engineBoard = engine.getBoard();
    const piece = engineBoard.getPieceAt(clickedPos);

    // Modo cuántico: seleccionar destinos
    if (gameState.isQuantumMode && gameState.selectedSquare) {
      const existingIndex = gameState.quantumTargets.findIndex(
        t => t.file === file && t.rank === rank
      );

      if (existingIndex >= 0) {
        gameState.quantumTargets = gameState.quantumTargets.filter((_, i) => i !== existingIndex);
      } else if (gameState.quantumTargets.length < 2) {
        gameState.quantumTargets = [...gameState.quantumTargets, clickedPos];
      }
      return;
    }

    // Sin pieza seleccionada
    if (!gameState.selectedSquare) {
      if (piece && piece.color === gameState.currentTurn) {
        gameState.selectedSquare = clickedPos;
        const allMoves = engine.getLegalMoves(settings.gameMode !== 'classical');
        gameState.validMoves = allMoves.filter(m => 
          m.from.file === file && m.from.rank === rank
        );
        gameState.message = `Pieza seleccionada: ${posToAlgebraic(clickedPos)}`;
      }
      return;
    }

    // Cambiar pieza seleccionada
    if (piece && piece.color === gameState.currentTurn) {
      gameState.selectedSquare = clickedPos;
      const allMoves = engine.getLegalMoves(settings.gameMode !== 'classical');
      gameState.validMoves = allMoves.filter(m => 
        m.from.file === file && m.from.rank === rank
      );
      gameState.quantumTargets = [];
      return;
    }

    // Intentar mover
    const selectedMove = gameState.validMoves.find(move => {
      if (!Array.isArray(move.to)) {
        return move.to.file === file && move.to.rank === rank;
      }
      return move.to.some(t => t.file === file && t.rank === rank);
    });

    if (selectedMove) {
      try {
        engine.makeMove(selectedMove);
        gameState.moveHistory = [...gameState.moveHistory, selectedMove.notation];
        
        if (refs.clock) {
          refs.clock.switchTurn();
        }
        
        // ===== INLINE: Sincronizar tablero =====
        const engineBoard2 = engine.getBoard();
        for (let r = 0; r < 8; r++) {
          for (let f = 0; f < 8; f++) {
            const p = engineBoard2.getPieceAt({ file: f, rank: r });
            if (p) {
              board.squares[r][f] = {
                type: p.type,
                color: p.color,
                isQuantum: p.positions.length > 1,
                probability: p.getProbability({ file: f, rank: r })
              };
            } else {
              board.squares[r][f] = null;
            }
          }
        }
        const state2 = engine.getGameState();
        console.log('Estado después del movimiento:', state2.status, 'Turno:', state2.currentTurn);
        gameState.currentTurn = state2.currentTurn;
        gameState.gameStatus = state2.status as string;
        
        // Actualizar piezas capturadas
        const capturedPieces = engine.getCapturedPieces();
        captured.white = capturedPieces.white.map(cp => ({
          type: cp.type,
          color: cp.color,
          isQuantum: false,
          probability: 1
        }));
        captured.black = capturedPieces.black.map(cp => ({
          type: cp.type,
          color: cp.color,
          isQuantum: false,
          probability: 1
        }));

        // Actualizar mensaje basado en estado
        if (state2.status === GameStatus.CHECKMATE) {
          const winner = state2.currentTurn === Color.WHITE ? 'Negras' : 'Blancas';
          gameState.winner = winner;
          gameState.phase = 'ended';
          gameState.message = `👑 ¡Jaque Mate! Ganan las ${winner}`;
          if (refs.clock) refs.clock.pause();
        } else if (state2.status === GameStatus.STALEMATE) {
          gameState.phase = 'ended';
          gameState.message = '🤝 ¡Tablas por ahogado!';
          if (refs.clock) refs.clock.pause();
        } else if (state2.status === GameStatus.CHECK) {
          const color = state2.currentTurn === Color.WHITE ? 'Blancas' : 'Negras';
          gameState.message = `⚠️ ¡Jaque! ${color} deben defenderse.`;
        } else {
          const color = state2.currentTurn === Color.WHITE ? 'Blancas' : 'Negras';
          gameState.message = `Turno de ${color}`;
        }
        updateCounter.value++;

        // Actualizar análisis si están activos
        if (gameState.showTacticalPanel && refs.tacticalAnalyzer) {
          refs.tacticalAnalyzer.setBoard(engine.getBoard());
          gameState.tacticalAnalysis = refs.tacticalAnalyzer.analyze(gameState.currentTurn);
        }
        if (gameState.showPositionalPanel && refs.positionalEvaluator) {
          refs.positionalEvaluator.setBoard(engine.getBoard());
          gameState.positionalEval = refs.positionalEvaluator.evaluate(gameState.currentTurn);
        }

        gameState.selectedSquare = null;
        gameState.validMoves = [];
        gameState.quantumTargets = [];

        // Turno de la IA
        if (settings.opponentType === 'ai' && gameState.phase === 'playing' && gameState.currentTurn !== settings.playerColor) {
          gameState.isAIThinking = true;
          gameState.message = '🤖 IA pensando...';
        }
      } catch {
        gameState.message = 'Movimiento inválido';
      }
    } else {
      gameState.selectedSquare = null;
      gameState.validMoves = [];
      gameState.quantumTargets = [];
    }
  });

  // Hacer movimiento de IA (después del click del jugador)
  // eslint-disable-next-line qwik/no-use-visible-task
  useVisibleTask$(({ track }) => {
    track(() => gameState.isAIThinking);
    
    if (gameState.isAIThinking && refs.engine && refs.ai) {
      const engine = refs.engine;
      const ai = refs.ai;
      
      setTimeout(() => {
        const result = ai.findBestMove();
        if (result.bestMove) {
          engine.makeMove(result.bestMove);
          gameState.moveHistory = [...gameState.moveHistory, result.bestMove.notation];
          
          if (refs.clock) {
            refs.clock.switchTurn();
          }
          
          // ===== INLINE: Sincronizar tablero =====
          const engineBoard3 = engine.getBoard();
          for (let r = 0; r < 8; r++) {
            for (let f = 0; f < 8; f++) {
              const p = engineBoard3.getPieceAt({ file: f, rank: r });
              if (p) {
                board.squares[r][f] = {
                  type: p.type,
                  color: p.color,
                  isQuantum: p.positions.length > 1,
                  probability: p.getProbability({ file: f, rank: r })
                };
              } else {
                board.squares[r][f] = null;
              }
            }
          }
          const state3 = engine.getGameState();
          gameState.currentTurn = state3.currentTurn;
          gameState.gameStatus = state3.status as string;
          
          // Actualizar piezas capturadas
          const capturedPieces = engine.getCapturedPieces();
          captured.white = capturedPieces.white.map(cp => ({
            type: cp.type,
            color: cp.color,
            isQuantum: false,
            probability: 1
          }));
          captured.black = capturedPieces.black.map(cp => ({
            type: cp.type,
            color: cp.color,
            isQuantum: false,
            probability: 1
          }));

          // Actualizar mensaje basado en estado
          if (state3.status === GameStatus.CHECKMATE) {
            const winner = state3.currentTurn === Color.WHITE ? 'Negras' : 'Blancas';
            gameState.winner = winner;
            gameState.phase = 'ended';
            gameState.message = `👑 ¡Jaque Mate! Ganan las ${winner}`;
            if (refs.clock) refs.clock.pause();
          } else if (state3.status === GameStatus.STALEMATE) {
            gameState.phase = 'ended';
            gameState.message = '🤝 ¡Tablas por ahogado!';
            if (refs.clock) refs.clock.pause();
          } else if (state3.status === GameStatus.CHECK) {
            const color = state3.currentTurn === Color.WHITE ? 'Blancas' : 'Negras';
            gameState.message = `⚠️ ¡Jaque! ${color} deben defenderse.`;
          } else {
            const color = state3.currentTurn === Color.WHITE ? 'Blancas' : 'Negras';
            gameState.message = `Turno de ${color}`;
          }
          updateCounter.value++;

          // Actualizar análisis si están activos
          if (gameState.showTacticalPanel && refs.tacticalAnalyzer) {
            refs.tacticalAnalyzer.setBoard(engine.getBoard());
            gameState.tacticalAnalysis = refs.tacticalAnalyzer.analyze(gameState.currentTurn);
          }
          if (gameState.showPositionalPanel && refs.positionalEvaluator) {
            refs.positionalEvaluator.setBoard(engine.getBoard());
            gameState.positionalEval = refs.positionalEvaluator.evaluate(gameState.currentTurn);
          }
        }
        gameState.isAIThinking = false;
      }, 500);
    }
  });

  // Ejecutar movimiento cuántico
  const executeQuantumMove = $(() => {
    const engine = refs.engine;
    if (!engine || !gameState.selectedSquare || gameState.quantumTargets.length !== 2) return;

    const allMoves = engine.getLegalMoves(true);
    const quantumMove = allMoves.find(m => {
      if (m.from.file !== gameState.selectedSquare!.file || m.from.rank !== gameState.selectedSquare!.rank) {
        return false;
      }
      if (!Array.isArray(m.to)) return false;
      const targets = m.to as Position[];
      if (targets.length !== 2) return false;
      return gameState.quantumTargets.every(target => 
        targets.some(t => t.file === target.file && t.rank === target.rank)
      );
    });

    if (quantumMove) {
      try {
        engine.makeMove(quantumMove);
        const fromNotation = posToAlgebraic(gameState.selectedSquare!);
        const targetNotation = gameState.quantumTargets.map(t => posToAlgebraic(t)).join('/');
        gameState.moveHistory = [...gameState.moveHistory, `${fromNotation}⟶${targetNotation}`];
        
        if (refs.clock) {
          refs.clock.switchTurn();
        }

        gameState.selectedSquare = null;
        gameState.validMoves = [];
        gameState.quantumTargets = [];
        gameState.isQuantumMode = false;
        
        // ===== INLINE: Sincronizar tablero =====
        const engineBoard4 = engine.getBoard();
        for (let r = 0; r < 8; r++) {
          for (let f = 0; f < 8; f++) {
            const p = engineBoard4.getPieceAt({ file: f, rank: r });
            if (p) {
              board.squares[r][f] = {
                type: p.type,
                color: p.color,
                isQuantum: p.positions.length > 1,
                probability: p.getProbability({ file: f, rank: r })
              };
            } else {
              board.squares[r][f] = null;
            }
          }
        }
        const state4 = engine.getGameState();
        gameState.currentTurn = state4.currentTurn;
        gameState.gameStatus = state4.status as string;
        
        if (state4.status === GameStatus.CHECK) {
          const color = state4.currentTurn === Color.WHITE ? 'Blancas' : 'Negras';
          gameState.message = `⚠️ ¡Jaque! ${color} deben defenderse.`;
        } else {
          const color = state4.currentTurn === Color.WHITE ? 'Blancas' : 'Negras';
          gameState.message = `Turno de ${color}`;
        }
        updateCounter.value++;
        
        // Turno de la IA si corresponde
        if (settings.opponentType === 'ai' && gameState.phase === 'playing' && gameState.currentTurn !== settings.playerColor) {
          gameState.isAIThinking = true;
          gameState.message = '🤖 IA pensando...';
        }
      } catch {
        gameState.message = 'Error en movimiento cuántico';
      }
    } else {
      gameState.message = 'No hay movimiento cuántico válido';
    }
  });

  // Rendirse
  const resign = $(() => {
    const winner = gameState.currentTurn === Color.WHITE ? 'Negras' : 'Blancas';
    gameState.winner = winner;
    gameState.phase = 'ended';
    gameState.message = `🏳️ Rendición. Ganan las ${winner}`;
    if (refs.clock) refs.clock.pause();
  });

  // Volver a configuración
  const backToConfig = $(() => {
    gameState.phase = 'config';
    if (refs.clock) refs.clock.pause();
  });

  // Toggle modo cuántico
  const toggleQuantumMode = $(() => {
    if (settings.gameMode === 'classical' || settings.gameMode === 'chess960') return;
    gameState.isQuantumMode = !gameState.isQuantumMode;
    gameState.quantumTargets = [];
    gameState.message = gameState.isQuantumMode 
      ? '⚛️ Modo Cuántico: Selecciona pieza y 2 destinos'
      : 'Modo normal';
  });

  // Toggle panel de análisis táctico
  const toggleTacticalPanel = $(() => {
    gameState.showTacticalPanel = !gameState.showTacticalPanel;
    if (gameState.showTacticalPanel && refs.engine && refs.tacticalAnalyzer) {
      refs.tacticalAnalyzer.setBoard(refs.engine.getBoard());
      gameState.tacticalAnalysis = refs.tacticalAnalyzer.analyze(gameState.currentTurn);
    }
  });

  // Toggle panel de evaluación posicional
  const togglePositionalPanel = $(() => {
    gameState.showPositionalPanel = !gameState.showPositionalPanel;
    if (gameState.showPositionalPanel && refs.engine && refs.positionalEvaluator) {
      refs.positionalEvaluator.setBoard(refs.engine.getBoard());
      gameState.positionalEval = refs.positionalEvaluator.evaluate(gameState.currentTurn);
    }
  });

  // Abrir modal de importar
  const openImportModal = $(() => {
    gameState.showImportModal = true;
    gameState.importText = '';
  });

  // Cerrar modal de importar
  const closeImportModal = $(() => {
    gameState.showImportModal = false;
    gameState.importText = '';
  });

  // Importar partida desde FEN, PGN o JSON (.chess.json)
  const importGame = $(() => {
    const text = gameState.importText.trim();
    if (!text) {
      gameState.message = '❌ No hay contenido para importar';
      return;
    }

    try {
      // Detectar formato
      const isFEN = /^[rnbqkpRNBQKP1-8/]+\s+[wb]\s+[KQkq-]+/.test(text);
      const isJSON = text.startsWith('{') && text.includes('"fen"');
      
      if (isJSON) {
        // Importar JSON (.chess.json)
        const engine = importGameFromJSON(text);
        refs.engine = noSerialize(engine);
        
        // Sincronizar tablero
        const engineBoard = engine.getBoard();
        for (let r = 0; r < 8; r++) {
          for (let f = 0; f < 8; f++) {
            const p = engineBoard.getPieceAt({ file: f, rank: r });
            if (p) {
              board.squares[r][f] = {
                type: p.type,
                color: p.color,
                isQuantum: p.positions.length > 1,
                probability: p.getProbability({ file: f, rank: r })
              };
            } else {
              board.squares[r][f] = null;
            }
          }
        }
        
        const state = engine.getGameState();
        gameState.currentTurn = state.currentTurn;
        gameState.gameStatus = state.status as string;
        gameState.phase = 'playing';
        // Restaurar historial de movimientos desde el estado del engine
        gameState.moveHistory = state.moveHistory.map(m => m.notation);
        gameState.message = `✅ Partida JSON importada (${state.moveHistory.length} movimientos)`;
        updateCounter.value++;
      } else if (isFEN) {
        // Importar FEN
        const engine = importGameFromFEN(text);
        refs.engine = noSerialize(engine);
        
        // Sincronizar tablero
        const engineBoard = engine.getBoard();
        for (let r = 0; r < 8; r++) {
          for (let f = 0; f < 8; f++) {
            const p = engineBoard.getPieceAt({ file: f, rank: r });
            if (p) {
              board.squares[r][f] = {
                type: p.type,
                color: p.color,
                isQuantum: p.positions.length > 1,
                probability: p.getProbability({ file: f, rank: r })
              };
            } else {
              board.squares[r][f] = null;
            }
          }
        }
        
        const state = engine.getGameState();
        gameState.currentTurn = state.currentTurn;
        gameState.gameStatus = state.status as string;
        gameState.phase = 'playing';
        gameState.message = '✅ Posición FEN importada';
        gameState.moveHistory = [];
        updateCounter.value++;
      } else {
        // Intentar parsear como PGN
        const pgnData = PGNSerializer.parse(text);
        const engine = new QuantumChessEngine(CLASSICAL_CONFIG);
        engine.newGame();
        
        // Reproducir movimientos
        for (const movPGN of pgnData.moves) {
          const movimientos = engine.getLegalMoves();
          const mov = movimientos.find(m => 
            m.notation === movPGN || 
            m.notation.replace(/-/g, '') === movPGN.replace(/-/g, '')
          );
          if (mov) {
            engine.makeMove(mov);
          }
        }
        
        refs.engine = noSerialize(engine);
        
        // Sincronizar tablero
        const engineBoard = engine.getBoard();
        for (let r = 0; r < 8; r++) {
          for (let f = 0; f < 8; f++) {
            const p = engineBoard.getPieceAt({ file: f, rank: r });
            if (p) {
              board.squares[r][f] = {
                type: p.type,
                color: p.color,
                isQuantum: p.positions.length > 1,
                probability: p.getProbability({ file: f, rank: r })
              };
            } else {
              board.squares[r][f] = null;
            }
          }
        }
        
        const state = engine.getGameState();
        gameState.currentTurn = state.currentTurn;
        gameState.gameStatus = state.status as string;
        gameState.phase = 'playing';
        gameState.message = `✅ PGN importado (${pgnData.moves.length} movimientos)`;
        gameState.moveHistory = pgnData.moves;
        updateCounter.value++;
      }
      
      gameState.showImportModal = false;
    } catch (err) {
      gameState.message = `❌ Error al importar: ${err}`;
    }
  });

  // Abrir modal de exportar
  const openExportModal = $(() => {
    if (!refs.engine) {
      gameState.message = '❌ No hay partida para exportar';
      return;
    }
    gameState.showExportModal = true;
    gameState.exportFormat = 'pgn';
    updateExportContent();
  });

  // Actualizar contenido exportado
  const updateExportContent = $(() => {
    if (!refs.engine) return;
    
    const metadata: GameMetadata = {
      event: 'Quantum Chess Web',
      site: 'Browser',
      date: new Date().toISOString().split('T')[0],
      white: settings.opponentType === 'ai' && settings.playerColor === Color.BLACK ? 'AI' : 'Player',
      black: settings.opponentType === 'ai' && settings.playerColor === Color.WHITE ? 'AI' : 'Player',
    };
    
    gameState.exportedContent = refs.engine.export(gameState.exportFormat, metadata);
  });

  // Cerrar modal de exportar
  const closeExportModal = $(() => {
    gameState.showExportModal = false;
    gameState.exportedContent = '';
  });

  // Copiar al portapapeles
  const copyToClipboard = $(() => {
    navigator.clipboard.writeText(gameState.exportedContent).then(() => {
      gameState.message = '✅ Copiado al portapapeles';
    }).catch(() => {
      gameState.message = '❌ Error al copiar';
    });
  });

  // Descargar archivo
  const downloadExport = $(() => {
    const blob = new Blob([gameState.exportedContent], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    // Usar extensión .chess.json para JSON
    const extension = gameState.exportFormat === 'json' ? 'chess.json' : gameState.exportFormat;
    const timestamp = new Date().toISOString().slice(0, 10);
    a.download = `partida_${timestamp}.${extension}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    gameState.message = '✅ Archivo descargado';
  });

  // ============================================
  // PUZZLES DE LICHESS
  // ============================================

  // Abrir modal de puzzles
  const openPuzzleModal = $(() => {
    gameState.showPuzzleModal = true;
  });

  // Cerrar modal de puzzles
  const closePuzzleModal = $(() => {
    gameState.showPuzzleModal = false;
    gameState.currentPuzzle = null;
    gameState.puzzleMoveIndex = 0;
  });

  // Cargar puzzle diario de Lichess
  const loadDailyPuzzle = $(async () => {
    gameState.puzzleLoading = true;
    gameState.message = '🌐 Cargando puzzle diario de Lichess...';
    
    try {
      const api = new LichessPuzzleAPI();
      const puzzle = await api.getDailyPuzzle();
      
      if (puzzle) {
        gameState.currentPuzzle = puzzle;
        gameState.puzzleSolution = puzzle.solution;
        gameState.puzzleMoveIndex = 0;
        
        // Cargar posición en el motor
        const engine = importGameFromFEN(puzzle.fen);
        refs.engine = noSerialize(engine);
        
        // Sincronizar tablero
        const engineBoard = engine.getBoard();
        for (let r = 0; r < 8; r++) {
          for (let f = 0; f < 8; f++) {
            const p = engineBoard.getPieceAt({ file: f, rank: r });
            if (p) {
              board.squares[r][f] = {
                type: p.type,
                color: p.color,
                isQuantum: p.positions.length > 1,
                probability: p.getProbability({ file: f, rank: r })
              };
            } else {
              board.squares[r][f] = null;
            }
          }
        }
        
        const state = engine.getGameState();
        gameState.currentTurn = state.currentTurn;
        gameState.gameStatus = state.status as string;
        gameState.phase = 'playing';
        
        const difficulty = PuzzleManager.getPuzzleDifficulty(puzzle.rating);
        const diffInfo = DIFFICULTY_RANGES[difficulty];
        gameState.message = `🧩 Puzzle Lichess - Rating: ${puzzle.rating} (${diffInfo.label}) - ${puzzle.toMove === Color.WHITE ? 'Blancas' : 'Negras'} juegan`;
        updateCounter.value++;
        gameState.showPuzzleModal = false;
      } else {
        gameState.message = '❌ No se pudo cargar el puzzle. Verifica tu conexión.';
      }
    } catch (err) {
      gameState.message = `❌ Error: ${err}`;
    } finally {
      gameState.puzzleLoading = false;
    }
  });

  // Funciones de verificación (síncronas para el render)
  const isValidDestination = (file: number, rank: number): boolean => {
    return gameState.validMoves.some(move => {
      if (Array.isArray(move.to)) {
        return move.to.some(t => t.file === file && t.rank === rank);
      }
      return move.to.file === file && move.to.rank === rank;
    });
  };

  const isQuantumTarget = (file: number, rank: number): boolean => {
    return gameState.quantumTargets.some(t => t.file === file && t.rank === rank);
  };

  const isSelected = (file: number, rank: number): boolean => {
    return gameState.selectedSquare?.file === file && gameState.selectedSquare?.rank === rank;
  };

  // ============================================
  // RENDER: PANTALLA DE CONFIGURACIÓN
  // ============================================
  
  if (gameState.phase === 'config') {
    return (
      <div class="quantum-chess-container">
        <div class="config-screen">
          <h1>♟ Ajedrez Cuántico</h1>
          <p class="subtitle">Configura tu partida</p>

          {/* Modo de Juego */}
          <div class="config-section">
            <h3>📋 Modo de Juego</h3>
            <div class="config-options">
              <button 
                class={`config-btn ${settings.gameMode === 'classical' ? 'active' : ''}`}
                onClick$={() => settings.gameMode = 'classical'}
              >
                <span class="icon">♟️</span>
                <span class="label">Clásico</span>
                <span class="desc">Sin mecánicas cuánticas</span>
              </button>
              <button 
                class={`config-btn ${settings.gameMode === 'quantum-basic' ? 'active' : ''}`}
                onClick$={() => settings.gameMode = 'quantum-basic'}
              >
                <span class="icon">⚛️</span>
                <span class="label">Cuántico Básico</span>
                <span class="desc">Solo SPLIT</span>
              </button>
              <button 
                class={`config-btn ${settings.gameMode === 'quantum-advanced' ? 'active' : ''}`}
                onClick$={() => settings.gameMode = 'quantum-advanced'}
              >
                <span class="icon">🔮</span>
                <span class="label">Cuántico Avanzado</span>
                <span class="desc">SPLIT + ENTANGLE</span>
              </button>
              <button 
                class={`config-btn ${settings.gameMode === 'quantum-expert' ? 'active' : ''}`}
                onClick$={() => settings.gameMode = 'quantum-expert'}
              >
                <span class="icon">🌌</span>
                <span class="label">Cuántico Experto</span>
                <span class="desc">Todas las mecánicas</span>
              </button>
              <button 
                class={`config-btn ${settings.gameMode === 'chess960' ? 'active' : ''}`}
                onClick$={() => settings.gameMode = 'chess960'}
              >
                <span class="icon">🎲</span>
                <span class="label">Chess960</span>
                <span class="desc">Fischer Random</span>
              </button>
              <button 
                class={`config-btn ${settings.gameMode === 'chess960-quantum-basic' ? 'active' : ''}`}
                onClick$={() => settings.gameMode = 'chess960-quantum-basic'}
              >
                <span class="icon">🎲⚛️</span>
                <span class="label">Chess960 + Cuántico</span>
                <span class="desc">Fischer Random + SPLIT</span>
              </button>
              <button 
                class={`config-btn ${settings.gameMode === 'chess960-quantum-advanced' ? 'active' : ''}`}
                onClick$={() => settings.gameMode = 'chess960-quantum-advanced'}
              >
                <span class="icon">🎲🔮</span>
                <span class="label">Chess960 + Avanzado</span>
                <span class="desc">Fischer + SPLIT + ENTANGLE</span>
              </button>
              <button 
                class={`config-btn ${settings.gameMode === 'chess960-quantum-expert' ? 'active' : ''}`}
                onClick$={() => settings.gameMode = 'chess960-quantum-expert'}
              >
                <span class="icon">🎲🌌</span>
                <span class="label">Chess960 + Experto</span>
                <span class="desc">Fischer + Todas las mecánicas</span>
              </button>
            </div>
          </div>

          {/* Oponente */}
          <div class="config-section">
            <h3>🎮 Oponente</h3>
            <div class="config-options horizontal">
              <button 
                class={`config-btn ${settings.opponentType === 'human' ? 'active' : ''}`}
                onClick$={() => settings.opponentType = 'human'}
              >
                <span class="icon">👥</span>
                <span class="label">vs Humano</span>
              </button>
              <button 
                class={`config-btn ${settings.opponentType === 'ai' ? 'active' : ''}`}
                onClick$={() => settings.opponentType = 'ai'}
              >
                <span class="icon">🤖</span>
                <span class="label">vs IA</span>
              </button>
            </div>
          </div>

          {/* Dificultad IA */}
          {settings.opponentType === 'ai' && (
            <div class="config-section">
              <h3>🧠 Dificultad de la IA</h3>
              <div class="config-options horizontal wrap">
                {[
                  { value: AIDifficulty.BEGINNER, label: 'Principiante', icon: '🌱' },
                  { value: AIDifficulty.EASY, label: 'Fácil', icon: '🟢' },
                  { value: AIDifficulty.MEDIUM, label: 'Media', icon: '🟡' },
                  { value: AIDifficulty.HARD, label: 'Difícil', icon: '🟠' },
                  { value: AIDifficulty.EXPERT, label: 'Experto', icon: '🔴' },
                  { value: AIDifficulty.MASTER, label: 'Maestro', icon: '👑' },
                ].map(({ value, label, icon }) => (
                  <button 
                    key={value}
                    class={`config-btn small ${settings.aiDifficulty === value ? 'active' : ''}`}
                    onClick$={() => settings.aiDifficulty = value}
                  >
                    <span class="icon">{icon}</span>
                    <span class="label">{label}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Color del jugador */}
          {settings.opponentType === 'ai' && (
            <div class="config-section">
              <h3>🎨 Tu Color</h3>
              <div class="config-options horizontal">
                <button 
                  class={`config-btn ${!settings.randomColor && settings.playerColor === Color.WHITE ? 'active' : ''}`}
                  onClick$={() => { settings.randomColor = false; settings.playerColor = Color.WHITE; }}
                >
                  <span class="icon">⚪</span>
                  <span class="label">Blancas</span>
                </button>
                <button 
                  class={`config-btn ${settings.randomColor ? 'active' : ''}`}
                  onClick$={() => { settings.randomColor = true; }}
                >
                  <span class="icon">🎲</span>
                  <span class="label">Aleatorio</span>
                </button>
                <button 
                  class={`config-btn ${!settings.randomColor && settings.playerColor === Color.BLACK ? 'active' : ''}`}
                  onClick$={() => { settings.randomColor = false; settings.playerColor = Color.BLACK; }}
                >
                  <span class="icon">⚫</span>
                  <span class="label">Negras</span>
                </button>
              </div>
            </div>
          )}

          {/* Control de Tiempo */}
          <div class="config-section">
            <h3>⏱️ Control de Tiempo</h3>
            <div class="config-options horizontal wrap">
              {[
                { value: 'unlimited' as TimeControlOption, label: 'Sin límite', icon: '∞' },
                { value: 'bullet-1' as TimeControlOption, label: '1+0', icon: '🚀' },
                { value: 'bullet-2' as TimeControlOption, label: '2+1', icon: '⚡' },
                { value: 'blitz-3' as TimeControlOption, label: '3+0', icon: '💨' },
                { value: 'blitz-5' as TimeControlOption, label: '5+0', icon: '🏃' },
                { value: 'blitz-5-3' as TimeControlOption, label: '5+3', icon: '🏃' },
                { value: 'rapid-10' as TimeControlOption, label: '10+0', icon: '🚶' },
                { value: 'rapid-15' as TimeControlOption, label: '15+10', icon: '🧘' },
                { value: 'classical-30' as TimeControlOption, label: '30+0', icon: '🏛️' },
              ].map(({ value, label, icon }) => (
                <button 
                  key={value}
                  class={`config-btn small ${settings.timeControl === value ? 'active' : ''}`}
                  onClick$={() => settings.timeControl = value}
                >
                  <span class="icon">{icon}</span>
                  <span class="label">{label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Botones de acción */}
          <div class="config-actions">
            <button class="start-btn" onClick$={startGame}>
              🎮 Iniciar Partida
            </button>
            <button class="import-btn" onClick$={openImportModal}>
              📥 Importar
            </button>
            <button class="puzzle-btn" onClick$={openPuzzleModal}>
              🧩 Puzzle Lichess
            </button>
          </div>
        </div>

        {/* Modal de Importar */}
        {gameState.showImportModal && (
          <div class="modal-overlay" onClick$={closeImportModal}>
            <div class="modal-content" onClick$={(e) => e.stopPropagation()}>
              <h2>📥 Importar Partida</h2>
              <p>Pega un FEN, PGN o JSON (.chess.json) para importar:</p>
              <textarea
                class="import-textarea"
                placeholder="Ejemplo FEN: rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1&#10;&#10;O pega un PGN completo o JSON (.chess.json)..."
                value={gameState.importText}
                onInput$={(e) => gameState.importText = (e.target as HTMLTextAreaElement).value}
              />
              <div class="modal-actions">
                <button class="btn btn-secondary" onClick$={closeImportModal}>
                  Cancelar
                </button>
                <button class="btn btn-primary" onClick$={importGame}>
                  Importar
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Modal de Puzzles de Lichess */}
        {gameState.showPuzzleModal && (
          <div class="modal-overlay" onClick$={closePuzzleModal}>
            <div class="modal-content puzzle-modal" onClick$={(e) => e.stopPropagation()}>
              <h2>🧩 Puzzles de Lichess</h2>
              <p>Resuelve puzzles de táctica directamente desde Lichess</p>
              
              <div class="puzzle-options">
                <button 
                  class="btn btn-primary puzzle-load-btn"
                  onClick$={loadDailyPuzzle}
                  disabled={gameState.puzzleLoading}
                >
                  {gameState.puzzleLoading ? '⏳ Cargando...' : '📅 Puzzle del Día'}
                </button>
                
                <div class="puzzle-info">
                  <p>🌐 Los puzzles se cargan de la API de Lichess</p>
                  <p>⭐ Incluyen rating y temas tácticos</p>
                  <p>💡 Usa el tablero para resolver el puzzle</p>
                </div>
              </div>
              
              <div class="modal-actions">
                <button class="btn btn-secondary" onClick$={closePuzzleModal}>
                  Cerrar
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ============================================
  // RENDER: PANTALLA DE JUEGO
  // ============================================
  
  return (
    <div class="quantum-chess-container">
      {/* Header */}
      <div class="game-header">
        <h1>♟ Ajedrez Cuántico</h1>
        <p class="game-message">{gameState.message}</p>
      </div>

      {/* Reloj */}
      {settings.timeControl !== 'unlimited' && (
        <div class="clock-container">
          <div class={`clock ${gameState.currentTurn === Color.BLACK ? 'active' : ''}`}>
            <span class="clock-label">⚫ Negras</span>
            <span class="clock-time">{formatTime(gameState.blackTime)}</span>
          </div>
          <div class={`clock ${gameState.currentTurn === Color.WHITE ? 'active' : ''}`}>
            <span class="clock-label">⚪ Blancas</span>
            <span class="clock-time">{formatTime(gameState.whiteTime)}</span>
          </div>
        </div>
      )}

      {/* Controles */}
      <div class="game-controls">
        <button class="btn btn-secondary" onClick$={backToConfig}>
          ⚙️ Configuración
        </button>
        {settings.gameMode !== 'classical' && settings.gameMode !== 'chess960' && gameState.phase === 'playing' && (
          <button 
            class={`btn ${gameState.isQuantumMode ? 'btn-quantum' : 'btn-secondary'}`}
            onClick$={toggleQuantumMode}
          >
            ⚛️ Modo Cuántico
          </button>
        )}
        {gameState.isQuantumMode && gameState.quantumTargets.length === 2 && (
          <button class="btn btn-quantum" onClick$={executeQuantumMove}>
            ✨ Ejecutar Split
          </button>
        )}
        <button 
          class={`btn ${gameState.showTacticalPanel ? 'btn-active' : 'btn-secondary'}`}
          onClick$={toggleTacticalPanel}
        >
          🎯 Táctico
        </button>
        <button 
          class={`btn ${gameState.showPositionalPanel ? 'btn-active' : 'btn-secondary'}`}
          onClick$={togglePositionalPanel}
        >
          📊 Posicional
        </button>
        <button class="btn btn-secondary" onClick$={openExportModal}>
          📤 Exportar
        </button>
        {gameState.phase === 'playing' && (
          <button class="btn btn-danger" onClick$={resign}>
            🏳️ Rendirse
          </button>
        )}
        {gameState.phase === 'ended' && (
          <button class="btn btn-primary" onClick$={startGame}>
            🔄 Nueva Partida
          </button>
        )}
      </div>

      {/* Layout principal */}
      <div class="game-layout">
        {/* Piezas capturadas - Negras */}
        <div class="captured-pieces captured-black">
          <h3>Capturadas</h3>
          <div class="pieces-row">
            {captured.black.map((piece, i) => (
              <span key={i} class="captured-piece">{getPieceSymbol(piece.type, piece.color)}</span>
            ))}
          </div>
        </div>

        {/* Tablero */}
        <div class="board-container">
          <div class="chess-board" data-update={updateCounter.value}>
            {[7, 6, 5, 4, 3, 2, 1, 0].map(rank => (
              <div key={rank} class="board-row">
                <span class="rank-label">{rank + 1}</span>
                {[0, 1, 2, 3, 4, 5, 6, 7].map(file => {
                  const squareData = board.squares[rank][file];
                  const isDark = (file + rank) % 2 === 0;
                  const selected = isSelected(file, rank);
                  const quantumTarget = isQuantumTarget(file, rank);
                  const validDest = isValidDestination(file, rank);
                  
                  return (
                    <div
                      key={file}
                      class={[
                        'square',
                        isDark ? 'dark' : 'light',
                        selected ? 'selected' : '',
                        quantumTarget ? 'quantum-target' : '',
                        validDest ? 'valid-destination' : '',
                        squareData?.isQuantum ? 'superposition' : '',
                      ].filter(Boolean).join(' ')}
                      onClick$={() => handleSquareClick(file, rank)}
                    >
                      {squareData && (
                        <span 
                          class={[
                            'piece',
                            squareData.color === Color.WHITE ? 'white-piece' : 'black-piece',
                            squareData.isQuantum ? 'quantum-piece' : '',
                          ].filter(Boolean).join(' ')}
                        >
                          {getPieceSymbol(squareData.type, squareData.color)}
                          {squareData.isQuantum && squareData.probability < 1 && (
                            <span class="probability">
                              {Math.round(squareData.probability * 100)}%
                            </span>
                          )}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            ))}
            <div class="file-labels">
              <span></span>
              {['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'].map(f => (
                <span key={f} class="file-label">{f}</span>
              ))}
            </div>
          </div>
        </div>

        {/* Piezas capturadas - Blancas */}
        <div class="captured-pieces captured-white">
          <h3>Capturadas</h3>
          <div class="pieces-row">
            {captured.white.map((piece, i) => (
              <span key={i} class="captured-piece">{getPieceSymbol(piece.type, piece.color)}</span>
            ))}
          </div>
        </div>
      </div>

      {/* Historial */}
      <div class="move-history">
        <h3>📜 Movimientos</h3>
        <div class="history-list">
          {gameState.moveHistory.map((move, i) => (
            <span key={i} class="move-entry">
              {Math.floor(i / 2) + 1}{i % 2 === 0 ? '.' : '...'} {move}
            </span>
          ))}
        </div>
      </div>

      {/* Panel de Análisis Táctico */}
      {gameState.showTacticalPanel && (
        <div class="analysis-panel tactical-panel">
          <h3>🎯 Análisis Táctico</h3>
          {gameState.tacticalAnalysis ? (
            <div class="tactical-content">
              {gameState.tacticalAnalysis.tactics.length > 0 && (
                <div class="tactic-section">
                  <h4>⚔️ Tácticas Disponibles ({gameState.tacticalAnalysis.tactics.length})</h4>
                  {gameState.tacticalAnalysis.tactics.slice(0, 5).map((tactic: any, i: number) => (
                    <div key={i} class={`tactic-item ${tactic.type}`}>
                      {tactic.description || tactic.type}
                    </div>
                  ))}
                </div>
              )}
              {gameState.tacticalAnalysis.threats.length > 0 && (
                <div class="tactic-section">
                  <h4>⚠️ Amenazas ({gameState.tacticalAnalysis.threats.length})</h4>
                  {gameState.tacticalAnalysis.threats.slice(0, 5).map((threat: any, i: number) => (
                    <div key={i} class="tactic-item threat">
                      {threat.description || threat.type}
                    </div>
                  ))}
                </div>
              )}
              {gameState.tacticalAnalysis.hangingPieces.length > 0 && (
                <div class="tactic-section">
                  <h4>🎯 Piezas Colgando ({gameState.tacticalAnalysis.hangingPieces.length})</h4>
                  {gameState.tacticalAnalysis.hangingPieces.map((hp: any, i: number) => (
                    <div key={i} class="tactic-item hanging">
                      Pieza vulnerable detectada
                    </div>
                  ))}
                </div>
              )}
              {gameState.tacticalAnalysis.tactics.length === 0 &&
               gameState.tacticalAnalysis.threats.length === 0 &&
               gameState.tacticalAnalysis.hangingPieces.length === 0 && (
                <p class="no-tactics">No hay tácticas detectadas</p>
              )}
              <div class="tactical-score">
                Score Táctico: {gameState.tacticalAnalysis.score}
              </div>
            </div>
          ) : (
            <p class="loading">Analizando posición...</p>
          )}
        </div>
      )}

      {/* Panel de Evaluación Posicional */}
      {gameState.showPositionalPanel && (
        <div class="analysis-panel positional-panel">
          <h3>📊 Evaluación Posicional</h3>
          {gameState.positionalEval ? (
            <div class="positional-content">
              <div class="eval-total">
                <span class="eval-label">Evaluación Total:</span>
                <span class={`eval-value ${gameState.positionalEval.total > 0 ? 'positive' : gameState.positionalEval.total < 0 ? 'negative' : ''}`}>
                  {gameState.positionalEval.total > 0 ? '+' : ''}{gameState.positionalEval.total.toFixed(2)}
                </span>
              </div>
              <div class="eval-breakdown">
                <div class="eval-item">
                  <span>♟ Material:</span>
                  <span>{gameState.positionalEval.material?.toFixed(2) ?? '0.00'}</span>
                </div>
                <div class="eval-item">
                  <span>⬜ Control del Centro:</span>
                  <span>{gameState.positionalEval.centerControl?.toFixed(2) ?? '0.00'}</span>
                </div>
                <div class="eval-item">
                  <span>👑 Seguridad del Rey:</span>
                  <span>{gameState.positionalEval.kingSafety?.toFixed(2) ?? '0.00'}</span>
                </div>
                <div class="eval-item">
                  <span>🏃 Actividad de Piezas:</span>
                  <span>{gameState.positionalEval.pieceActivity?.toFixed(2) ?? '0.00'}</span>
                </div>
                <div class="eval-item">
                  <span>♙ Estructura de Peones:</span>
                  <span>{gameState.positionalEval.pawnStructure?.toFixed(2) ?? '0.00'}</span>
                </div>
                <div class="eval-item">
                  <span>📏 Espacio:</span>
                  <span>{gameState.positionalEval.space?.toFixed(2) ?? '0.00'}</span>
                </div>
              </div>
            </div>
          ) : (
            <p class="loading">Evaluando posición...</p>
          )}
        </div>
      )}

      {/* Status bar */}
      <div class="status-bar">
        <span class={`turn-indicator ${gameState.currentTurn === Color.WHITE ? 'white-turn' : 'black-turn'}`}>
          {gameState.currentTurn === Color.WHITE ? '⚪' : '⚫'} Turno
        </span>
        <span class={`status ${gameState.gameStatus}`}>
          {gameState.gameStatus === 'ongoing' && '▶️ En curso'}
          {gameState.gameStatus === 'check' && '⚠️ Jaque'}
          {gameState.gameStatus === 'checkmate' && '👑 Jaque Mate'}
          {gameState.gameStatus === 'stalemate' && '🤝 Tablas'}
        </span>
        {gameState.isAIThinking && <span class="ai-thinking">🤔 Pensando...</span>}
      </div>

      {/* Modal de Exportar */}
      {gameState.showExportModal && (
        <div class="modal-overlay" onClick$={closeExportModal}>
          <div class="modal-content export-modal" onClick$={(e) => e.stopPropagation()}>
            <h2>📤 Exportar Partida</h2>
            
            <div class="export-format-selector">
              <button 
                class={`format-btn ${gameState.exportFormat === 'fen' ? 'active' : ''}`}
                onClick$={() => { gameState.exportFormat = 'fen'; updateExportContent(); }}
              >
                FEN
              </button>
              <button 
                class={`format-btn ${gameState.exportFormat === 'pgn' ? 'active' : ''}`}
                onClick$={() => { gameState.exportFormat = 'pgn'; updateExportContent(); }}
              >
                PGN
              </button>
              <button 
                class={`format-btn ${gameState.exportFormat === 'json' ? 'active' : ''}`}
                onClick$={() => { gameState.exportFormat = 'json'; updateExportContent(); }}
              >
                JSON
              </button>
            </div>
            
            <textarea
              class="export-textarea"
              value={gameState.exportedContent}
              readOnly
            />
            
            <div class="modal-actions">
              <button class="btn btn-secondary" onClick$={closeExportModal}>
                Cerrar
              </button>
              <button class="btn btn-secondary" onClick$={copyToClipboard}>
                📋 Copiar
              </button>
              <button class="btn btn-primary" onClick$={downloadExport}>
                💾 Descargar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
});

export default ChessBoard;
