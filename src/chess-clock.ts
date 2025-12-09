/**
 * Reloj de Ajedrez para Motor de Ajedrez Cuántico
 * 
 * Soporta múltiples modos de tiempo:
 * - Clásico (tiempo fijo)
 * - Fischer (incremento por movimiento)
 * - Bronstein (delay)
 * - Bullet, Blitz, Rapid, Classical
 * - Sin límite
 */

import { Color } from './types';

// ============================================
// INTERFACES Y TIPOS
// ============================================

/** Modos de control de tiempo */
export enum TimeControlMode {
  /** Sin límite de tiempo */
  UNLIMITED = 'unlimited',
  /** Tiempo fijo total (ej: 10 minutos) */
  SUDDEN_DEATH = 'sudden_death',
  /** Incremento Fischer (ej: 5+3) */
  FISCHER = 'fischer',
  /** Delay Bronstein */
  BRONSTEIN = 'bronstein',
  /** Tiempo por movimiento */
  MOVE_TIME = 'move_time',
  /** Múltiples periodos (ej: 40/90 + 30) */
  MULTI_PERIOD = 'multi_period'
}

/** Categorías de tiempo estándar */
export enum TimeCategory {
  /** Menos de 3 minutos */
  BULLET = 'bullet',
  /** 3-10 minutos */
  BLITZ = 'blitz',
  /** 10-30 minutos */
  RAPID = 'rapid',
  /** Más de 30 minutos */
  CLASSICAL = 'classical',
  /** Sin límite */
  UNLIMITED = 'unlimited'
}

/** Configuración del control de tiempo */
export interface TimeControlConfig {
  /** Modo de control */
  mode: TimeControlMode;
  /** Tiempo inicial en milisegundos */
  initialTime: number;
  /** Incremento por movimiento en ms (Fischer) */
  increment?: number;
  /** Delay antes de que corra el reloj (Bronstein) */
  delay?: number;
  /** Tiempo por movimiento en ms (modo MOVE_TIME) */
  moveTime?: number;
  /** Periodos adicionales para MULTI_PERIOD */
  periods?: TimePeriod[];
}

/** Periodo de tiempo para control multi-periodo */
export interface TimePeriod {
  /** Número de movimientos en este periodo */
  moves: number;
  /** Tiempo para este periodo en ms */
  time: number;
}

/** Estado del reloj para un jugador */
export interface PlayerClockState {
  /** Tiempo restante en ms */
  timeRemaining: number;
  /** Movimientos realizados en periodo actual */
  movesInPeriod: number;
  /** Periodo actual (para multi-periodo) */
  currentPeriod: number;
  /** Si el jugador perdió por tiempo */
  flagFallen: boolean;
  /** Tiempo usado en el movimiento actual */
  currentMoveTime: number;
  /** Historial de tiempos por movimiento */
  moveTimeHistory: number[];
}

/** Estado completo del reloj */
export interface ClockState {
  /** Estado del reloj blanco */
  white: PlayerClockState;
  /** Estado del reloj negro */
  black: PlayerClockState;
  /** Quién tiene el turno actualmente */
  activeClock: Color | null;
  /** Si el reloj está corriendo */
  isRunning: boolean;
  /** Timestamp de cuando se inició el turno actual */
  turnStartTime: number | null;
  /** Si la partida terminó por tiempo */
  gameOverByTime: boolean;
  /** Ganador por tiempo (si aplica) */
  winnerByTime: Color | null;
}

/** Eventos del reloj */
export type ClockEventType = 
  | 'tick'           // Cada segundo
  | 'low_time'       // Tiempo bajo (< 30s)
  | 'critical_time'  // Tiempo crítico (< 10s)
  | 'flag_fallen'    // Bandera caída (tiempo agotado)
  | 'move_made'      // Movimiento realizado
  | 'paused'         // Reloj pausado
  | 'resumed';       // Reloj resumido

export interface ClockEvent {
  type: ClockEventType;
  color: Color;
  timeRemaining: number;
  timestamp: number;
}

export type ClockEventHandler = (event: ClockEvent) => void;

// ============================================
// CONFIGURACIONES PREDEFINIDAS
// ============================================

/** Bullet 1+0 */
export const BULLET_1_0: TimeControlConfig = {
  mode: TimeControlMode.SUDDEN_DEATH,
  initialTime: 60 * 1000 // 1 minuto
};

