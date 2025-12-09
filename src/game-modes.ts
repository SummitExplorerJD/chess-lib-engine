/**
 * Modos de Juego Preconfigurados para Motor de Ajedrez Cuántico
 * 
 * Combina configuraciones de:
 * - Reglas cuánticas (GameConfig)
 * - Control de tiempo (TimeControlConfig)
 * - IA (AIConfig / AIDifficulty)
 */

import { 
  GameConfig, 
  QuantumDifficulty,
  GameMode,
  DEFAULT_CONFIG,
  CLASSICAL_CONFIG,
  BEGINNER_CONFIG,
  ADVANCED_CONFIG,
  EXPERT_CONFIG
} from './types';

import {
  TimeControlConfig,
  TimeControlMode,
  BULLET_1_0,
  BULLET_1_1,
  BULLET_2_1,
  BLITZ_3_0,
  BLITZ_3_2,
  BLITZ_5_0,
  BLITZ_5_3,
  RAPID_10_0,
  RAPID_10_5,
  RAPID_15_10,
  CLASSICAL_30_0,
  CLASSICAL_30_30,
  CLASSICAL_90_30,
  UNLIMITED_TIME,
  MOVE_10S,
  MOVE_30S
} from './chess-clock';

import { AIDifficulty } from './ai';

// ============================================
// TIPOS E INTERFACES
// ============================================

/** Tipo de oponente */
export enum OpponentType {
  /** Jugador humano local */
  HUMAN_LOCAL = 'human_local',
  /** Jugador humano remoto (futuro) */
  HUMAN_REMOTE = 'human_remote',
  /** IA del motor */
  AI = 'ai',
  /** Sin oponente (análisis) */
  ANALYSIS = 'analysis'
}

/** Categoría del modo de juego */
export enum GameModeCategory {
  /** Ajedrez clásico tradicional */
  CLASSICAL = 'classical',
  /** Ajedrez cuántico */
  QUANTUM = 'quantum',
  /** Modos rápidos */
  SPEED = 'speed',
  /** Puzzles y entrenamiento */
  TRAINING = 'training',
  /** Modos personalizados */
  CUSTOM = 'custom',
  /** Modos divertidos/casuales */
  FUN = 'fun'
}

/** Configuración completa de un modo de juego */
export interface GameModeConfig {
  /** ID único del modo */
  id: string;
  /** Nombre del modo */
  name: string;
  /** Descripción del modo */
  description: string;
  /** Categoría */
  category: GameModeCategory;
  /** Icono/emoji */
  icon: string;
  
  /** Configuración de reglas cuánticas */
  gameConfig: GameConfig;
  
  /** Control de tiempo (null = sin límite) */
  timeControl: TimeControlConfig | null;
  
  /** Configuración de oponente */
  opponent: {
    type: OpponentType;
    /** Dificultad de IA (si aplica) */
    aiDifficulty?: AIDifficulty;
    /** Profundidad personalizada de IA */
    aiDepth?: number;
    /** IA usa movimientos cuánticos */
    aiUsesQuantum?: boolean;
  };
  
  /** Opciones adicionales */
  options?: {
    /** Permitir deshacer movimientos */
    allowUndo?: boolean;
    /** Mostrar sugerencias */
    showHints?: boolean;
    /** Mostrar evaluación */
    showEvaluation?: boolean;
    /** Auto-flip del tablero */
    autoFlip?: boolean;
    /** Confirmar movimientos */
    confirmMoves?: boolean;
  };
}

/** Información resumida de un modo */
export interface GameModeInfo {
  id: string;
  name: string;
  description: string;
  category: GameModeCategory;
  icon: string;
  timeDescription: string;
  quantumLevel: string;
  opponentDescription: string;
}

// ============================================
// MODOS CLÁSICOS
// ============================================

