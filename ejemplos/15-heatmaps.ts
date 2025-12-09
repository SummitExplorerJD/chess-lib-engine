/**
 * ============================================
 * EJEMPLO 15: HEATMAPS Y VISUALIZACIÓN
 * ============================================
 * 
 * Este ejemplo muestra cómo:
 * - Generar heatmaps de control del tablero
 * - Visualizar ataques y defensas
 * - Analizar seguridad del rey con heatmaps
 * - Mostrar probabilidades cuánticas
 * - Renderizar heatmaps en ASCII
 * 
 * Ejecutar: npx ts-node ejemplos/15-heatmaps.ts
 */

import {
  createClassicalGame,
  createGame,
  HeatmapGenerator,
  HeatmapRenderer,
  HeatmapType,
  Color
} from '../src/index';

console.log('🗺️ EJEMPLO 15: HEATMAPS Y VISUALIZACIÓN\n');
console.log('='.repeat(60));

// ============================================
// 1. CREAR GENERADOR DE HEATMAPS
// ============================================

console.log('\n1️⃣ CREAR GENERADOR DE HEATMAPS:\n');

const game = createClassicalGame();
const heatmapGen = new HeatmapGenerator();
const renderer = new HeatmapRenderer();

console.log('✅ Generador de heatmaps creado');
console.log('✅ Renderizador configurado');

// ============================================
// 2. HEATMAP DE CONTROL DEL TABLERO
// ============================================

console.log('\n' + '='.repeat(60));
console.log('\n2️⃣ HEATMAP DE CONTROL DEL TABLERO:\n');

// Jugar algunos movimientos
const movimientos = [
  'Pe2-e4', 'Pe7-e5',
  'Ng1-f3', 'Nb8-c6',
  'Bf1-c4', 'Bf8-c5'
];

for (const notacion of movimientos) {
  const mov = game.getLegalMoves().find(m => m.notation === notacion);
  if (mov) game.makeMove(mov);
}

console.log('Posición actual:');
console.log(game.printBoard());

// Generar heatmap de control
const controlHeatmap = heatmapGen.generateControlHeatmap(game, Color.WHITE);

console.log('\nHeatmap de control (Blancas):');
console.log(renderer.renderToASCII(controlHeatmap));
console.log('\nLeyenda: ░ = poco control, █ = máximo control');

// ============================================
// 3. HEATMAP DE ATAQUES
// ============================================

console.log('\n' + '='.repeat(60));
console.log('\n3️⃣ HEATMAP DE ATAQUES:\n');

const attackHeatmap = heatmapGen.generateAttackHeatmap(game, Color.WHITE);

console.log('Heatmap de ataques (Blancas):');
console.log(renderer.renderToASCII(attackHeatmap));
console.log('\nMuestra las casillas atacadas por piezas blancas.');

// ============================================
// 4. HEATMAP DE SEGURIDAD DEL REY
// ============================================

console.log('\n' + '='.repeat(60));
console.log('\n4️⃣ HEATMAP DE SEGURIDAD DEL REY:\n');

const kingSafetyHeatmap = heatmapGen.generateKingSafetyHeatmap(game, Color.BLACK);

console.log('Heatmap de presión sobre rey negro:');
console.log(renderer.renderToASCII(kingSafetyHeatmap));
console.log('\nMuestra zonas de peligro cerca del rey negro.');

// ============================================
// 5. HEATMAP DE ESTRUCTURA DE PEONES
// ============================================

console.log('\n' + '='.repeat(60));
console.log('\n5️⃣ HEATMAP DE ESTRUCTURA DE PEONES:\n');

const pawnHeatmap = heatmapGen.generatePawnStructureHeatmap(game, Color.WHITE);

console.log('Heatmap de estructura de peones (Blancas):');
console.log(renderer.renderToASCII(pawnHeatmap));
console.log('\nMuestra calidad de la estructura de peones:');
console.log('  - Peones pasados: alto valor');
console.log('  - Peones aislados/doblados: bajo valor');

// ============================================
// 6. HEATMAP CUÁNTICO
// ============================================

console.log('\n' + '='.repeat(60));
console.log('\n6️⃣ HEATMAP DE PROBABILIDADES CUÁNTICAS:\n');

const quantumGame = createGame();

// Hacer un movimiento SPLIT para crear superposición
const quantumMoves = quantumGame.getLegalMoves(true);
const splitMove = quantumMoves.find(m => m.isQuantum && m.notation.includes('^'));

if (splitMove) {
  quantumGame.makeMove(splitMove);
  console.log('Posición después de SPLIT:');
  console.log(quantumGame.printBoard());
  
  const quantumHeatmap = heatmapGen.generateQuantumHeatmap(quantumGame);
  
  console.log('\nHeatmap de probabilidades cuánticas:');
  console.log(renderer.renderToASCII(quantumHeatmap));
  console.log('\nMuestra dónde hay piezas en superposición.');
} else {
  console.log('No hay movimientos SPLIT disponibles en la posición inicial.');
  console.log('Usa configuración cuántica para habilitar superposición.');
}

// ============================================
// 7. TODOS LOS HEATMAPS
// ============================================

console.log('\n' + '='.repeat(60));
console.log('\n7️⃣ TIPOS DE HEATMAPS DISPONIBLES:\n');

console.log('El generador puede crear los siguientes heatmaps:');
console.log('');
console.log(`  🔴 ${HeatmapType.CONTROL}`);
console.log('     Control general del tablero');
console.log('');
console.log(`  🟠 ${HeatmapType.ATTACK}`);
console.log('     Casillas atacadas');
console.log('');
console.log(`  🟡 ${HeatmapType.DEFENSE}`);
console.log('     Piezas propias defendidas');
console.log('');
console.log(`  🟢 ${HeatmapType.MOBILITY}`);
console.log('     Movilidad potencial en cada casilla');
console.log('');
console.log(`  🔵 ${HeatmapType.KING_SAFETY}`);
console.log('     Presión sobre el rey');
console.log('');
console.log(`  🟣 ${HeatmapType.PAWN_STRUCTURE}`);
console.log('     Calidad de estructura de peones');
console.log('');
console.log(`  ⚪ ${HeatmapType.PIECE_ACTIVITY}`);
console.log('     Actividad de piezas');
console.log('');
console.log(`  ⚛️ ${HeatmapType.QUANTUM_PROBABILITY}`);
console.log('     Probabilidades cuánticas');

// ============================================
// 8. CONFIGURACIÓN DEL RENDERIZADOR
// ============================================

console.log('\n' + '='.repeat(60));
console.log('\n8️⃣ OPCIONES DE RENDERIZADO:\n');

console.log('El renderizador soporta:');
console.log('');
console.log('  📊 Salida ASCII (consola)');
console.log('     renderer.renderToASCII(heatmap)');
console.log('');
console.log('  🖼️ Salida SVG (web)');
console.log('     renderer.renderToSVG(heatmap)');
console.log('');
console.log('  🎨 Esquemas de color:');
console.log('     - red-blue (bipolar)');
console.log('     - green-red (escala)');
console.log('     - grayscale (monocromático)');
console.log('     - viridis (científico)');

console.log('\n' + '='.repeat(60));
console.log('\n✅ Ejemplo completado');
console.log('   Los heatmaps son ideales para visualizar');
console.log('   patrones estratégicos en el tablero.');