/** Bullet 1+1 */
export const BULLET_1_1: TimeControlConfig = {
  mode: TimeControlMode.FISCHER,
  initialTime: 60 * 1000,
  increment: 1000
};

/** Bullet 2+1 */
export const BULLET_2_1: TimeControlConfig = {
  mode: TimeControlMode.FISCHER,
  initialTime: 2 * 60 * 1000,
  increment: 1000
};

/** Blitz 3+0 */
export const BLITZ_3_0: TimeControlConfig = {
  mode: TimeControlMode.SUDDEN_DEATH,
  initialTime: 3 * 60 * 1000
};

/** Blitz 3+2 */
export const BLITZ_3_2: TimeControlConfig = {
  mode: TimeControlMode.FISCHER,
  initialTime: 3 * 60 * 1000,
  increment: 2000
};

/** Blitz 5+0 */
export const BLITZ_5_0: TimeControlConfig = {
  mode: TimeControlMode.SUDDEN_DEATH,
  initialTime: 5 * 60 * 1000
};

/** Blitz 5+3 */
export const BLITZ_5_3: TimeControlConfig = {
  mode: TimeControlMode.FISCHER,
  initialTime: 5 * 60 * 1000,
  increment: 3000
};

/** Rapid 10+0 */
export const RAPID_10_0: TimeControlConfig = {
  mode: TimeControlMode.SUDDEN_DEATH,
  initialTime: 10 * 60 * 1000
};

/** Rapid 10+5 */
export const RAPID_10_5: TimeControlConfig = {
  mode: TimeControlMode.FISCHER,
  initialTime: 10 * 60 * 1000,
  increment: 5000
};

/** Rapid 15+10 */
export const RAPID_15_10: TimeControlConfig = {
  mode: TimeControlMode.FISCHER,
  initialTime: 15 * 60 * 1000,
  increment: 10000
};

/** Classical 30+0 */
export const CLASSICAL_30_0: TimeControlConfig = {
  mode: TimeControlMode.SUDDEN_DEATH,
  initialTime: 30 * 60 * 1000
};

/** Classical 30+30 */
export const CLASSICAL_30_30: TimeControlConfig = {
  mode: TimeControlMode.FISCHER,
  initialTime: 30 * 60 * 1000,
  increment: 30000
};

/** Classical 90+30 (torneos) */
export const CLASSICAL_90_30: TimeControlConfig = {
  mode: TimeControlMode.FISCHER,
  initialTime: 90 * 60 * 1000,
  increment: 30000
};

/** Sin límite de tiempo */
export const UNLIMITED_TIME: TimeControlConfig = {
  mode: TimeControlMode.UNLIMITED,
  initialTime: 0
};

/** 10 segundos por movimiento */
export const MOVE_10S: TimeControlConfig = {
  mode: TimeControlMode.MOVE_TIME,
  initialTime: 0,
  moveTime: 10000
};

/** 30 segundos por movimiento */
export const MOVE_30S: TimeControlConfig = {
  mode: TimeControlMode.MOVE_TIME,
  initialTime: 0,
  moveTime: 30000
};

/** 1 minuto por movimiento */
export const MOVE_1M: TimeControlConfig = {
  mode: TimeControlMode.MOVE_TIME,
  initialTime: 0,
  moveTime: 60000
};

// ============================================
// CLASE PRINCIPAL: ChessClock
// ============================================

export class ChessClock {
  private config: TimeControlConfig;
  private state: ClockState;
  private tickInterval: ReturnType<typeof setInterval> | null = null;
  private eventHandlers: ClockEventHandler[] = [];
  private lastTickTime: number = 0;

  constructor(config: TimeControlConfig = BLITZ_5_3) {
    this.config = config;
    this.state = this.createInitialState();
  }

  // ============================================
  // INICIALIZACIÓN
  // ============================================

  private createInitialState(): ClockState {
    const initialTime = this.config.mode === TimeControlMode.MOVE_TIME
      ? (this.config.moveTime || 30000)
      : this.config.initialTime;

    const createPlayerState = (): PlayerClockState => ({
      timeRemaining: initialTime,
      movesInPeriod: 0,
      currentPeriod: 0,
      flagFallen: false,
      currentMoveTime: 0,
      moveTimeHistory: []
    });

    return {
      white: createPlayerState(),
      black: createPlayerState(),
      activeClock: null,
      isRunning: false,
      turnStartTime: null,
      gameOverByTime: false,
      winnerByTime: null
    };
  }