/** Ajedrez clásico vs humano - Sin límite de tiempo */
export const CLASSICAL_VS_HUMAN: GameModeConfig = {
  id: 'classical-vs-human',
  name: 'Clásico vs Humano',
  description: 'Ajedrez tradicional contra otro jugador',
  category: GameModeCategory.CLASSICAL,
  icon: '♟️',
  gameConfig: CLASSICAL_CONFIG,
  timeControl: null,
  opponent: {
    type: OpponentType.HUMAN_LOCAL
  },
  options: {
    allowUndo: true,
    showHints: false,
    autoFlip: true
  }
};

/** Ajedrez clásico vs IA fácil */
export const CLASSICAL_VS_AI_EASY: GameModeConfig = {
  id: 'classical-vs-ai-easy',
  name: 'Clásico vs IA (Fácil)',
  description: 'Ajedrez tradicional contra IA principiante',
  category: GameModeCategory.CLASSICAL,
  icon: '🤖',
  gameConfig: CLASSICAL_CONFIG,
  timeControl: null,
  opponent: {
    type: OpponentType.AI,
    aiDifficulty: AIDifficulty.EASY,
    aiUsesQuantum: false
  },
  options: {
    allowUndo: true,
    showHints: true,
    showEvaluation: true
  }
};

/** Ajedrez clásico vs IA medio */
export const CLASSICAL_VS_AI_MEDIUM: GameModeConfig = {
  id: 'classical-vs-ai-medium',
  name: 'Clásico vs IA (Medio)',
  description: 'Ajedrez tradicional contra IA intermedia',
  category: GameModeCategory.CLASSICAL,
  icon: '🤖',
  gameConfig: CLASSICAL_CONFIG,
  timeControl: null,
  opponent: {
    type: OpponentType.AI,
    aiDifficulty: AIDifficulty.MEDIUM,
    aiUsesQuantum: false
  },
  options: {
    allowUndo: false,
    showHints: false,
    showEvaluation: true
  }
};

/** Ajedrez clásico vs IA difícil */
export const CLASSICAL_VS_AI_HARD: GameModeConfig = {
  id: 'classical-vs-ai-hard',
  name: 'Clásico vs IA (Difícil)',
  description: 'Ajedrez tradicional contra IA avanzada',
  category: GameModeCategory.CLASSICAL,
  icon: '🤖',
  gameConfig: CLASSICAL_CONFIG,
  timeControl: null,
  opponent: {
    type: OpponentType.AI,
    aiDifficulty: AIDifficulty.HARD,
    aiUsesQuantum: false
  },
  options: {
    allowUndo: false,
    showHints: false,
    showEvaluation: false
  }
};

/** Ajedrez clásico vs IA experta */
export const CLASSICAL_VS_AI_EXPERT: GameModeConfig = {
  id: 'classical-vs-ai-expert',
  name: 'Clásico vs IA (Experto)',
  description: 'Ajedrez tradicional contra IA de alto nivel',
  category: GameModeCategory.CLASSICAL,
  icon: '🧠',
  gameConfig: CLASSICAL_CONFIG,
  timeControl: null,
  opponent: {
    type: OpponentType.AI,
    aiDifficulty: AIDifficulty.EXPERT,
    aiUsesQuantum: false
  },
  options: {
    allowUndo: false,
    showHints: false,
    showEvaluation: false
  }
};

// ============================================
// MODOS CUÁNTICOS
// ============================================

/** Ajedrez cuántico para principiantes */
export const QUANTUM_BEGINNER: GameModeConfig = {
  id: 'quantum-beginner',
  name: 'Cuántico Principiante',
  description: 'Introducción al ajedrez cuántico con reglas simplificadas',
  category: GameModeCategory.QUANTUM,
  icon: '⚛️',
  gameConfig: BEGINNER_CONFIG,
  timeControl: null,
  opponent: {
    type: OpponentType.HUMAN_LOCAL
  },
  options: {
    allowUndo: true,
    showHints: true,
    showEvaluation: true
  }
};

