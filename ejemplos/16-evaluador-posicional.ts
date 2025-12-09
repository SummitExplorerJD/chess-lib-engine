/**
 * ============================================
 * EJEMPLO 16: EVALUADOR POSICIONAL AVANZADO
 * ============================================
 * 
 * Este ejemplo muestra cómo:
 * - Evaluar posiciones completas
 * - Analizar material y estructura
 * - Evaluar seguridad del rey
 * - Analizar control del centro
 * - Ver desglose de evaluación
 * 
 * Ejecutar: npx ts-node ejemplos/16-evaluador-posicional.ts
 */

import {
  createClassicalGame,
  PositionalEvaluator,
  Color
} from '../src/index';

console.log('📊 EJEMPLO 16: EVALUADOR POSICIONAL AVANZADO\n');
console.log('='.repeat(60));

// ============================================
// 1. CREAR EVALUADOR POSICIONAL
// ============================================

console.log('\n1️⃣ CREAR EVALUADOR POSICIONAL:\n');

const game = createClassicalGame();
const evaluator = new PositionalEvaluator(game.getBoard());

console.log('✅ Evaluador posicional creado');
console.log('   Evalúa:');
console.log('   - Material');
console.log('   - Estructura de peones');
console.log('   - Control del centro');
console.log('   - Seguridad del rey');
console.log('   - Actividad de piezas');
console.log('   - Espacio');
console.log('   - Coordinación');

// ============================================
// 2. EVALUACIÓN DE POSICIÓN INICIAL
// ============================================

console.log('\n' + '='.repeat(60));
console.log('\n2️⃣ EVALUACIÓN DE POSICIÓN INICIAL:\n');

console.log('Tablero:');
console.log(game.printBoard());

const evalInicial = evaluator.evaluate(Color.WHITE);

console.log(`\nEvaluación total: ${evalInicial.total.toFixed(2)}`);
console.log(`  (positivo = ventaja blancas, negativo = ventaja negras)`);
console.log('\nDesglose:');
console.log(`  Material:        ${evalInicial.material.toFixed(2)}`);
console.log(`  Est. Peones:     ${evalInicial.pawnStructure.toFixed(2)}`);
console.log(`  Control Centro:  ${evalInicial.centerControl.toFixed(2)}`);
console.log(`  Seguridad Rey:   ${evalInicial.kingSafety.toFixed(2)}`);
console.log(`  Actividad:       ${evalInicial.pieceActivity.toFixed(2)}`);
console.log(`  Espacio:         ${evalInicial.space.toFixed(2)}`);
console.log(`  Coordinación:    ${evalInicial.coordination.toFixed(2)}`);

// ============================================
// 3. EVALUACIÓN DESPUÉS DE APERTURA
// ============================================

console.log('\n' + '='.repeat(60));
console.log('\n3️⃣ EVALUACIÓN DESPUÉS DE APERTURA (Italiana):\n');

// Jugar apertura italiana
const movimientos = [
  'Pe2-e4', 'Pe7-e5',
  'Ng1-f3', 'Nb8-c6',
  'Bf1-c4', 'Bf8-c5'
];

for (const notacion of movimientos) {
  const mov = game.getLegalMoves().find(m => m.notation === notacion);
  if (mov) game.makeMove(mov);
}

console.log('Posición después de apertura Italiana:');
console.log(game.printBoard());

// Actualizar el evaluador con el nuevo tablero
evaluator.setBoard(game.getBoard());
const evalApertura = evaluator.evaluate(Color.WHITE);

console.log(`\nEvaluación total: ${evalApertura.total.toFixed(2)}`);
console.log('\nDesglose:');
console.log(`  Material:        ${evalApertura.material.toFixed(2)}`);
console.log(`  Est. Peones:     ${evalApertura.pawnStructure.toFixed(2)}`);
console.log(`  Control Centro:  ${evalApertura.centerControl.toFixed(2)}`);
console.log(`  Seguridad Rey:   ${evalApertura.kingSafety.toFixed(2)}`);
console.log(`  Actividad:       ${evalApertura.pieceActivity.toFixed(2)}`);
console.log(`  Espacio:         ${evalApertura.space.toFixed(2)}`);
console.log(`  Coordinación:    ${evalApertura.coordination.toFixed(2)}`);