  /**
   * Reinicia el reloj con la misma configuración
   */
  reset(): void {
    this.stop();
    this.state = this.createInitialState();
  }

  /**
   * Reinicia con nueva configuración
   */
  resetWithConfig(config: TimeControlConfig): void {
    this.stop();
    this.config = config;
    this.state = this.createInitialState();
  }

  // ============================================
  // CONTROL DEL RELOJ
  // ============================================

  /**
   * Inicia el reloj para el color especificado
   */
  start(color: Color = Color.WHITE): void {
    if (this.config.mode === TimeControlMode.UNLIMITED) {
      return; // No hacer nada en modo sin límite
    }

    if (this.state.gameOverByTime) {
      return; // Partida terminada
    }

    this.state.activeClock = color;
    this.state.isRunning = true;
    this.state.turnStartTime = Date.now();
    this.lastTickTime = Date.now();

    // Iniciar intervalo de tick
    if (!this.tickInterval) {
      this.tickInterval = setInterval(() => this.tick(), 100); // 10 ticks por segundo
    }
  }

  /**
   * Detiene el reloj completamente
   */
  stop(): void {
    this.state.isRunning = false;
    this.state.activeClock = null;
    this.state.turnStartTime = null;

    if (this.tickInterval) {
      clearInterval(this.tickInterval);
      this.tickInterval = null;
    }
  }

  /**
   * Pausa el reloj sin cambiar el turno
   */
  pause(): void {
    if (!this.state.isRunning) return;

    // Actualizar tiempo antes de pausar
    this.updateActiveTime();

    this.state.isRunning = false;
    
    if (this.state.activeClock !== null) {
      this.emitEvent('paused', this.state.activeClock);
    }
  }

  /**
   * Resume el reloj
   */
  resume(): void {
    if (this.state.isRunning || this.state.activeClock === null) return;

    this.state.isRunning = true;
    this.state.turnStartTime = Date.now();
    this.lastTickTime = Date.now();

    if (!this.tickInterval) {
      this.tickInterval = setInterval(() => this.tick(), 100);
    }

    this.emitEvent('resumed', this.state.activeClock);
  }

  /**
   * Cambia el turno (cuando se hace un movimiento)
   */
  switchTurn(): void {
    if (this.config.mode === TimeControlMode.UNLIMITED) {
      this.state.activeClock = this.state.activeClock === Color.WHITE 
        ? Color.BLACK 
        : Color.WHITE;
      return;
    }

    if (this.state.activeClock === null) return;

    // Actualizar tiempo del jugador actual
    this.updateActiveTime();

    const currentColor = this.state.activeClock;
    const playerState = this.getPlayerState(currentColor);

    // Registrar tiempo del movimiento
    playerState.moveTimeHistory.push(playerState.currentMoveTime);

    // Aplicar incremento (Fischer)
    if (this.config.mode === TimeControlMode.FISCHER && this.config.increment) {
      playerState.timeRemaining += this.config.increment;
    }

    // Resetear tiempo por movimiento
    if (this.config.mode === TimeControlMode.MOVE_TIME) {
      playerState.timeRemaining = this.config.moveTime || 30000;
    }

    // Incrementar contador de movimientos
    playerState.movesInPeriod++;
    playerState.currentMoveTime = 0;

    // Emitir evento de movimiento
    this.emitEvent('move_made', currentColor);

    // Cambiar al otro jugador
    this.state.activeClock = currentColor === Color.WHITE ? Color.BLACK : Color.WHITE;
    this.state.turnStartTime = Date.now();
    this.lastTickTime = Date.now();
  }

  /**
   * Registra un movimiento sin cambiar el turno automáticamente
   * Útil para integración con el motor
   */
  recordMove(color: Color): void {
    const playerState = this.getPlayerState(color);
    playerState.moveTimeHistory.push(playerState.currentMoveTime);
    playerState.movesInPeriod++;
    playerState.currentMoveTime = 0;

    // Aplicar incremento
    if (this.config.mode === TimeControlMode.FISCHER && this.config.increment) {
      playerState.timeRemaining += this.config.increment;
    }

    // Resetear tiempo por movimiento
    if (this.config.mode === TimeControlMode.MOVE_TIME) {
      playerState.timeRemaining = this.config.moveTime || 30000;
    }
  }

