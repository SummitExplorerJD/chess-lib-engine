/**
 * Tests para ChessClock
 */

import { 
  ChessClock, 
  TimeControlMode,
  TimeCategory,
  TimeControlConfig,
  BULLET_1_0,
  BULLET_1_1,
  BLITZ_3_0,
  BLITZ_5_0,
  BLITZ_5_3,
  RAPID_10_0,
  RAPID_15_10,
  CLASSICAL_30_0,
  UNLIMITED_TIME,
  MOVE_10S,
  MOVE_30S
} from '../src/chess-clock';
import { Color } from '../src/types';

describe('ChessClock - Configuraciones predefinidas', () => {
  test('BULLET_1_0 tiene 1 minuto', () => {
    expect(BULLET_1_0.initialTime).toBe(60000);
    expect(BULLET_1_0.mode).toBe(TimeControlMode.SUDDEN_DEATH);
  });

  test('BULLET_1_1 tiene incremento de 1 segundo', () => {
    expect(BULLET_1_1.increment).toBe(1000);
    expect(BULLET_1_1.mode).toBe(TimeControlMode.FISCHER);
  });

  test('BLITZ_5_3 tiene 5 minutos más 3 segundos', () => {
    expect(BLITZ_5_3.initialTime).toBe(5 * 60 * 1000);
    expect(BLITZ_5_3.increment).toBe(3000);
  });

  test('RAPID_15_10 tiene 15 minutos más 10 segundos', () => {
    expect(RAPID_15_10.initialTime).toBe(15 * 60 * 1000);
    expect(RAPID_15_10.increment).toBe(10000);
  });

  test('UNLIMITED_TIME no tiene límite', () => {
    expect(UNLIMITED_TIME.mode).toBe(TimeControlMode.UNLIMITED);
  });

  test('MOVE_10S tiene 10 segundos por movimiento', () => {
    expect(MOVE_10S.mode).toBe(TimeControlMode.MOVE_TIME);
    expect(MOVE_10S.moveTime).toBe(10000);
  });
});

describe('ChessClock - Creación', () => {
  test('crear reloj con configuración por defecto', () => {
    const clock = new ChessClock();
    
    expect(clock).toBeDefined();
  });

  test('crear reloj con configuración personalizada', () => {
    const clock = new ChessClock(BLITZ_3_0);
    
    expect(clock).toBeDefined();
  });

  test('crear reloj sin límite', () => {
    const clock = new ChessClock(UNLIMITED_TIME);
    
    expect(clock).toBeDefined();
  });
});

describe('ChessClock - Estado inicial', () => {
  test('ambos jugadores tienen tiempo completo', () => {
    const clock = new ChessClock(BLITZ_5_0);
    const state = clock.getState();
    
    expect(state.white.timeRemaining).toBe(5 * 60 * 1000);
    expect(state.black.timeRemaining).toBe(5 * 60 * 1000);
  });

  test('reloj no está corriendo inicialmente', () => {
    const clock = new ChessClock();
    const state = clock.getState();
    
    expect(state.isRunning).toBe(false);
  });

  test('no hay ganador por tiempo inicialmente', () => {
    const clock = new ChessClock();
    const state = clock.getState();
    
    expect(state.gameOverByTime).toBe(false);
    expect(state.winnerByTime).toBeNull();
  });
});

describe('ChessClock - Control básico', () => {
  test('start inicia el reloj', () => {
    const clock = new ChessClock(BLITZ_5_0);
    
    clock.start(Color.WHITE);
    const state = clock.getState();
    
    expect(state.isRunning).toBe(true);
    expect(state.activeClock).toBe(Color.WHITE);
    
    clock.stop();
  });

  test('stop detiene el reloj', () => {
    const clock = new ChessClock(BLITZ_5_0);
    
    clock.start(Color.WHITE);
    clock.stop();
    const state = clock.getState();
    
    expect(state.isRunning).toBe(false);
  });

  test('pause pausa sin cambiar turno', () => {
    const clock = new ChessClock(BLITZ_5_0);
    
    clock.start(Color.WHITE);
    clock.pause();
    const state = clock.getState();
    
    expect(state.isRunning).toBe(false);
    expect(state.activeClock).toBe(Color.WHITE);
    
    clock.stop();
  });

  test('resume continúa el reloj', () => {
    const clock = new ChessClock(BLITZ_5_0);
    
    clock.start(Color.WHITE);
    clock.pause();
    clock.resume();
    const state = clock.getState();
    
    expect(state.isRunning).toBe(true);
    
    clock.stop();
  });
});