/** Ajedrez cuántico estándar vs humano */
export const QUANTUM_VS_HUMAN: GameModeConfig = {
  id: 'quantum-vs-human',
  name: 'Cuántico vs Humano',
  description: 'Ajedrez cuántico completo contra otro jugador',
  category: GameModeCategory.QUANTUM,
  icon: '⚛️',
  gameConfig: DEFAULT_CONFIG,
  timeControl: null,
  opponent: {
    type: OpponentType.HUMAN_LOCAL
  },
  options: {
    allowUndo: true,
    showHints: false,
    autoFlip: true
  }
};

/** Ajedrez cuántico avanzado */
export const QUANTUM_ADVANCED: GameModeConfig = {
  id: 'quantum-advanced',
  name: 'Cuántico Avanzado',
  description: 'Ajedrez cuántico con todas las características',
  category: GameModeCategory.QUANTUM,
  icon: '🔮',
  gameConfig: ADVANCED_CONFIG,
  timeControl: null,
  opponent: {
    type: OpponentType.HUMAN_LOCAL
  },
  options: {
    allowUndo: false,
    showHints: false
  }
};

/** Ajedrez cuántico experto */
export const QUANTUM_EXPERT: GameModeConfig = {
  id: 'quantum-expert',
  name: 'Cuántico Experto',
  description: 'Máxima complejidad cuántica',
  category: GameModeCategory.QUANTUM,
  icon: '🌌',
  gameConfig: EXPERT_CONFIG,
  timeControl: null,
  opponent: {
    type: OpponentType.HUMAN_LOCAL
  },
  options: {
    allowUndo: false,
    showHints: false
  }
};

/** Ajedrez cuántico vs IA fácil */
export const QUANTUM_VS_AI_EASY: GameModeConfig = {
  id: 'quantum-vs-ai-easy',
  name: 'Cuántico vs IA (Fácil)',
  description: 'Ajedrez cuántico contra IA principiante',
  category: GameModeCategory.QUANTUM,
  icon: '⚛️🤖',
  gameConfig: BEGINNER_CONFIG,
  timeControl: null,
  opponent: {
    type: OpponentType.AI,
    aiDifficulty: AIDifficulty.EASY,
    aiUsesQuantum: true
  },
  options: {
    allowUndo: true,
    showHints: true
  }
};

/** Ajedrez cuántico vs IA medio */
export const QUANTUM_VS_AI_MEDIUM: GameModeConfig = {
  id: 'quantum-vs-ai-medium',
  name: 'Cuántico vs IA (Medio)',
  description: 'Ajedrez cuántico contra IA que usa superposición',
  category: GameModeCategory.QUANTUM,
  icon: '⚛️🤖',
  gameConfig: DEFAULT_CONFIG,
  timeControl: null,
  opponent: {
    type: OpponentType.AI,
    aiDifficulty: AIDifficulty.MEDIUM,
    aiUsesQuantum: true
  },
  options: {
    allowUndo: false,
    showHints: false
  }
};

/** Ajedrez cuántico vs IA difícil */
export const QUANTUM_VS_AI_HARD: GameModeConfig = {
  id: 'quantum-vs-ai-hard',
  name: 'Cuántico vs IA (Difícil)',
  description: 'IA experta en mecánica cuántica',
  category: GameModeCategory.QUANTUM,
  icon: '⚛️🧠',
  gameConfig: ADVANCED_CONFIG,
  timeControl: null,
  opponent: {
    type: OpponentType.AI,
    aiDifficulty: AIDifficulty.HARD,
    aiUsesQuantum: true
  },
  options: {
    allowUndo: false,
    showHints: false
  }
};

// ============================================
// MODOS RÁPIDOS (SPEED)
// ============================================

