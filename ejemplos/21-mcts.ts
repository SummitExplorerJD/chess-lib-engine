/**
 * ============================================
 * EJEMPLO 21: MCTS (MONTE CARLO TREE SEARCH)
 * ============================================
 * 
 * Este ejemplo muestra cómo:
 * - Usar MCTS para selección de movimientos
 * - Configurar parámetros de simulación
 * - Analizar el árbol de búsqueda
 * 
 * Ejecutar: npx ts-node ejemplos/21-mcts.ts
 */

import {
  createClassicalGame,
  MonteCarloTreeSearch,
  MCTSConfig
} from '../src/index';

console.log('🎲 EJEMPLO 21: MCTS (MONTE CARLO TREE SEARCH)\n');
console.log('='.repeat(60));

// ============================================
// 1. INTRODUCCIÓN A MCTS
// ============================================

console.log('\n1️⃣ INTRODUCCIÓN A MCTS:\n');

console.log('MCTS es un algoritmo de búsqueda probabilístico:');
console.log('');
console.log('  📊 Cuatro fases:');
console.log('     1. SELECCIÓN - Elegir nodo prometedor');
console.log('     2. EXPANSIÓN - Añadir nodos hijos');
console.log('     3. SIMULACIÓN - Jugar partida aleatoria');
console.log('     4. RETROPROPAGACIÓN - Actualizar estadísticas');
console.log('');
console.log('  ✨ Ventajas:');
console.log('     - No necesita función de evaluación compleja');
console.log('     - Bueno para juegos con factor de ramificación alto');
console.log('     - Puede detenerse en cualquier momento');
console.log('     - Naturalmente paralizable');

// ============================================
// 2. CREAR MOTOR MCTS
// ============================================

console.log('\n' + '='.repeat(60));
console.log('\n2️⃣ CREAR MOTOR MCTS:\n');

// Configuración de MCTS
const config: Partial<MCTSConfig> = {
  maxIterations: 1000,         // Número de iteraciones
  explorationConstant: 1.41,   // √2 (balance exploración/explotación)
  simulationDepth: 50,         // Profundidad máxima de simulación
  maxTime: 5000,               // Límite de tiempo (ms)
  useQuantumSampling: true     // Muestreo cuántico
};

const mcts = new MonteCarloTreeSearch(config);

console.log('✅ Motor MCTS creado');
console.log('   Configuración:');
console.log(`   - Iteraciones máximas: ${config.maxIterations}`);
console.log(`   - Constante C: ${config.explorationConstant}`);
console.log(`   - Prof. simulación: ${config.simulationDepth}`);
console.log(`   - Tiempo límite: ${config.maxTime}ms`);
console.log(`   - Muestreo cuántico: ${config.useQuantumSampling ? 'Activado' : 'Desactivado'}`);

// ============================================
// 3. BUSCAR MEJOR MOVIMIENTO
// ============================================

console.log('\n' + '='.repeat(60));
console.log('\n3️⃣ BUSCAR MEJOR MOVIMIENTO:\n');

const game = createClassicalGame();

console.log('Posición inicial:');
console.log(game.printBoard());

console.log('\nBuscando mejor movimiento con MCTS...');
const startTime = Date.now();
const result = mcts.findBestMove(game);
const elapsed = Date.now() - startTime;

console.log(`\n⏱️ Tiempo: ${elapsed}ms`);
console.log(`📊 Simulaciones totales: ${result.totalSimulations}`);
console.log(`📊 Visitas raíz: ${result.rootVisits}`);

if (result.bestMove) {
  console.log(`🎯 Mejor movimiento: ${result.bestMove.notation}`);
} else {
  console.log('🎯 No se encontró movimiento');
}

console.log(`📈 Win rate: ${(result.winRate * 100).toFixed(1)}%`);
console.log(`🎯 Confianza: ${(result.confidence * 100).toFixed(1)}%`);

// ============================================
// 4. ANÁLISIS DEL ÁRBOL
// ============================================

console.log('\n' + '='.repeat(60));
console.log('\n4️⃣ ANÁLISIS DEL ÁRBOL DE BÚSQUEDA:\n');

