/**
 * ============================================
 * EJEMPLO 14: ANÁLISIS TÁCTICO AVANZADO
 * ============================================
 * 
 * Este ejemplo muestra cómo:
 * - Detectar clavadas (pins)
 * - Detectar tenedores (forks)
 * - Detectar ataques descubiertos
 * - Detectar skewers
 * - Análisis táctico completo
 * 
 * Ejecutar: npx ts-node ejemplos/14-analisis-tactico.ts
 */

import {
  createClassicalGame,
  TacticalAnalyzer,
  Color
} from '../src/index';

console.log('🎯 EJEMPLO 14: ANÁLISIS TÁCTICO AVANZADO\n');
console.log('='.repeat(60));

// ============================================
// 1. CREAR ANALIZADOR TÁCTICO
// ============================================

console.log('\n1️⃣ CREAR ANALIZADOR TÁCTICO:\n');

const game = createClassicalGame();
const tacticalAnalyzer = new TacticalAnalyzer(game.getBoard());

console.log('✅ Analizador táctico creado');
console.log('   Detecta:');
console.log('   - Clavadas (pins)');
console.log('   - Tenedores (forks)');
console.log('   - Ataques descubiertos');
console.log('   - Enfiladas (skewers)');
console.log('   - Piezas atrapadas');

// ============================================
// 2. DETECTAR CLAVADAS (PINS)
// ============================================

console.log('\n' + '='.repeat(60));
console.log('\n2️⃣ DETECTAR CLAVADAS (PINS):\n');

// Crear posición con clavada
const gamePin = createClassicalGame();
const movsPin = [
  'Pe2-e4', 'Pe7-e5',
  'Ng1-f3', 'Nb8-c6',
  'Bf1-b5'  // Alfil clava el caballo al rey
];

for (const notacion of movsPin) {
  const mov = gamePin.getLegalMoves().find(m => m.notation === notacion);
  if (mov) gamePin.makeMove(mov);
}

console.log('Posición con clavada (Ruy López):');
console.log(gamePin.printBoard());

// Actualizar el tablero del analizador
tacticalAnalyzer.setBoard(gamePin.getBoard());
const analysisPin = tacticalAnalyzer.analyze(Color.WHITE);

console.log(`\nAnálisis táctico:`);
console.log(`  Tácticas encontradas: ${analysisPin.tactics.length}`);
console.log(`  Amenazas del oponente: ${analysisPin.threats.length}`);
console.log(`  Puntuación táctica: ${analysisPin.score}`);

for (const tactic of analysisPin.tactics) {
  console.log(`\n  📌 ${tactic.type}`);
  console.log(`     Atacante: ${tactic.attacker}`);
  console.log(`     Objetivo: ${Array.isArray(tactic.target) ? tactic.target.join(', ') : tactic.target}`);
  console.log(`     Valor: ${tactic.value}`);
  console.log(`     ${tactic.description}`);
}

// ============================================
// 3. DETECTAR TENEDORES (FORKS)
// ============================================

console.log('\n' + '='.repeat(60));
console.log('\n3️⃣ DETECTAR TENEDORES (FORKS):\n');

// Crear posición con tenedor potencial
const gameFork = createClassicalGame();
const movsFork = ['Pe2-e4', 'Pd7-d5', 'Pe4xd5', 'Qd8xd5', 'Nb1-c3'];
for (const notacion of movsFork) {
  const mov = gameFork.getLegalMoves().find(m => m.notation === notacion);
  if (mov) gameFork.makeMove(mov);
}

console.log('Posición con potencial de tenedor:');
console.log(gameFork.printBoard());

tacticalAnalyzer.setBoard(gameFork.getBoard());
const analysisFork = tacticalAnalyzer.analyze(Color.WHITE);

console.log(`\nTácticas encontradas: ${analysisFork.tactics.length}`);
for (const tactic of analysisFork.tactics) {
  console.log(`  🍴 ${tactic.type}`);
  console.log(`     Atacante: ${tactic.attacker}`);
  console.log(`     Objetivo: ${Array.isArray(tactic.target) ? tactic.target.join(', ') : tactic.target}`);
}

// ============================================
// 4. ANÁLISIS COMPLETO
// ============================================

console.log('\n' + '='.repeat(60));
console.log('\n4️⃣ ANÁLISIS COMPLETO DE POSICIÓN:\n');

// Crear posición tácticamente rica
const gameTactico = createClassicalGame();
const movsTactico = [
  'Pe2-e4', 'Pe7-e5',
  'Ng1-f3', 'Nb8-c6',
  'Bf1-c4', 'Bf8-c5',
  'Pd2-d3', 'Ng8-f6'
];
for (const notacion of movsTactico) {
  const mov = gameTactico.getLegalMoves().find(m => m.notation === notacion);
  if (mov) gameTactico.makeMove(mov);
}

console.log('Posición compleja (Giuoco Piano):');
console.log(gameTactico.printBoard());

tacticalAnalyzer.setBoard(gameTactico.getBoard());
const fullAnalysis = tacticalAnalyzer.analyze(Color.WHITE);

console.log(`\nAnálisis completo:`);
console.log(`  Tácticas disponibles: ${fullAnalysis.tactics.length}`);
console.log(`  Amenazas del oponente: ${fullAnalysis.threats.length}`);
console.log(`  Piezas colgando: ${fullAnalysis.hangingPieces.length}`);
console.log(`  Piezas sin defender: ${fullAnalysis.undefendedPieces.length}`);
console.log(`  Piezas sobrecargadas: ${fullAnalysis.overloadedPieces.length}`);
console.log(`  Puntuación táctica: ${fullAnalysis.score}`);

// ============================================
// 5. TIPOS DE TÁCTICAS
// ============================================

console.log('\n' + '='.repeat(60));
console.log('\n5️⃣ TIPOS DE TÁCTICAS DETECTADAS:\n');

console.log('El analizador detecta:');
console.log('');
console.log('  📌 PIN (Clavada)');
console.log('     Una pieza no puede moverse porque');
console.log('     dejaría expuesta una pieza más valiosa.');
console.log('');
console.log('  🍴 FORK (Tenedor)');
console.log('     Una pieza ataca dos o más objetivos');
console.log('     simultáneamente.');
console.log('');
console.log('  💫 DISCOVERED (Ataque Descubierto)');
console.log('     Mover una pieza revela un ataque de otra.');
console.log('');
console.log('  ↔️ SKEWER (Enfilada)');
console.log('     Como la clavada, pero la pieza valiosa');
console.log('     está delante.');
console.log('');
console.log('  🪤 TRAPPED (Pieza Atrapada)');
console.log('     Una pieza sin casillas seguras.');

console.log('\n' + '='.repeat(60));
console.log('\n✅ Ejemplo completado');
console.log('   El analizador táctico encuentra');
console.log('   oportunidades y previene errores.');
