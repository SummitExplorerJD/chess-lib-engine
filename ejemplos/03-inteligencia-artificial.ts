/**
 * ============================================
 * EJEMPLO 3: INTELIGENCIA ARTIFICIAL
 * ============================================
 * 
 * Este ejemplo muestra cómo:
 * - Crear una IA con diferentes profundidades
 * - Usar dificultades predefinidas
 * - Encontrar el mejor movimiento
 * - Evaluar posiciones
 * - Jugar partidas completas contra la IA
 * 
 * Ejecutar: npx ts-node ejemplos/03-inteligencia-artificial.ts
 */

import {
  createGame,
  createClassicalGame,
  createAI,
  createAIWithDifficulty,
  getDifficultyInfo,
  AIDifficulty,
  Color,
  formatScore
} from '../src/index';

console.log('🤖 EJEMPLO 3: INTELIGENCIA ARTIFICIAL\n');
console.log('='.repeat(50));

// ============================================
// 1. NIVELES DE DIFICULTAD
// ============================================

console.log('\n1️⃣ NIVELES DE DIFICULTAD DISPONIBLES:\n');

const dificultades = getDifficultyInfo();
console.log('Dificultad    | Profundidad | Descripción');
console.log('-'.repeat(50));

for (const [nombre, info] of Object.entries(dificultades)) {
  console.log(`${nombre.padEnd(13)} | ${String(info.depth).padEnd(11)} | ${info.description}`);
}

// ============================================
// 2. CREAR IA CON PROFUNDIDAD ESPECÍFICA
// ============================================

console.log('\n' + '='.repeat(50));
console.log('\n2️⃣ CREAR IA CON PROFUNDIDAD ESPECÍFICA:\n');

const game1 = createClassicalGame();

// Crear IA con profundidad 3
const ia3 = createAI(game1, 3);
console.log('✅ IA creada con profundidad 3');
console.log(`   Profundidad: ${ia3.getDepth()}`);

// Cambiar profundidad dinámicamente
ia3.setDepth(4);
console.log(`   Nueva profundidad: ${ia3.getDepth()}`);

// ============================================
// 3. CREAR IA CON DIFICULTAD PREDEFINIDA
// ============================================

console.log('\n' + '='.repeat(50));
console.log('\n3️⃣ CREAR IA CON DIFICULTAD PREDEFINIDA:\n');

const game2 = createClassicalGame();

// Crear IAs de diferentes dificultades
const iaFacil = createAIWithDifficulty(game2, AIDifficulty.EASY);
console.log(`✅ IA EASY creada (profundidad ${iaFacil.getDepth()})`);

const iaMedia = createAIWithDifficulty(game2, AIDifficulty.MEDIUM);
console.log(`✅ IA MEDIUM creada (profundidad ${iaMedia.getDepth()})`);

const iaDificil = createAIWithDifficulty(game2, AIDifficulty.HARD);
console.log(`✅ IA HARD creada (profundidad ${iaDificil.getDepth()})`);

// ============================================
// 4. ENCONTRAR EL MEJOR MOVIMIENTO
// ============================================

console.log('\n' + '='.repeat(50));
console.log('\n4️⃣ ENCONTRAR EL MEJOR MOVIMIENTO:\n');

const game3 = createClassicalGame();
const ia = createAI(game3, 4);

console.log('Posición inicial:');
console.log(game3.printBoard());

console.log('Buscando mejor movimiento para blancas...\n');

const inicio = Date.now();
const resultado = ia.findBestMove();
const tiempo = Date.now() - inicio;

console.log('Resultado de la búsqueda:');
console.log(`  Mejor movimiento: ${resultado.bestMove?.notation}`);
console.log(`  Evaluación: ${formatScore(Math.round(resultado.evaluation))}`);
console.log(`  Nodos evaluados: ${resultado.nodesEvaluated.toLocaleString()}`);
console.log(`  Profundidad: ${resultado.depthSearched}`);
console.log(`  Tiempo: ${tiempo}ms`);

// ============================================
// 5. EVALUAR POSICIÓN ACTUAL
// ============================================

console.log('\n' + '='.repeat(50));
console.log('\n5️⃣ EVALUAR POSICIÓN ACTUAL:\n');

// Jugar algunos movimientos primero
const movimientos = [
  'Pe2-e4', 'Pe7-e5', 'Ng1-f3', 'Nb8-c6', 'Bf1-b5'
];

for (const notacion of movimientos) {
  const mov = game3.getLegalMoves().find(m => m.notation === notacion);
  if (mov) game3.makeMove(mov);
}

console.log('Posición (Apertura Española):');
console.log(game3.printBoard());

// Obtener evaluación mediante findBestMove
const evalResult = ia.findBestMove();
console.log(`Evaluación de la posición: ${formatScore(Math.round(evalResult.evaluation))}`);
console.log('(Valores positivos favorecen a blancas)\n');

// ============================================
// 6. COMPARAR PROFUNDIDADES
// ============================================

console.log('='.repeat(50));
console.log('\n6️⃣ COMPARAR PROFUNDIDADES (Tiempo vs Calidad):\n');

const gameTest = createClassicalGame();
// Hacer e4 primero
const e4 = gameTest.getLegalMoves().find(m => m.notation === 'Pe2-e4');
if (e4) gameTest.makeMove(e4);