/** Bullet 1+0 clásico */
export const BULLET_1_CLASSICAL: GameModeConfig = {
  id: 'bullet-1-classical',
  name: 'Bullet 1+0',
  description: '1 minuto sin incremento - ¡Velocidad máxima!',
  category: GameModeCategory.SPEED,
  icon: '🚀',
  gameConfig: CLASSICAL_CONFIG,
  timeControl: BULLET_1_0,
  opponent: {
    type: OpponentType.HUMAN_LOCAL
  },
  options: {
    allowUndo: false,
    confirmMoves: false
  }
};

/** Bullet 2+1 clásico */
export const BULLET_2_CLASSICAL: GameModeConfig = {
  id: 'bullet-2-classical',
  name: 'Bullet 2+1',
  description: '2 minutos + 1s incremento',
  category: GameModeCategory.SPEED,
  icon: '⚡',
  gameConfig: CLASSICAL_CONFIG,
  timeControl: BULLET_2_1,
  opponent: {
    type: OpponentType.HUMAN_LOCAL
  },
  options: {
    allowUndo: false
  }
};

/** Blitz 3+0 clásico */
export const BLITZ_3_CLASSICAL: GameModeConfig = {
  id: 'blitz-3-classical',
  name: 'Blitz 3+0',
  description: '3 minutos sin incremento',
  category: GameModeCategory.SPEED,
  icon: '⚡',
  gameConfig: CLASSICAL_CONFIG,
  timeControl: BLITZ_3_0,
  opponent: {
    type: OpponentType.HUMAN_LOCAL
  }
};

/** Blitz 3+2 clásico */
export const BLITZ_3_2_CLASSICAL: GameModeConfig = {
  id: 'blitz-3-2-classical',
  name: 'Blitz 3+2',
  description: '3 minutos + 2s incremento',
  category: GameModeCategory.SPEED,
  icon: '⚡',
  gameConfig: CLASSICAL_CONFIG,
  timeControl: BLITZ_3_2,
  opponent: {
    type: OpponentType.HUMAN_LOCAL
  }
};

/** Blitz 5+0 clásico */
export const BLITZ_5_CLASSICAL: GameModeConfig = {
  id: 'blitz-5-classical',
  name: 'Blitz 5+0',
  description: '5 minutos sin incremento',
  category: GameModeCategory.SPEED,
  icon: '⚡',
  gameConfig: CLASSICAL_CONFIG,
  timeControl: BLITZ_5_0,
  opponent: {
    type: OpponentType.HUMAN_LOCAL
  }
};

/** Blitz 5+3 clásico - El más popular */
export const BLITZ_5_3_CLASSICAL: GameModeConfig = {
  id: 'blitz-5-3-classical',
  name: 'Blitz 5+3 ⭐',
  description: '5 minutos + 3s incremento - ¡El más popular!',
  category: GameModeCategory.SPEED,
  icon: '⭐',
  gameConfig: CLASSICAL_CONFIG,
  timeControl: BLITZ_5_3,
  opponent: {
    type: OpponentType.HUMAN_LOCAL
  }
};

/** Rapid 10+0 clásico */
export const RAPID_10_CLASSICAL: GameModeConfig = {
  id: 'rapid-10-classical',
  name: 'Rápido 10+0',
  description: '10 minutos sin incremento',
  category: GameModeCategory.SPEED,
  icon: '🏃',
  gameConfig: CLASSICAL_CONFIG,
  timeControl: RAPID_10_0,
  opponent: {
    type: OpponentType.HUMAN_LOCAL
  }
};

/** Rapid 15+10 clásico */
export const RAPID_15_10_CLASSICAL: GameModeConfig = {
  id: 'rapid-15-10-classical',
  name: 'Rápido 15+10',
  description: '15 minutos + 10s incremento',
  category: GameModeCategory.SPEED,
  icon: '🏃',
  gameConfig: CLASSICAL_CONFIG,
  timeControl: RAPID_15_10,
  opponent: {
    type: OpponentType.HUMAN_LOCAL
  }
};