describe('ChessClock - Cambio de turno', () => {
  test('switchTurn cambia el reloj activo', () => {
    const clock = new ChessClock(BLITZ_5_0);
    
    clock.start(Color.WHITE);
    clock.switchTurn();
    const state = clock.getState();
    
    expect(state.activeClock).toBe(Color.BLACK);
    
    clock.stop();
  });

  test('switchTurn alterna entre blancas y negras', () => {
    const clock = new ChessClock(BLITZ_5_0);
    
    clock.start(Color.WHITE);
    expect(clock.getState().activeClock).toBe(Color.WHITE);
    
    clock.switchTurn();
    expect(clock.getState().activeClock).toBe(Color.BLACK);
    
    clock.switchTurn();
    expect(clock.getState().activeClock).toBe(Color.WHITE);
    
    clock.stop();
  });
});

describe('ChessClock - Reset', () => {
  test('reset reinicia el reloj', () => {
    const clock = new ChessClock(BLITZ_5_0);
    
    clock.start(Color.WHITE);
    clock.switchTurn();
    clock.reset();
    
    const state = clock.getState();
    
    expect(state.isRunning).toBe(false);
    expect(state.white.timeRemaining).toBe(5 * 60 * 1000);
    expect(state.black.timeRemaining).toBe(5 * 60 * 1000);
  });

  test('resetWithConfig cambia configuración', () => {
    const clock = new ChessClock(BLITZ_5_0);
    
    clock.resetWithConfig(BLITZ_3_0);
    const state = clock.getState();
    
    expect(state.white.timeRemaining).toBe(3 * 60 * 1000);
  });
});

describe('ChessClock - Formato de tiempo', () => {
  test('formatTime formatea correctamente (método estático)', () => {
    // 5 minutos
    expect(ChessClock.formatTime(5 * 60 * 1000)).toBe('05:00');
    
    // 1 minuto 30 segundos
    expect(ChessClock.formatTime(90 * 1000)).toBe('01:30');
    
    // 10 segundos
    expect(ChessClock.formatTime(10 * 1000)).toBe('00:10');
  });
});

describe('ChessClock - Eventos', () => {
  test('on agrega manejador', () => {
    const clock = new ChessClock(BLITZ_5_0);
    const handler = jest.fn();
    
    clock.on(handler);
    clock.start(Color.WHITE);
    
    // Esperar un poco para que se dispare un tick
    setTimeout(() => {
      clock.stop();
    }, 200);
  });

  test('off quita manejador', () => {
    const clock = new ChessClock();
    const handler = jest.fn();
    
    clock.on(handler);
    clock.off(handler);
    
    // El handler ya no debería ser llamado
  });
});

describe('ChessClock - Modo sin límite', () => {
  test('modo UNLIMITED ignora start', () => {
    const clock = new ChessClock(UNLIMITED_TIME);
    
    clock.start(Color.WHITE);
    const state = clock.getState();
    
    // En modo sin límite, start() no hace nada - el reloj no "corre"
    expect(state.activeClock).toBeNull();
    expect(state.isRunning).toBe(false);
  });
});

describe('ChessClock - getState', () => {
  test('getState devuelve estado completo', () => {
    const clock = new ChessClock(BLITZ_5_0);
    const state = clock.getState();
    
    expect(state.white).toBeDefined();
    expect(state.black).toBeDefined();
    expect(state.activeClock).toBeDefined();
    expect(state.isRunning).toBeDefined();
    expect(state.gameOverByTime).toBeDefined();
    expect(state.winnerByTime).toBeDefined();
  });
});

describe('ChessClock - getConfig', () => {
  test('getConfig devuelve configuración', () => {
    const clock = new ChessClock(BLITZ_5_3);
    const config = clock.getConfig();
    
    expect(config.initialTime).toBe(5 * 60 * 1000);
    expect(config.increment).toBe(3000);
  });
});
