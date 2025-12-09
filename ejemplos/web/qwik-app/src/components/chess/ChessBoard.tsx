import { component$, useSignal, useStore, $, useVisibleTask$, noSerialize, type NoSerialize } from '@builder.io/qwik';

// Importamos directamente de los archivos fuente
import { Color, PieceType, CLASSICAL_CONFIG, BEGINNER_CONFIG, ADVANCED_CONFIG, EXPERT_CONFIG } from 'chess-engine';
import type { Position, GameConfig } from 'chess-engine';
import type { GeneratedMove } from 'chess-engine';
import { QuantumChessEngine, GameStatus } from 'chess-engine';
import { ChessAI, AIDifficulty, createAIWithDifficulty } from 'chess-engine';
import { ChessClock, BULLET_1_0, BULLET_2_1, BLITZ_3_0, BLITZ_5_0, BLITZ_5_3, RAPID_10_0, RAPID_15_10, CLASSICAL_30_0 } from 'chess-engine';
import type { TimeControlConfig } from 'chess-engine';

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

type GameModeType = 'classical' | 'quantum-basic' | 'quantum-advanced' | 'quantum-expert';
type OpponentType = 'human' | 'ai';
type TimeControlOption = 'unlimited' | 'bullet-1' | 'bullet-2' | 'blitz-3' | 'blitz-5' | 'blitz-5-3' | 'rapid-10' | 'rapid-15' | 'classical-30';

interface GameSettings {
  gameMode: GameModeType;
  opponentType: OpponentType;
  aiDifficulty: AIDifficulty;
  timeControl: TimeControlOption;
  playerColor: Color;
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
  });
  
  // Configuración
  const settings = useStore<GameSettings>({
    gameMode: 'classical',
    opponentType: 'ai',
    aiDifficulty: AIDifficulty.MEDIUM,
    timeControl: 'unlimited',
    playerColor: Color.WHITE,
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
    // Crear motor
    const gameConfig = getGameConfig(settings.gameMode);
    const engine = new QuantumChessEngine(gameConfig);
    engine.newGame();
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

    // Resetear estado
    gameState.phase = 'playing';
    gameState.selectedSquare = null;
    gameState.validMoves = [];
    gameState.moveHistory = [];
    gameState.isQuantumMode = false;
    gameState.quantumTargets = [];
    gameState.isAIThinking = false;
    gameState.winner = null;

    // Nombre del modo
    const modeNames: Record<GameModeType, string> = {
      'classical': 'Clásico',
      'quantum-basic': 'Cuántico Básico',
      'quantum-advanced': 'Cuántico Avanzado',
      'quantum-expert': 'Cuántico Experto'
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
    if (settings.gameMode === 'classical') return;
    gameState.isQuantumMode = !gameState.isQuantumMode;
    gameState.quantumTargets = [];
    gameState.message = gameState.isQuantumMode 
      ? '⚛️ Modo Cuántico: Selecciona pieza y 2 destinos'
      : 'Modo normal';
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
                  class={`config-btn ${settings.playerColor === Color.WHITE ? 'active' : ''}`}
                  onClick$={() => settings.playerColor = Color.WHITE}
                >
                  <span class="icon">⚪</span>
                  <span class="label">Blancas</span>
                </button>
                <button 
                  class={`config-btn ${settings.playerColor === Color.BLACK ? 'active' : ''}`}
                  onClick$={() => settings.playerColor = Color.BLACK}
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

          {/* Botón Iniciar */}
          <button class="start-btn" onClick$={startGame}>
            🎮 Iniciar Partida
          </button>
        </div>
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
        {settings.gameMode !== 'classical' && gameState.phase === 'playing' && (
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
    </div>
  );
});

export default ChessBoard;