/** Classical 30+0 */
export const CLASSICAL_30_MODE: GameModeConfig = {
  id: 'classical-30',
  name: 'Clásico 30 min',
  description: '30 minutos - Partida seria',
  category: GameModeCategory.SPEED,
  icon: '🏆',
  gameConfig: CLASSICAL_CONFIG,
  timeControl: CLASSICAL_30_0,
  opponent: {
    type: OpponentType.HUMAN_LOCAL
  }
};

/** Blitz 5+3 cuántico */
export const BLITZ_5_3_QUANTUM: GameModeConfig = {
  id: 'blitz-5-3-quantum',
  name: 'Blitz Cuántico 5+3',
  description: 'Blitz con mecánica cuántica',
  category: GameModeCategory.SPEED,
  icon: '⚛️⚡',
  gameConfig: DEFAULT_CONFIG,
  timeControl: BLITZ_5_3,
  opponent: {
    type: OpponentType.HUMAN_LOCAL
  }
};

/** Bullet vs IA */
export const BULLET_VS_AI: GameModeConfig = {
  id: 'bullet-vs-ai',
  name: 'Bullet vs IA',
  description: 'Bullet 2+1 contra IA rápida',
  category: GameModeCategory.SPEED,
  icon: '🤖⚡',
  gameConfig: CLASSICAL_CONFIG,
  timeControl: BULLET_2_1,
  opponent: {
    type: OpponentType.AI,
    aiDifficulty: AIDifficulty.MEDIUM,
    aiUsesQuantum: false
  }
};

// ============================================
// MODOS DE ENTRENAMIENTO
// ============================================

/** Modo análisis - Sin oponente */
export const ANALYSIS_MODE: GameModeConfig = {
  id: 'analysis',
  name: 'Modo Análisis',
  description: 'Analiza posiciones sin oponente',
  category: GameModeCategory.TRAINING,
  icon: '🔍',
  gameConfig: CLASSICAL_CONFIG,
  timeControl: null,
  opponent: {
    type: OpponentType.ANALYSIS
  },
  options: {
    allowUndo: true,
    showHints: true,
    showEvaluation: true
  }
};

/** Práctica de aperturas */
export const OPENING_PRACTICE: GameModeConfig = {
  id: 'opening-practice',
  name: 'Práctica de Aperturas',
  description: 'Practica aperturas con sugerencias',
  category: GameModeCategory.TRAINING,
  icon: '📖',
  gameConfig: CLASSICAL_CONFIG,
  timeControl: null,
  opponent: {
    type: OpponentType.AI,
    aiDifficulty: AIDifficulty.EASY,
    aiUsesQuantum: false
  },
  options: {
    allowUndo: true,
    showHints: true,
    showEvaluation: true
  }
};

/** Práctica de finales */
export const ENDGAME_PRACTICE: GameModeConfig = {
  id: 'endgame-practice',
  name: 'Práctica de Finales',
  description: 'Entrena finales básicos y avanzados',
  category: GameModeCategory.TRAINING,
  icon: '👑',
  gameConfig: CLASSICAL_CONFIG,
  timeControl: null,
  opponent: {
    type: OpponentType.AI,
    aiDifficulty: AIDifficulty.MEDIUM,
    aiUsesQuantum: false
  },
  options: {
    allowUndo: true,
    showHints: true,
    showEvaluation: true
  }
};

/** Tutorial cuántico */
export const QUANTUM_TUTORIAL: GameModeConfig = {
  id: 'quantum-tutorial',
  name: 'Tutorial Cuántico',
  description: 'Aprende mecánica cuántica paso a paso',
  category: GameModeCategory.TRAINING,
  icon: '📚⚛️',
  gameConfig: BEGINNER_CONFIG,
  timeControl: null,
  opponent: {
    type: OpponentType.ANALYSIS
  },
  options: {
    allowUndo: true,
    showHints: true,
    showEvaluation: true
  }
};