// ============================================
// 4. ANÁLISIS DETALLADO
// ============================================

console.log('\n' + '='.repeat(60));
console.log('\n4️⃣ ANÁLISIS DETALLADO:\n');

console.log('Desglose del material:');
if (evalApertura.breakdown?.material) {
  const mat = evalApertura.breakdown.material;
  console.log(`  Ventaja: ${mat.advantage.toFixed(2)}`);
}

console.log('\nDesglose de estructura de peones:');
if (evalApertura.breakdown?.pawns) {
  const pawns = evalApertura.breakdown.pawns;
  console.log(`  Puntuación: ${pawns.score.toFixed(2)}`);
}

console.log('\nDesglose de seguridad del rey:');
if (evalApertura.breakdown?.king) {
  const king = evalApertura.breakdown.king;
  console.log(`  Puntuación: ${king.score.toFixed(2)}`);
}

console.log('\nDesglose de actividad de piezas:');
if (evalApertura.breakdown?.pieces) {
  const pieces = evalApertura.breakdown.pieces;
  console.log(`  Puntuación: ${pieces.score.toFixed(2)}`);
}

// ============================================
// 5. COMPARACIÓN DE POSICIONES
// ============================================

console.log('\n' + '='.repeat(60));
console.log('\n5️⃣ COMPARACIÓN DE EVALUACIONES:\n');

console.log('Evolución de la posición:');
console.log('');
console.log('  Posición inicial:');
console.log(`    Total: ${evalInicial.total.toFixed(2)}`);
console.log('');
console.log('  Después de apertura Italiana:');
console.log(`    Total: ${evalApertura.total.toFixed(2)}`);
console.log(`    Cambio: ${(evalApertura.total - evalInicial.total).toFixed(2)}`);

// ============================================
// 6. EVALUAR DESDE PERSPECTIVA DE NEGRAS
// ============================================

console.log('\n' + '='.repeat(60));
console.log('\n6️⃣ PERSPECTIVA DE LAS NEGRAS:\n');

const evalNegras = evaluator.evaluate(Color.BLACK);

console.log('Evaluación desde perspectiva negra:');
console.log(`  Total: ${evalNegras.total.toFixed(2)}`);
console.log('  (valor negativo = blancas mejor)');
console.log('  (valor positivo = negras mejor)');

// ============================================
// 7. FACTORES DE EVALUACIÓN
// ============================================

console.log('\n' + '='.repeat(60));
console.log('\n7️⃣ FACTORES DE EVALUACIÓN:\n');

console.log('El evaluador considera estos factores:');
console.log('');
console.log('  📦 MATERIAL');
console.log('     Valor de las piezas');
console.log('     P=1, N=3.2, B=3.3, R=5, Q=9');
console.log('');
console.log('  🏗️ ESTRUCTURA DE PEONES');
console.log('     Peones aislados (-penalty)');
console.log('     Peones doblados (-penalty)');
console.log('     Peones pasados (+bonus)');
console.log('     Cadenas de peones (+bonus)');
console.log('');
console.log('  🎯 CONTROL DEL CENTRO');
console.log('     d4, d5, e4, e5 (+alto valor)');
console.log('     Centro extendido (+medio valor)');
console.log('');
console.log('  🛡️ SEGURIDAD DEL REY');
console.log('     Peones escudo');
console.log('     Piezas atacantes cerca');
console.log('     Estado de enroque');
console.log('');
console.log('  ⚡ ACTIVIDAD DE PIEZAS');
console.log('     Movilidad');
console.log('     Puestos avanzados');
console.log('     Torres en columnas abiertas');
console.log('');
console.log('  🌍 ESPACIO');
console.log('     Control de casillas');
console.log('');
console.log('  🤝 COORDINACIÓN');
console.log('     Piezas que se apoyan');

console.log('\n' + '='.repeat(60));
console.log('\n✅ Ejemplo completado');
console.log('   El evaluador posicional permite analizar');
console.log('   múltiples factores estratégicos.');