  // ============================================
  // TICK Y ACTUALIZACIÓN
  // ============================================

  private tick(): void {
    if (!this.state.isRunning || this.state.activeClock === null) return;

    this.updateActiveTime();

    const playerState = this.getPlayerState(this.state.activeClock);

    // Verificar bandera caída
    if (playerState.timeRemaining <= 0 && !playerState.flagFallen) {
      this.handleFlagFall(this.state.activeClock);
      return;
    }

    // Emitir eventos de tiempo
    const timeRemaining = playerState.timeRemaining;
    
    if (timeRemaining <= 10000 && timeRemaining > 9900) {
      this.emitEvent('critical_time', this.state.activeClock);
    } else if (timeRemaining <= 30000 && timeRemaining > 29900) {
      this.emitEvent('low_time', this.state.activeClock);
    }

    // Emitir tick cada segundo aproximadamente
    const now = Date.now();
    if (now - this.lastTickTime >= 1000) {
      this.emitEvent('tick', this.state.activeClock);
      this.lastTickTime = now;
    }
  }

  private updateActiveTime(): void {
    if (!this.state.isRunning || 
        this.state.activeClock === null || 
        this.state.turnStartTime === null) {
      return;
    }

    const now = Date.now();
    const elapsed = now - this.state.turnStartTime;
    const playerState = this.getPlayerState(this.state.activeClock);

    // Aplicar delay (Bronstein)
    let effectiveElapsed = elapsed;
    if (this.config.mode === TimeControlMode.BRONSTEIN && this.config.delay) {
      effectiveElapsed = Math.max(0, elapsed - this.config.delay);
    }

    playerState.currentMoveTime = elapsed;
    
    if (this.config.mode !== TimeControlMode.UNLIMITED) {
      const initialTimeForMove = playerState.timeRemaining + effectiveElapsed - elapsed;
      playerState.timeRemaining = Math.max(0, 
        playerState.timeRemaining - (now - (this.state.turnStartTime + (playerState.moveTimeHistory.length > 0 ? 0 : 0)))
      );
      
      // Recalcular correctamente
      const timeAtTurnStart = playerState.timeRemaining + elapsed;
      playerState.timeRemaining = Math.max(0, timeAtTurnStart - effectiveElapsed);
    }

    this.state.turnStartTime = now;
  }

  private handleFlagFall(color: Color): void {
    const playerState = this.getPlayerState(color);
    playerState.flagFallen = true;
    playerState.timeRemaining = 0;

    this.state.gameOverByTime = true;
    this.state.winnerByTime = color === Color.WHITE ? Color.BLACK : Color.WHITE;

    this.emitEvent('flag_fallen', color);
    this.stop();
  }

  // ============================================
  // GETTERS
  // ============================================

  /**
   * Obtiene el estado completo del reloj
   */
  getState(): ClockState {
    // Actualizar tiempo antes de devolver
    if (this.state.isRunning) {
      this.updateActiveTime();
    }
    return { ...this.state };
  }

  /**
   * Obtiene el tiempo restante de un jugador
   */
  getTimeRemaining(color: Color): number {
    if (this.state.isRunning && this.state.activeClock === color) {
      this.updateActiveTime();
    }
    return this.getPlayerState(color).timeRemaining;
  }

  /**
   * Obtiene el tiempo formateado (MM:SS o MM:SS.d)
   */
  getFormattedTime(color: Color, showTenths: boolean = false): string {
    const time = this.getTimeRemaining(color);
    return ChessClock.formatTime(time, showTenths);
  }

  /**
   * Verifica si un jugador perdió por tiempo
   */
  hasFlagFallen(color: Color): boolean {
    return this.getPlayerState(color).flagFallen;
  }

  /**
   * Verifica si el reloj está corriendo
   */
  isRunning(): boolean {
    return this.state.isRunning;
  }

  /**
   * Obtiene la configuración actual
   */
  getConfig(): TimeControlConfig {
    return { ...this.config };
  }

  /**
   * Obtiene la categoría de tiempo
   */
  getTimeCategory(): TimeCategory {
    return ChessClock.getCategory(this.config);
  }