/** Tiempo por movimiento - Entrenamiento */
export const TIMED_MOVES_TRAINING: GameModeConfig = {
  id: 'timed-moves-training',
  name: 'Entrenamiento Cronometrado',
  description: '30 segundos por movimiento',
  category: GameModeCategory.TRAINING,
  icon: '⏱️',
  gameConfig: CLASSICAL_CONFIG,
  timeControl: MOVE_30S,
  opponent: {
    type: OpponentType.AI,
    aiDifficulty: AIDifficulty.MEDIUM,
    aiUsesQuantum: false
  },
  options: {
    showEvaluation: true
  }
};

// ============================================
// MODOS DIVERTIDOS
// ============================================

/** Modo aleatorio cuántico - Todo puede pasar */
export const QUANTUM_CHAOS: GameModeConfig = {
  id: 'quantum-chaos',
  name: '¡Caos Cuántico!',
  description: 'Máxima aleatoriedad - Todo es posible',
  category: GameModeCategory.FUN,
  icon: '🌀',
  gameConfig: {
    quantumDifficulty: QuantumDifficulty.EXPERT,
    allowSplit: true,
    allowEntangle: true,
    allowMeasure: true,
    maxSuperpositions: 4,
    maxEntanglements: 3,
    collapseOnCapture: false, // ¡No colapsa fácilmente!
    collapseOnCheck: false,
    minProbabilityThreshold: 0.05,
    allowCastling: true,
    allowEnPassant: true,
    gameMode: GameMode.STANDARD
  },
  timeControl: BLITZ_5_3,
  opponent: {
    type: OpponentType.HUMAN_LOCAL
  }
};

/** Rey cuántico - Solo el rey puede hacer movimientos cuánticos */
export const QUANTUM_KING: GameModeConfig = {
  id: 'quantum-king',
  name: 'Rey Cuántico',
  description: 'Solo el rey tiene poderes cuánticos',
  category: GameModeCategory.FUN,
  icon: '👑⚛️',
  gameConfig: {
    quantumDifficulty: QuantumDifficulty.INTERMEDIATE,
    allowSplit: true,
    allowEntangle: false,
    allowMeasure: true,
    maxSuperpositions: 2,
    maxEntanglements: 0,
    collapseOnCapture: true,
    collapseOnCheck: true,
    minProbabilityThreshold: 0.1,
    allowCastling: true,
    allowEnPassant: true,
    gameMode: GameMode.STANDARD
  },
  timeControl: null,
  opponent: {
    type: OpponentType.HUMAN_LOCAL
  }
};

/** Bullet extremo - 30 segundos total */
export const HYPER_BULLET: GameModeConfig = {
  id: 'hyper-bullet',
  name: 'Hyper Bullet',
  description: '30 segundos totales - ¡Suerte!',
  category: GameModeCategory.FUN,
  icon: '💨',
  gameConfig: CLASSICAL_CONFIG,
  timeControl: {
    mode: TimeControlMode.SUDDEN_DEATH,
    initialTime: 30 * 1000
  },
  opponent: {
    type: OpponentType.HUMAN_LOCAL
  }
};

/** Ajedrez cuántico vs IA máxima */
export const QUANTUM_CHALLENGE: GameModeConfig = {
  id: 'quantum-challenge',
  name: 'Desafío Cuántico',
  description: 'IA experta con máximo poder cuántico',
  category: GameModeCategory.FUN,
  icon: '🏆⚛️',
  gameConfig: EXPERT_CONFIG,
  timeControl: RAPID_15_10,
  opponent: {
    type: OpponentType.AI,
    aiDifficulty: AIDifficulty.EXPERT,
    aiUsesQuantum: true
  },
  options: {
    allowUndo: false,
    showHints: false,
    showEvaluation: false
  }
};

// ============================================
// REGISTRO DE TODOS LOS MODOS
// ============================================

