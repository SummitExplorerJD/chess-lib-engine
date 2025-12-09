/**
 * ============================================
 * EJEMPLO 4: RELOJ DE AJEDREZ
 * ============================================
 * 
 * Este ejemplo muestra cómo:
 * - Crear relojes con diferentes controles de tiempo
 * - Usar tiempos clásicos (Blitz, Rapid, Classical)
 * - Manejar incrementos y delay
 * - Escuchar eventos del reloj
 * - Pausar, reanudar y alternar turnos
 * 
 * Ejecutar: npx ts-node ejemplos/04-reloj-ajedrez.ts
 */

import {
  ChessClock,
  TimeControlMode,
  Color,
  ClockEvent,
  // Configuraciones predefinidas
  BULLET_1_0,
  BULLET_2_1,
  BLITZ_3_0,
  BLITZ_3_2,
  BLITZ_5_0,
  BLITZ_5_3,
  RAPID_10_0,
  RAPID_10_5,
  RAPID_15_10,
  CLASSICAL_30_0,
  CLASSICAL_90_30
} from '../src/index';

console.log('⏱️  EJEMPLO 4: RELOJ DE AJEDREZ\n');
console.log('='.repeat(50));

// ============================================
// 1. CREAR RELOJ BÁSICO
// ============================================

console.log('\n1️⃣ CREAR RELOJ BÁSICO:\n');

// Reloj con 10 minutos por lado (600,000 ms)
const relojBasico = new ChessClock({
  mode: TimeControlMode.SUDDEN_DEATH,
  initialTime: 10 * 60 * 1000  // en milisegundos
});

console.log('✅ Reloj creado: 10 minutos por lado');
console.log(`   Tiempo blancas: ${relojBasico.getFormattedTime(Color.WHITE)}`);
console.log(`   Tiempo negras: ${relojBasico.getFormattedTime(Color.BLACK)}`);
console.log(`   ¿Funcionando?: ${relojBasico.isRunning() ? 'Sí' : 'No'}`);

// ============================================
// 2. CONTROLES DE TIEMPO PREDEFINIDOS
// ============================================

console.log('\n' + '='.repeat(50));
console.log('\n2️⃣ CONTROLES DE TIEMPO PREDEFINIDOS:\n');

// Bullet: 1 minuto + 0 segundos incremento
const relojBullet = new ChessClock(BULLET_1_0);
console.log(`🎯 BULLET (1+0): ${relojBullet.getFormattedTime(Color.WHITE)}`);

// Blitz: 3 minutos + 2 segundos incremento
const relojBlitz = new ChessClock(BLITZ_3_2);
console.log(`⚡ BLITZ (3+2): ${relojBlitz.getFormattedTime(Color.WHITE)}`);

// Rapid: 15 minutos + 10 segundos incremento
const relojRapid = new ChessClock(RAPID_15_10);
console.log(`🏃 RAPID (15+10): ${relojRapid.getFormattedTime(Color.WHITE)}`);

// Classical: 90 minutos + 30 segundos incremento
const relojClassical = new ChessClock(CLASSICAL_90_30);
console.log(`♟️  CLASSICAL (90+30): ${relojClassical.getFormattedTime(Color.WHITE)}`);

console.log('\n📋 Todos los controles disponibles:');
console.log('   BULLET_1_0');
console.log('   BULLET_2_1');
console.log('   BLITZ_3_0');
console.log('   BLITZ_3_2');
console.log('   BLITZ_5_0');
console.log('   BLITZ_5_3');
console.log('   RAPID_10_0');
console.log('   RAPID_10_5');
console.log('   RAPID_15_10');
console.log('   CLASSICAL_30_0');
console.log('   CLASSICAL_90_30');

// ============================================
// 3. RELOJ CON INCREMENTO
// ============================================

console.log('\n' + '='.repeat(50));
console.log('\n3️⃣ RELOJ CON INCREMENTO (Fischer):\n');

// Usamos BLITZ_5_3 que ya incluye incremento de 3 segundos
const relojFischer = new ChessClock(BLITZ_5_3);

console.log('✅ Reloj 5+3 (5 minutos + 3 segundos por jugada)');
console.log(`   Tiempo inicial: ${relojFischer.getFormattedTime(Color.WHITE)}`);
console.log('   Cada vez que un jugador mueve, gana 3 segundos');

// ============================================
// 4. RELOJ CON DELAY (Bronstein)
// ============================================

console.log('\n' + '='.repeat(50));
console.log('\n4️⃣ RELOJ CON DELAY (Bronstein):\n');

const relojBronstein = new ChessClock({
  mode: TimeControlMode.BRONSTEIN,
  initialTime: 5 * 60 * 1000,  // 5 minutos
  delay: 5000                   // 5 segundos de delay
});

console.log('✅ Reloj con delay de 5 segundos');
console.log('   El reloj espera 5 segundos antes de empezar a contar');
console.log('   Si mueves en menos de 5 seg, no pierdes tiempo');