  /**
   * Obtiene estadísticas de tiempo
   */
  getTimeStats(color: Color): {
    averageMoveTime: number;
    fastestMove: number;
    slowestMove: number;
    totalMoves: number;
    totalTimeUsed: number;
  } {
    const playerState = this.getPlayerState(color);
    const history = playerState.moveTimeHistory;

    if (history.length === 0) {
      return {
        averageMoveTime: 0,
        fastestMove: 0,
        slowestMove: 0,
        totalMoves: 0,
        totalTimeUsed: 0
      };
    }

    const total = history.reduce((sum, t) => sum + t, 0);

    return {
      averageMoveTime: total / history.length,
      fastestMove: Math.min(...history),
      slowestMove: Math.max(...history),
      totalMoves: history.length,
      totalTimeUsed: total
    };
  }

  private getPlayerState(color: Color): PlayerClockState {
    return color === Color.WHITE ? this.state.white : this.state.black;
  }

  // ============================================
  // EVENTOS
  // ============================================

  /**
   * Registra un manejador de eventos
   */
  on(handler: ClockEventHandler): void {
    this.eventHandlers.push(handler);
  }

  /**
   * Elimina un manejador de eventos
   */
  off(handler: ClockEventHandler): void {
    const index = this.eventHandlers.indexOf(handler);
    if (index !== -1) {
      this.eventHandlers.splice(index, 1);
    }
  }

  private emitEvent(type: ClockEventType, color: Color): void {
    const event: ClockEvent = {
      type,
      color,
      timeRemaining: this.getPlayerState(color).timeRemaining,
      timestamp: Date.now()
    };

    for (const handler of this.eventHandlers) {
      try {
        handler(event);
      } catch (e) {
        console.error('Error en manejador de evento de reloj:', e);
      }
    }
  }

  // ============================================
  // MÉTODOS ESTÁTICOS UTILITARIOS
  // ============================================

