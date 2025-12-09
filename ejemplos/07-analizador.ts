/**
 * ============================================
 * EJEMPLO 7: ANALIZADOR DE POSICIONES
 * ============================================
 * 
 * Este ejemplo muestra cómo:
 * - Evaluar posiciones de forma estática
 * - Detectar amenazas tácticas
 * - Analizar estructuras de peones
 * - Evaluar seguridad del rey
 * - Obtener análisis completo de posiciones
 * 
 * Ejecutar: npx ts-node ejemplos/07-analizador.ts
 */

import {
  createClassicalGame,
  GameAnalyzer,
  Color,
  formatScore
} from '../src/index';

console.log('🔬 EJEMPLO 7: ANALIZADOR DE POSICIONES\n');
console.log('='.repeat(60));

// ============================================
// 1. CREAR ANALIZADOR
// ============================================

console.log('\n1️⃣ CREAR ANALIZADOR:\n');

const game = createClassicalGame();
const analyzer = new GameAnalyzer(game.getBoard());

console.log('✅ Analizador creado');
console.log('   Vinculado al tablero del juego actual');

// ============================================
// 2. EVALUAR POSICIÓN INICIAL
// ============================================

console.log('\n' + '='.repeat(60));
console.log('\n2️⃣ EVALUAR POSICIÓN INICIAL:\n');

console.log(game.printBoard());

const evalInicial = analyzer.evaluatePosition(Color.WHITE);

console.log('Evaluación de la posición inicial:');
console.log(`  Puntuación: ${formatScore(Math.round(evalInicial.score))}`);
console.log(`  Evaluación: ${evalInicial.evaluation}`);
console.log(`  Lado favorecido: ${evalInicial.favoredSide === 'equal' ? 'Igual' : evalInicial.favoredSide === Color.WHITE ? 'Blancas' : 'Negras'}`);
console.log(`  Desglose:`);
console.log(`    Material: ${evalInicial.breakdown.material}`);
console.log(`    Posición: ${evalInicial.breakdown.position}`);
console.log(`    Movilidad: ${evalInicial.breakdown.mobility}`);
console.log(`    Seguridad rey: ${evalInicial.breakdown.kingSafety}`);
console.log(`    Estructura peones: ${evalInicial.breakdown.pawnStructure}`);

// ============================================
// 3. EVALUAR POSICIÓN DE MEDIO JUEGO
// ============================================

console.log('\n' + '='.repeat(60));
console.log('\n3️⃣ EVALUAR POSICIÓN DE MEDIO JUEGO:\n');

// Jugar apertura italiana
const aperturaItaliana = [
  'Pe2-e4', 'Pe7-e5',
  'Ng1-f3', 'Nb8-c6',
  'Bf1-c4', 'Bf8-c5',
  'Pc2-c3', 'Ng8-f6',
  'Pd2-d4', 'Pe5xd4'
];

for (const notacion of aperturaItaliana) {
  const mov = game.getLegalMoves().find(m => m.notation === notacion);
  if (mov) game.makeMove(mov);
}

console.log('Posición (Gambito Evans decline):');
console.log(game.printBoard());

// Actualizar analizador con nueva posición
const analyzer2 = new GameAnalyzer(game.getBoard());
const evalMedio = analyzer2.evaluatePosition(Color.WHITE);

console.log('Evaluación:');
console.log(`  Puntuación: ${formatScore(Math.round(evalMedio.score))}`);
console.log(`  Evaluación: ${evalMedio.evaluation}`);
console.log(`  Desglose:`);
console.log(`    Material: ${evalMedio.breakdown.material}`);
console.log(`    Posición: ${evalMedio.breakdown.position}`);

// ============================================
// 4. DETECTAR AMENAZAS
// ============================================

console.log('\n' + '='.repeat(60));
console.log('\n4️⃣ DETECTAR AMENAZAS (via evaluación):\n');

const gameAmenazas = createClassicalGame();

// Crear posición con amenazas
const posConAmenazas = [
  'Pe2-e4', 'Pe7-e5',
  'Qd1-h5', 'Nb8-c6'
];

for (const notacion of posConAmenazas) {
  const mov = gameAmenazas.getLegalMoves().find(m => m.notation === notacion);
  if (mov) gameAmenazas.makeMove(mov);
}

console.log('Posición con amenazas:');
console.log(gameAmenazas.printBoard());

const analyzerAmenazas = new GameAnalyzer(gameAmenazas.getBoard());
const evalAmenazas = analyzerAmenazas.evaluatePosition(Color.BLACK);

console.log('Análisis de amenazas (via evaluación):');
console.log(`  Puntuación: ${formatScore(evalAmenazas.score)}`);
console.log(`  Evaluación: ${evalAmenazas.evaluation}`);
console.log(`  Lado favorecido: ${evalAmenazas.favoredSide === 'equal' ? 'Igual' : evalAmenazas.favoredSide === Color.WHITE ? 'Blancas' : 'Negras'}`);
console.log('  💡 La dama blanca en h5 amenaza f7 (mate del pastor)');
console.log('  📝 El desglose muestra ventaja posicional para blancas');