console.log('Posición: 1.e4 (turno de negras)\n');
console.log('Profundidad | Mejor Mov | Evaluación |    Nodos   | Tiempo');
console.log('-'.repeat(60));

for (let depth = 1; depth <= 4; depth++) {
  const testAI = createAI(gameTest, depth);
  const start = Date.now();
  const result = testAI.findBestMove();
  const time = Date.now() - start;
  
  if (result.bestMove) {
    const evalStr = formatScore(Math.round(result.evaluation)).padStart(6);
    const nodesStr = result.nodesEvaluated.toString().padStart(10);
    console.log(
      `     ${depth}      |  ${result.bestMove.notation.padEnd(8)} |  ${evalStr}   | ${nodesStr} | ${time}ms`
    );
  }
}

// ============================================
// 7. JUGAR PARTIDA CONTRA LA IA
// ============================================

console.log('\n' + '='.repeat(50));
console.log('\n7️⃣ PARTIDA COMPLETA: JUGADOR vs IA\n');

const gameVsIA = createClassicalGame();
const oponente = createAIWithDifficulty(gameVsIA, AIDifficulty.EASY);

console.log('Simulando una partida corta (Blancas: Jugador, Negras: IA)\n');

// Movimientos del jugador (predefinidos para el ejemplo)
const movimientosJugador = ['Pe2-e4', 'Ng1-f3', 'Bf1-c4', 'Pd2-d3'];

for (let i = 0; i < 4; i++) {
  // Turno del jugador (blancas)
  const movJugador = gameVsIA.getLegalMoves().find(m => m.notation === movimientosJugador[i]);
  if (movJugador) {
    gameVsIA.makeMove(movJugador);
    console.log(`${i + 1}. Jugador: ${movJugador.notation}`);
  }
  
  // Verificar si el juego terminó
  const estadoVsIA = gameVsIA.getGameState();
  if (estadoVsIA.status !== 'ongoing' && estadoVsIA.status !== 'check') break;
  
  // Turno de la IA (negras)
  const movIA = oponente.findBestMove();
  if (movIA.bestMove) {
    gameVsIA.makeMove(movIA.bestMove);
    console.log(`${i + 1}... IA: ${movIA.bestMove.notation} (eval: ${formatScore(Math.round(movIA.evaluation))})`);
  }
}

console.log('\nPosición final:');
console.log(gameVsIA.printBoard());

// ============================================
// 8. IA JUEGA SOLA
// ============================================

console.log('='.repeat(50));
console.log('\n8️⃣ LA IA JUEGA CONTRA SÍ MISMA:\n');

const gameAuto = createClassicalGame();
const iaBlancas = createAI(gameAuto, 3);
const iaNegras = createAI(gameAuto, 3);

console.log('Primeros 5 movimientos de cada lado:\n');

for (let i = 0; i < 5; i++) {
  const estadoAuto = gameAuto.getGameState();
  if (estadoAuto.status !== 'ongoing' && estadoAuto.status !== 'check') break;
  // Blancas
  const movBlancas = iaBlancas.findBestMove();
  if (movBlancas.bestMove) {
    gameAuto.makeMove(movBlancas.bestMove);
    console.log(`${i + 1}. ${movBlancas.bestMove.notation}`);
  }
  
  const estadoAutoMid = gameAuto.getGameState();
  if (estadoAutoMid.status !== 'ongoing' && estadoAutoMid.status !== 'check') break;
  
  // Negras
  const movNegras = iaNegras.findBestMove();
  if (movNegras.bestMove) {
    gameAuto.makeMove(movNegras.bestMove);
    console.log(`${i + 1}... ${movNegras.bestMove.notation}`);
  }
}

console.log('\nPosición después de 5 jugadas:');
console.log(gameAuto.printBoard());

// ============================================
// 9. USAR playBestMove()
// ============================================

console.log('='.repeat(50));
console.log('\n9️⃣ MÉTODO playBestMove() - IA EJECUTA AUTOMÁTICAMENTE:\n');

const gamePlay = createClassicalGame();
const iaPlay = createAI(gamePlay, 3);

console.log('Posición inicial:');
console.log(gamePlay.printBoard());

// La IA encuentra y ejecuta el mejor movimiento automáticamente
const movJugado = iaPlay.playBestMove();

if (movJugado && movJugado.bestMove) {
  console.log(`\n✅ IA jugó automáticamente: ${movJugado.bestMove.notation}\n`);
  console.log(gamePlay.printBoard());
}

// ============================================
// RESUMEN
// ============================================

console.log('='.repeat(50));
console.log('\n✅ FUNCIONES DEMOSTRADAS:\n');
console.log('  • createAI(game, depth)');
console.log('  • createAIWithDifficulty(game, difficulty)');
console.log('  • getDifficultyInfo()');
console.log('  • ai.findBestMove()');
console.log('  • ai.playBestMove()');
console.log('  • ai.evaluatePosition()');
console.log('  • ai.getDepth() / ai.setDepth()');
console.log('  • AIDifficulty enum');

console.log('\n🎛️  DIFICULTADES DISPONIBLES:');
console.log('  • BEGINNER (profundidad 1)');
console.log('  • EASY (profundidad 2)');
console.log('  • MEDIUM (profundidad 4)');
console.log('  • HARD (profundidad 6)');
console.log('  • EXPERT (profundidad 8)');
console.log('  • MASTER (profundidad 10)');

console.log('\n🎉 ¡Ejemplo completado!\n');