// ============================================
// 5. EVENTOS DEL RELOJ
// ============================================

console.log('\n' + '='.repeat(50));
console.log('\n5️⃣ EVENTOS DEL RELOJ:\n');

const relojEventos = new ChessClock(BLITZ_3_0);

// Registrar manejador de eventos único que recibe ClockEvent
relojEventos.on((event: ClockEvent) => {
  switch (event.type) {
    case 'tick':
      // Este evento se dispara frecuentemente, solo mostramos si el tiempo es bajo
      if (event.timeRemaining < 5000) {
        console.log(`   ⚠️  ¡Tiempo bajo! ${event.color === Color.WHITE ? 'Blancas' : 'Negras'}: ${event.timeRemaining}ms`);
      }
      break;
    case 'low_time':
      console.log(`   ⏰ Evento: TIEMPO BAJO - ${event.color === Color.WHITE ? 'Blancas' : 'Negras'}`);
      break;
    case 'critical_time':
      console.log(`   🚨 Evento: TIEMPO CRÍTICO - ${event.color === Color.WHITE ? 'Blancas' : 'Negras'}`);
      break;
    case 'flag_fallen':
      console.log(`   🏳️ Evento: BANDERA CAÍDA - ${event.color === Color.WHITE ? 'Blancas' : 'Negras'} pierden por tiempo`);
      break;
    case 'move_made':
      console.log(`   🔄 Evento: MOVIMIENTO - ${event.color === Color.WHITE ? 'Blancas' : 'Negras'} movieron`);
      break;
    case 'paused':
      console.log('   ⏸️  Evento: RELOJ PAUSADO');
      break;
    case 'resumed':
      console.log('   ▶️  Evento: RELOJ REANUDADO');
      break;
  }
});

console.log('✅ Eventos registrados');
console.log('   Tipos: tick, low_time, critical_time, flag_fallen, move_made, paused, resumed');

// ============================================
// 6. OPERACIONES DEL RELOJ
// ============================================

console.log('\n' + '='.repeat(50));
console.log('\n6️⃣ OPERACIONES DEL RELOJ:\n');

const relojOps = new ChessClock(BLITZ_5_3);

console.log(`Estado inicial: ${relojOps.getFormattedTime(Color.WHITE)} | ${relojOps.getFormattedTime(Color.BLACK)}`);
console.log(`¿Corriendo?: ${relojOps.isRunning() ? 'Sí' : 'No'}`);

// Iniciar reloj
relojOps.start(Color.WHITE);
console.log('\n▶️  Reloj iniciado (turno de blancas)');
console.log(`   ¿Corriendo?: ${relojOps.isRunning() ? 'Sí' : 'No'}`);

const estadoInicial = relojOps.getState();
console.log(`   Turno actual: ${estadoInicial.activeClock === Color.WHITE ? 'Blancas' : 'Negras'}`);