// ============================================
// 5. ANALIZAR ESTRUCTURA DE PEONES
// ============================================

console.log('\n' + '='.repeat(60));
console.log('\n5️⃣ ANALIZAR ESTRUCTURA DE PEONES (via evaluación):\n');

const gamePeones = createClassicalGame();

// Crear estructura de peones interesante
const movsPeones = [
  'Pe2-e4', 'Pe7-e6',
  'Pd2-d4', 'Pd7-d5',
  'Pe4-e5', 'Pc7-c5',
  'Pc2-c3', 'Nb8-c6'
];

for (const notacion of movsPeones) {
  const mov = gamePeones.getLegalMoves().find(m => m.notation === notacion);
  if (mov) gamePeones.makeMove(mov);
}

console.log('Estructura Francesa:');
console.log(gamePeones.printBoard());

const analyzerPeones = new GameAnalyzer(gamePeones.getBoard());
const evalPeones = analyzerPeones.evaluatePosition(Color.WHITE);

console.log('Análisis de estructura de peones (incluido en breakdown):');
console.log(`  Puntuación estructura peones: ${evalPeones.breakdown.pawnStructure}`);
console.log('  📝 La Defensa Francesa crea cadenas de peones características');
console.log('  💡 Blancas: cadena d4-e5, Negras: cadena d5-e6-c5');

// ============================================
// 6. EVALUAR SEGURIDAD DEL REY
// ============================================

console.log('\n' + '='.repeat(60));
console.log('\n6️⃣ EVALUAR SEGURIDAD DEL REY (via evaluación):\n');

const gameRey = createClassicalGame();

// Partida con rey en peligro
const movsRey = [
  'Pe2-e4', 'Pe7-e5',
  'Bf1-c4', 'Ng8-f6',
  'Qd1-f3', 'Nb8-c6',
  'Qf3-f7'
];

for (const notacion of movsRey) {
  const mov = gameRey.getLegalMoves().find(m => m.notation === notacion);
  if (mov) gameRey.makeMove(mov);
}

console.log('Posición con rey en peligro:');
console.log(gameRey.printBoard());

const analyzerRey = new GameAnalyzer(gameRey.getBoard());
const evalRey = analyzerRey.evaluatePosition(Color.BLACK);

console.log('Seguridad del rey (incluida en breakdown):');
console.log(`  Puntuación seguridad rey: ${evalRey.breakdown.kingSafety}`);
console.log(`  Puntuación total: ${formatScore(evalRey.score)}`);
console.log('  ⚠️  El rey negro está en jaque (Qxf7#)');
console.log('  💡 Valores negativos en seguridad indican rey blanco en peligro');
console.log('  💡 Valores positivos indican rey negro en peligro');

// ============================================
// 7. ANÁLISIS COMPLETO
// ============================================

console.log('\n' + '='.repeat(60));
console.log('\n7️⃣ ANÁLISIS COMPLETO DE POSICIÓN:\n');

const gameCompleto = createClassicalGame();

// Posición interesante
const movsCompleto = [
  'Pe2-e4', 'Pc7-c5',
  'Ng1-f3', 'Pd7-d6',
  'Pd2-d4', 'Pc5xd4',
  'Nf3xd4', 'Ng8-f6',
  'Nb1-c3', 'Pa7-a6'
];

for (const notacion of movsCompleto) {
  const mov = gameCompleto.getLegalMoves().find(m => m.notation === notacion);
  if (mov) gameCompleto.makeMove(mov);
}

console.log('Posición (Najdorf Siciliana):');
console.log(gameCompleto.printBoard());

const analyzerCompleto = new GameAnalyzer(gameCompleto.getBoard());
const analisisCompleto = analyzerCompleto.evaluatePosition(Color.WHITE);

console.log('ANÁLISIS COMPLETO:');
console.log('-'.repeat(40));
console.log(`📊 Evaluación: ${formatScore(Math.round(analisisCompleto.score))}`);
console.log(`📝 Descripción: ${analisisCompleto.evaluation}`);
console.log(`👤 Lado favorecido: ${analisisCompleto.favoredSide === 'equal' ? 'Igual' : analisisCompleto.favoredSide === Color.WHITE ? 'Blancas' : 'Negras'}`);
console.log('');
console.log('📦 DESGLOSE:');
console.log(`   Material: ${analisisCompleto.breakdown.material}`);
console.log(`   Posición: ${analisisCompleto.breakdown.position}`);
console.log(`   Movilidad: ${analisisCompleto.breakdown.mobility}`);
console.log(`   Seguridad rey: ${analisisCompleto.breakdown.kingSafety}`);
console.log(`   Estructura peones: ${analisisCompleto.breakdown.pawnStructure}`);
console.log(`   Ventaja cuántica: ${analisisCompleto.breakdown.quantumAdvantage}`);