/** Todos los modos de juego disponibles */
export const ALL_GAME_MODES: GameModeConfig[] = [
  // Clásicos
  CLASSICAL_VS_HUMAN,
  CLASSICAL_VS_AI_EASY,
  CLASSICAL_VS_AI_MEDIUM,
  CLASSICAL_VS_AI_HARD,
  CLASSICAL_VS_AI_EXPERT,
  
  // Cuánticos
  QUANTUM_BEGINNER,
  QUANTUM_VS_HUMAN,
  QUANTUM_ADVANCED,
  QUANTUM_EXPERT,
  QUANTUM_VS_AI_EASY,
  QUANTUM_VS_AI_MEDIUM,
  QUANTUM_VS_AI_HARD,
  
  // Speed
  BULLET_1_CLASSICAL,
  BULLET_2_CLASSICAL,
  BLITZ_3_CLASSICAL,
  BLITZ_3_2_CLASSICAL,
  BLITZ_5_CLASSICAL,
  BLITZ_5_3_CLASSICAL,
  RAPID_10_CLASSICAL,
  RAPID_15_10_CLASSICAL,
  CLASSICAL_30_MODE,
  BLITZ_5_3_QUANTUM,
  BULLET_VS_AI,
  
  // Training
  ANALYSIS_MODE,
  OPENING_PRACTICE,
  ENDGAME_PRACTICE,
  QUANTUM_TUTORIAL,
  TIMED_MOVES_TRAINING,
  
  // Fun
  QUANTUM_CHAOS,
  QUANTUM_KING,
  HYPER_BULLET,
  QUANTUM_CHALLENGE
];

/** Mapa de modos por ID */
export const GAME_MODES_MAP: Map<string, GameModeConfig> = new Map(
  ALL_GAME_MODES.map(mode => [mode.id, mode])
);

// ============================================
// FUNCIONES DE UTILIDAD
// ============================================

/**
 * Obtiene un modo de juego por ID
 */
export function getGameMode(id: string): GameModeConfig | undefined {
  return GAME_MODES_MAP.get(id);
}

/**
 * Obtiene modos por categoría
 */
export function getModesByCategory(category: GameModeCategory): GameModeConfig[] {
  return ALL_GAME_MODES.filter(mode => mode.category === category);
}

/**
 * Obtiene información resumida de un modo
 */
export function getGameModeInfo(mode: GameModeConfig): GameModeInfo {
  // Descripción de tiempo
  let timeDescription = 'Sin límite';
  if (mode.timeControl) {
    const tc = mode.timeControl;
    if (tc.mode === TimeControlMode.UNLIMITED) {
      timeDescription = 'Sin límite';
    } else if (tc.mode === TimeControlMode.MOVE_TIME) {
      timeDescription = `${(tc.moveTime || 0) / 1000}s/mov`;
    } else {
      const min = tc.initialTime / (60 * 1000);
      const inc = (tc.increment || 0) / 1000;
      timeDescription = inc > 0 ? `${min}+${inc}` : `${min} min`;
    }
  }

  // Nivel cuántico
  let quantumLevel = 'Clásico';
  if (mode.gameConfig.quantumDifficulty !== QuantumDifficulty.CLASSICAL) {
    quantumLevel = mode.gameConfig.quantumDifficulty.charAt(0).toUpperCase() + 
                   mode.gameConfig.quantumDifficulty.slice(1);
  }

  // Descripción del oponente
  let opponentDescription = '';
  switch (mode.opponent.type) {
    case OpponentType.HUMAN_LOCAL:
      opponentDescription = 'vs Humano';
      break;
    case OpponentType.HUMAN_REMOTE:
      opponentDescription = 'vs Online';
      break;
    case OpponentType.AI:
      const diff = mode.opponent.aiDifficulty || 'medium';
      opponentDescription = `vs IA (${diff})`;
      break;
    case OpponentType.ANALYSIS:
      opponentDescription = 'Análisis';
      break;
  }

  return {
    id: mode.id,
    name: mode.name,
    description: mode.description,
    category: mode.category,
    icon: mode.icon,
    timeDescription,
    quantumLevel,
    opponentDescription
  };
}