// Simular tiempo transcurrido (usamos función asíncrona)
async function simularPartida() {
  await new Promise(resolve => setTimeout(resolve, 100));

  // Cambiar turno (simula que blancas movieron)
  relojOps.switchTurn();
  console.log('\n🔄 Cambio de turno (blancas movieron)');
  
  const estadoDespues = relojOps.getState();
  console.log(`   Turno actual: ${estadoDespues.activeClock === Color.WHITE ? 'Blancas' : 'Negras'}`);
  console.log(`   Tiempo blancas: ${relojOps.getFormattedTime(Color.WHITE)} (con incremento)`);

// Simular más tiempo
  await new Promise(resolve => setTimeout(resolve, 100));

  // Pausar reloj
  relojOps.pause();
  console.log('\n⏸️  Reloj pausado');
  console.log(`   ¿Corriendo?: ${relojOps.isRunning() ? 'Sí' : 'No'}`);

  // Reanudar reloj
  relojOps.resume();
  console.log('\n▶️  Reloj reanudado');
  console.log(`   ¿Corriendo?: ${relojOps.isRunning() ? 'Sí' : 'No'}`);

  // Detener reloj
  relojOps.stop();
  console.log('\n⏹️  Reloj detenido');

  // ============================================
  // 7. OBTENER ESTADO COMPLETO
  // ============================================

  console.log('\n' + '='.repeat(50));
  console.log('\n7️⃣ ESTADO COMPLETO DEL RELOJ:\n');

  const relojEstado = new ChessClock({
    mode: TimeControlMode.FISCHER,
    initialTime: 5 * 60 * 1000,  // 5 minutos
    increment: 3000               // 3 segundos
  });

  relojEstado.start(Color.WHITE);
  relojEstado.switchTurn(); // Blancas mueven
  relojEstado.switchTurn(); // Negras mueven
  relojEstado.stop();

  const estado = relojEstado.getState();

  console.log('Estado del reloj:');
  console.log(`  Tiempo blancas: ${estado.white.timeRemaining}ms (${relojEstado.getFormattedTime(Color.WHITE)})`);
  console.log(`  Tiempo negras: ${estado.black.timeRemaining}ms (${relojEstado.getFormattedTime(Color.BLACK)})`);
  console.log(`  ¿Funcionando?: ${estado.isRunning ? 'Sí' : 'No'}`);
  console.log(`  Reloj activo: ${estado.activeClock === null ? 'ninguno' : (estado.activeClock === Color.WHITE ? 'Blancas' : 'Negras')}`);
  console.log(`  Fin por tiempo: ${estado.gameOverByTime ? 'Sí' : 'No'}`);

  // ============================================
  // 8. RESETEAR RELOJ
  // ============================================

  console.log('\n' + '='.repeat(50));
  console.log('\n8️⃣ RESETEAR RELOJ:\n');

  const relojReset = new ChessClock(BLITZ_3_0);

  // Usar algo de tiempo
  relojReset.start(Color.WHITE);
  await new Promise(resolve => setTimeout(resolve, 50));
  relojReset.stop();

  console.log(`Antes de reset: ${relojReset.getFormattedTime(Color.WHITE)}`);

  // Resetear
  relojReset.reset();

  console.log(`Después de reset: ${relojReset.getFormattedTime(Color.WHITE)}`);

  // ============================================
  // 9. INTEGRACIÓN CON PARTIDA
  // ============================================

  console.log('\n' + '='.repeat(50));
  console.log('\n9️⃣ EJEMPLO DE INTEGRACIÓN CON PARTIDA:\n');

  console.log('// Pseudocódigo de integración:\n');
  console.log(`
// Crear partida y reloj
const game = createClassicalGame();
const clock = new ChessClock(BLITZ_5_3);

// Configurar evento de tiempo agotado
clock.on((event: ClockEvent) => {
  if (event.type === 'flag_fallen') {
    console.log(\`\${event.color === Color.WHITE ? 'Blancas' : 'Negras'} pierden por tiempo!\`);
    // Terminar partida...
  }
});

// Iniciar reloj cuando empiece la partida
clock.start(Color.WHITE);

// En cada movimiento:
function hacerMovimiento(move) {
  game.makeMove(move);
  clock.switchTurn(); // Esto aplica incremento automáticamente
}
`);

  // ============================================
  // 10. ESTADÍSTICAS DE TIEMPO
  // ============================================

  console.log('='.repeat(50));
  console.log('\n🔟 ESTADÍSTICAS DE TIEMPO:\n');

  const relojStats = new ChessClock(BLITZ_5_3);
  
  // Simular algunos movimientos
  relojStats.start(Color.WHITE);
  await new Promise(resolve => setTimeout(resolve, 100));
  relojStats.switchTurn();
  await new Promise(resolve => setTimeout(resolve, 50));
  relojStats.switchTurn();
  await new Promise(resolve => setTimeout(resolve, 75));
  relojStats.stop();

  const statsBlancas = relojStats.getTimeStats(Color.WHITE);
  console.log('✅ Estadísticas de blancas:');
  console.log(`   Movimientos totales: ${statsBlancas.totalMoves}`);
  console.log(`   Tiempo total usado: ${statsBlancas.totalTimeUsed}ms`);
  console.log(`   Promedio por jugada: ${statsBlancas.averageMoveTime.toFixed(0)}ms`);
  if (statsBlancas.totalMoves > 0) {
    console.log(`   Jugada más rápida: ${statsBlancas.fastestMove}ms`);
    console.log(`   Jugada más lenta: ${statsBlancas.slowestMove}ms`);
  }

  // ============================================
  // RESUMEN
  // ============================================

  console.log('\n' + '='.repeat(50));
  console.log('\n✅ FUNCIONES DEMOSTRADAS:\n');
  console.log('  • new ChessClock(config)');
  console.log('  • BULLET_*, BLITZ_*, RAPID_*, CLASSICAL_* (constantes)');
  console.log('  • clock.start(Color.WHITE)');
  console.log('  • clock.stop()');
  console.log('  • clock.pause() / clock.resume()');
  console.log('  • clock.switchTurn()');
  console.log('  • clock.reset()');
  console.log('  • clock.getState()');
  console.log('  • clock.getFormattedTime(Color.WHITE)');
  console.log('  • clock.isRunning()');
  console.log('  • clock.getTimeStats(color)');
  console.log('  • clock.on(handler)');

  console.log('\n📣 EVENTOS DISPONIBLES (ClockEventType):');
  console.log('  • tick (cada segundo)');
  console.log('  • low_time (tiempo bajo < 30s)');
  console.log('  • critical_time (tiempo crítico < 10s)');
  console.log('  • flag_fallen (bandera caída)');
  console.log('  • move_made (movimiento realizado)');
  console.log('  • paused');
  console.log('  • resumed');

  console.log('\n🎉 ¡Ejemplo completado!\n');
}

// Ejecutar la simulación
simularPartida().catch(console.error);