  /**
   * Formatea tiempo en milisegundos a string legible
   */
  static formatTime(ms: number, showTenths: boolean = false): string {
    if (ms < 0) ms = 0;

    const totalSeconds = Math.floor(ms / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    const tenths = Math.floor((ms % 1000) / 100);

    const minuteStr = minutes.toString().padStart(2, '0');
    const secondStr = seconds.toString().padStart(2, '0');

    if (showTenths && ms < 20000) { // Mostrar décimas cuando quedan menos de 20s
      return `${minuteStr}:${secondStr}.${tenths}`;
    }

    return `${minuteStr}:${secondStr}`;
  }

  /**
   * Parsea tiempo de formato string a milisegundos
   * Soporta: "5+3", "10:00", "5m", "300s", "5min+3sec"
   */
  static parseTime(timeStr: string): TimeControlConfig {
    // Formato Fischer: "5+3" o "5|3"
    const fischerMatch = timeStr.match(/^(\d+(?:\.\d+)?)\s*[+|]\s*(\d+(?:\.\d+)?)$/);
    if (fischerMatch) {
      return {
        mode: TimeControlMode.FISCHER,
        initialTime: parseFloat(fischerMatch[1]) * 60 * 1000,
        increment: parseFloat(fischerMatch[2]) * 1000
      };
    }

    // Formato MM:SS
    const mmssMatch = timeStr.match(/^(\d+):(\d{2})$/);
    if (mmssMatch) {
      const minutes = parseInt(mmssMatch[1]);
      const seconds = parseInt(mmssMatch[2]);
      return {
        mode: TimeControlMode.SUDDEN_DEATH,
        initialTime: (minutes * 60 + seconds) * 1000
      };
    }

    // Formato con unidades: "5m", "5min", "300s", "300sec"
    const unitMatch = timeStr.match(/^(\d+(?:\.\d+)?)\s*(m|min|minutes?|s|sec|seconds?)$/i);
    if (unitMatch) {
      const value = parseFloat(unitMatch[1]);
      const unit = unitMatch[2].toLowerCase();
      const isMinutes = unit.startsWith('m');
      return {
        mode: TimeControlMode.SUDDEN_DEATH,
        initialTime: isMinutes ? value * 60 * 1000 : value * 1000
      };
    }

    // Solo número = minutos
    const numMatch = timeStr.match(/^(\d+(?:\.\d+)?)$/);
    if (numMatch) {
      return {
        mode: TimeControlMode.SUDDEN_DEATH,
        initialTime: parseFloat(numMatch[1]) * 60 * 1000
      };
    }

    // Por defecto: 5+3
    return BLITZ_5_3;
  }

  /**
   * Determina la categoría de tiempo
   */
  static getCategory(config: TimeControlConfig): TimeCategory {
    if (config.mode === TimeControlMode.UNLIMITED) {
      return TimeCategory.UNLIMITED;
    }

    // Calcular tiempo estimado de partida
    const initialMinutes = config.initialTime / (60 * 1000);
    const incrementSeconds = (config.increment || 0) / 1000;
    
    // Fórmula FIDE: tiempo + 40 * incremento
    const estimatedTime = initialMinutes + (40 * incrementSeconds / 60);

    if (estimatedTime < 3) return TimeCategory.BULLET;
    if (estimatedTime < 10) return TimeCategory.BLITZ;
    if (estimatedTime < 30) return TimeCategory.RAPID;
    return TimeCategory.CLASSICAL;
  }

  /**
   * Crea configuración personalizada
   */
  static createConfig(
    initialMinutes: number,
    incrementSeconds: number = 0,
    mode: TimeControlMode = TimeControlMode.FISCHER
  ): TimeControlConfig {
    return {
      mode: incrementSeconds > 0 ? TimeControlMode.FISCHER : TimeControlMode.SUDDEN_DEATH,
      initialTime: initialMinutes * 60 * 1000,
      increment: incrementSeconds * 1000
    };
  }

  /**
   * Obtiene descripción del control de tiempo
   */
  static getDescription(config: TimeControlConfig): string {
    if (config.mode === TimeControlMode.UNLIMITED) {
      return 'Sin límite de tiempo';
    }

    if (config.mode === TimeControlMode.MOVE_TIME) {
      return `${(config.moveTime || 0) / 1000}s por movimiento`;
    }

    const minutes = config.initialTime / (60 * 1000);
    const increment = (config.increment || 0) / 1000;

    if (increment > 0) {
      return `${minutes}+${increment}`;
    }

    return `${minutes} minutos`;
  }
}

// ============================================
// FUNCIONES DE CONVENIENCIA
// ============================================

/**
 * Crea un reloj con configuración predefinida
 */
export function createClock(config: TimeControlConfig = BLITZ_5_3): ChessClock {
  return new ChessClock(config);
}

/**
 * Crea un reloj desde string de tiempo
 * Ejemplos: "5+3", "10:00", "3m", "bullet", "blitz", "rapid"
 */
export function createClockFromString(timeStr: string): ChessClock {
  // Presets por nombre
  const presets: Record<string, TimeControlConfig> = {
    'bullet': BULLET_1_1,
    'bullet1': BULLET_1_0,
    'bullet2': BULLET_2_1,
    'blitz': BLITZ_5_3,
    'blitz3': BLITZ_3_2,
    'blitz5': BLITZ_5_0,
    'rapid': RAPID_15_10,
    'rapid10': RAPID_10_5,
    'classical': CLASSICAL_30_30,
    'classical90': CLASSICAL_90_30,
    'unlimited': UNLIMITED_TIME,
    'none': UNLIMITED_TIME
  };

  const preset = presets[timeStr.toLowerCase()];
  if (preset) {
    return new ChessClock(preset);
  }

  return new ChessClock(ChessClock.parseTime(timeStr));
}

/**
 * Obtiene todas las configuraciones predefinidas
 */
export function getPresetConfigs(): Record<string, TimeControlConfig> {
  return {
    'Bullet 1+0': BULLET_1_0,
    'Bullet 1+1': BULLET_1_1,
    'Bullet 2+1': BULLET_2_1,
    'Blitz 3+0': BLITZ_3_0,
    'Blitz 3+2': BLITZ_3_2,
    'Blitz 5+0': BLITZ_5_0,
    'Blitz 5+3': BLITZ_5_3,
    'Rapid 10+0': RAPID_10_0,
    'Rapid 10+5': RAPID_10_5,
    'Rapid 15+10': RAPID_15_10,
    'Classical 30+0': CLASSICAL_30_0,
    'Classical 30+30': CLASSICAL_30_30,
    'Classical 90+30': CLASSICAL_90_30,
    'Sin límite': UNLIMITED_TIME,
    '10s/mov': MOVE_10S,
    '30s/mov': MOVE_30S,
    '1min/mov': MOVE_1M
  };
}