/**
 * Obtiene todos los modos con información resumida
 */
export function getAllGameModesInfo(): GameModeInfo[] {
  return ALL_GAME_MODES.map(getGameModeInfo);
}

/**
 * Filtra modos según criterios
 */
export function filterGameModes(criteria: {
  category?: GameModeCategory;
  hasTimeControl?: boolean;
  isQuantum?: boolean;
  vsAI?: boolean;
  vsHuman?: boolean;
}): GameModeConfig[] {
  return ALL_GAME_MODES.filter(mode => {
    if (criteria.category && mode.category !== criteria.category) {
      return false;
    }
    
    if (criteria.hasTimeControl !== undefined) {
      const hasTime = mode.timeControl !== null && 
                      mode.timeControl.mode !== TimeControlMode.UNLIMITED;
      if (hasTime !== criteria.hasTimeControl) {
        return false;
      }
    }
    
    if (criteria.isQuantum !== undefined) {
      const isQuantum = mode.gameConfig.quantumDifficulty !== QuantumDifficulty.CLASSICAL;
      if (isQuantum !== criteria.isQuantum) {
        return false;
      }
    }
    
    if (criteria.vsAI !== undefined) {
      const vsAI = mode.opponent.type === OpponentType.AI;
      if (vsAI !== criteria.vsAI) {
        return false;
      }
    }
    
    if (criteria.vsHuman !== undefined) {
      const vsHuman = mode.opponent.type === OpponentType.HUMAN_LOCAL || 
                      mode.opponent.type === OpponentType.HUMAN_REMOTE;
      if (vsHuman !== criteria.vsHuman) {
        return false;
      }
    }
    
    return true;
  });
}

/**
 * Crea un modo personalizado
 */
export function createCustomMode(config: Partial<GameModeConfig>): GameModeConfig {
  return {
    id: config.id || `custom-${Date.now()}`,
    name: config.name || 'Modo Personalizado',
    description: config.description || 'Configuración personalizada',
    category: config.category || GameModeCategory.CUSTOM,
    icon: config.icon || '⚙️',
    gameConfig: config.gameConfig || CLASSICAL_CONFIG,
    timeControl: config.timeControl !== undefined ? config.timeControl : null,
    opponent: config.opponent || { type: OpponentType.HUMAN_LOCAL },
    options: config.options
  };
}

/**
 * Obtiene modos recomendados para un jugador
 */
export function getRecommendedModes(skill: 'beginner' | 'intermediate' | 'advanced'): GameModeConfig[] {
  switch (skill) {
    case 'beginner':
      return [
        CLASSICAL_VS_AI_EASY,
        QUANTUM_TUTORIAL,
        QUANTUM_BEGINNER,
        BLITZ_5_3_CLASSICAL,
        OPENING_PRACTICE
      ];
    case 'intermediate':
      return [
        CLASSICAL_VS_AI_MEDIUM,
        QUANTUM_VS_HUMAN,
        BLITZ_5_3_CLASSICAL,
        RAPID_15_10_CLASSICAL,
        QUANTUM_VS_AI_EASY
      ];
    case 'advanced':
      return [
        CLASSICAL_VS_AI_EXPERT,
        QUANTUM_ADVANCED,
        QUANTUM_VS_AI_HARD,
        BULLET_2_CLASSICAL,
        QUANTUM_CHALLENGE
      ];
  }
}

/**
 * Obtiene el modo más popular (5+3 Blitz)
 */
export function getPopularMode(): GameModeConfig {
  return BLITZ_5_3_CLASSICAL;
}

/**
 * Obtiene modos rápidos para partida casual
 */
export function getQuickPlayModes(): GameModeConfig[] {
  return [
    BLITZ_5_3_CLASSICAL,
    BULLET_2_CLASSICAL,
    RAPID_10_CLASSICAL,
    CLASSICAL_VS_AI_MEDIUM
  ];
}