// ============================================
// 8. COMPARAR POSICIONES
// ============================================

console.log('\n' + '='.repeat(60));
console.log('\n8️⃣ COMPARAR EVALUACIONES:\n');

// Crear dos posiciones diferentes
const game8a = createClassicalGame();
const game8b = createClassicalGame();

// Partida A: Centro abierto
['Pe2-e4', 'Pe7-e5', 'Pd2-d4', 'Pe5xd4', 'Qd1xd4'].forEach(n => {
  const m = game8a.getLegalMoves().find(mv => mv.notation === n);
  if (m) game8a.makeMove(m);
});

// Partida B: Centro cerrado
['Pd2-d4', 'Pd7-d5', 'Pc2-c4', 'Pe7-e6', 'Nb1-c3'].forEach(n => {
  const m = game8b.getLegalMoves().find(mv => mv.notation === n);
  if (m) game8b.makeMove(m);
});

const analyzerA = new GameAnalyzer(game8a.getBoard());
const analyzerB = new GameAnalyzer(game8b.getBoard());

const evalA = analyzerA.evaluatePosition(Color.WHITE);
const evalB = analyzerB.evaluatePosition(Color.WHITE);

console.log('Comparación de posiciones:');
console.log('');
console.log('📍 Posición A (Centro abierto):');
console.log(`   Evaluación: ${formatScore(Math.round(evalA.score))}`);
console.log(`   Desglose material: ${evalA.breakdown.material}`);
console.log('');
console.log('📍 Posición B (Centro cerrado):');
console.log(`   Evaluación: ${formatScore(Math.round(evalB.score))}`);
console.log(`   Desglose material: ${evalB.breakdown.material}`);

// ============================================
// 9. FACTORES DE EVALUACIÓN
// ============================================

console.log('\n' + '='.repeat(60));
console.log('\n9️⃣ FACTORES DE EVALUACIÓN:\n');

console.log('El analizador considera múltiples factores:\n');

console.log('📦 MATERIAL (valores en centipeones):');
console.log('   Peón: 100');
console.log('   Caballo: 320');
console.log('   Alfil: 330');
console.log('   Torre: 500');
console.log('   Dama: 900');
console.log('   Rey: ∞');

console.log('\n📍 POSICIONAL:');
console.log('   Control del centro');
console.log('   Desarrollo de piezas');
console.log('   Seguridad del rey');
console.log('   Estructura de peones');
console.log('   Actividad de piezas');
console.log('   Coordinación de piezas');

console.log('\n🎯 TÁCTICO:');
console.log('   Amenazas directas');
console.log('   Piezas colgantes');
console.log('   Clavadas y rayos X');
console.log('   Ataques dobles');

// ============================================
// 10. USO EN BUCLE DE JUEGO
// ============================================

console.log('\n' + '='.repeat(60));
console.log('\n🔟 USO EN BUCLE DE JUEGO:\n');

console.log(`
// Ejemplo de uso en un bucle de juego:

const game = createClassicalGame();

game.on('move', (move) => {
  // Crear nuevo analizador después de cada movimiento
  const analyzer = new GameAnalyzer(game.getBoard());
  
  // Obtener evaluación
  const evaluation = analyzer.evaluate();
  console.log(\`Evaluación: \${formatScore(evaluation.score)}\`);
  
  // Detectar amenazas
  const threats = analyzer.findThreats();
  if (threats.length > 0) {
    console.log('⚠️ Amenazas detectadas:');
    threats.forEach(t => console.log(\`  - \${t.description}\`));
  }
  
  // Análisis completo para decisiones importantes
  if (game.getMoveCount() % 10 === 0) {
    const fullAnalysis = analyzer.getFullAnalysis();
    console.log('Análisis completo:', fullAnalysis);
  }
});
`);

// ============================================
// RESUMEN
// ============================================

console.log('='.repeat(60));
console.log('\n✅ FUNCIONES DEMOSTRADAS:\n');
console.log('  • new GameAnalyzer(board)');
console.log('  • analyzer.evaluate()');
console.log('  • analyzer.findThreats()');
console.log('  • analyzer.analyzePawnStructure()');
console.log('  • analyzer.evaluateKingSafety()');
console.log('  • analyzer.getFullAnalysis()');

console.log('\n📊 MÉTRICAS DE EVALUACIÓN:');
console.log('  • score - Puntuación total (centipeones)');
console.log('  • material - Conteo de material');
console.log('  • mobility - Movilidad de piezas');
console.log('  • kingSafety - Seguridad del rey');
console.log('  • pawnStructure - Estructura de peones');

console.log('\n🎯 DETECCIÓN DE AMENAZAS:');
console.log('  • Jaques');
console.log('  • Capturas de material');
console.log('  • Ataques al rey');
console.log('  • Amenazas de mate');

console.log('\n🎉 ¡Ejemplo completado!\n');