console.log('Árbol de exploración (top movimientos):');
for (let i = 0; i < Math.min(5, result.explorationTree.length); i++) {
  const node = result.explorationTree[i];
  console.log(`  ${i + 1}. ${node.move}`);
  console.log(`     Visitas: ${node.visits}, Win rate: ${(node.winRate * 100).toFixed(1)}%`);
  console.log(`     UCT: ${node.uctValue.toFixed(3)}`);
}

// Variación principal
if (result.principalVariation.length > 0) {
  console.log('\nVariación principal:');
  const pvMoves = result.principalVariation.map(m => m.notation).join(' ');
  console.log(`  ${pvMoves}`);
}

// ============================================
// 5. FÓRMULA UCB1
// ============================================

console.log('\n' + '='.repeat(60));
console.log('\n5️⃣ FÓRMULA UCB1 (Upper Confidence Bound):\n');

console.log('UCB1 = Wi/Ni + C × √(ln(Np)/Ni)');
console.log('');
console.log('Donde:');
console.log('  Wi = Victorias del nodo');
console.log('  Ni = Visitas al nodo');
console.log('  Np = Visitas al padre');
console.log('  C  = Constante de exploración');
console.log('');
console.log('El primer término favorece nodos exitosos (explotación)');
console.log('El segundo término favorece nodos poco visitados (exploración)');
console.log('');
console.log(`Constante C actual: ${config.explorationConstant}`);
console.log('  C alto → más exploración');
console.log('  C bajo → más explotación');

// ============================================
// 6. MCTS VS MINIMAX
// ============================================

console.log('\n' + '='.repeat(60));
console.log('\n6️⃣ MCTS VS MINIMAX:\n');

console.log('┌─────────────────┬──────────────────┬──────────────────┐');
console.log('│ Característica  │ MCTS             │ Minimax          │');
console.log('├─────────────────┼──────────────────┼──────────────────┤');
console.log('│ Evaluación      │ Simulaciones     │ Heurística       │');
console.log('│ Búsqueda        │ Selectiva        │ Exhaustiva       │');
console.log('│ Tiempo          │ Anytime          │ Fijo por nivel   │');
console.log('│ Mejor para      │ Alta ramificación│ Baja ramificación│');
console.log('│ Cuántico        │ ✓ Natural        │ Requiere adaptar │');
console.log('└─────────────────┴──────────────────┴──────────────────┘');

// ============================================
// 7. USO EN AJEDREZ CUÁNTICO
// ============================================

console.log('\n' + '='.repeat(60));
console.log('\n7️⃣ USO EN AJEDREZ CUÁNTICO:\n');

console.log('MCTS es especialmente útil para ajedrez cuántico:');
console.log('');
console.log('  ⚛️ Superposición:');
console.log('     - Muestrea diferentes estados posibles');
console.log('     - Promedia resultados de todos los mundos');
console.log('');
console.log('  🔗 Entrelazamiento:');
console.log('     - Considera correlaciones entre piezas');
console.log('     - Simula colapsos probabilísticos');
console.log('');
console.log('  🌊 Interferencia:');
console.log('     - Explora caminos que se refuerzan');
console.log('     - Descarta caminos destructivos');

// ============================================
// 8. CONFIGURACIONES RECOMENDADAS
// ============================================

console.log('\n' + '='.repeat(60));
console.log('\n8️⃣ CONFIGURACIONES RECOMENDADAS:\n');

console.log('Para diferentes escenarios:');
console.log('');
console.log('  🎮 Partida rápida (1-2 seg):');
console.log('     maxIterations: 500, maxTime: 2000');
console.log('');
console.log('  🏆 Partida competitiva (5-10 seg):');
console.log('     maxIterations: 5000, maxTime: 10000');
console.log('');
console.log('  🔬 Análisis profundo (sin límite):');
console.log('     maxIterations: 50000, maxTime: 60000');
console.log('');
console.log('  ⚛️ Modo cuántico:');
console.log('     useQuantumSampling: true');
console.log('     simulationDepth: 30 (más variabilidad)');

console.log('\n' + '='.repeat(60));
console.log('\n✅ Ejemplo completado');
console.log('   MCTS ofrece una alternativa poderosa');
console.log('   para búsqueda de movimientos óptimos.');
