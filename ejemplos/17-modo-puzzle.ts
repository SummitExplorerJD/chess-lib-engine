/**
 * ============================================
 * EJEMPLO 17: MODO PUZZLE (TÁCTICAS)
 * ============================================
 * 
 * Este ejemplo muestra cómo:
 * - Usar el gestor de puzzles
 * - Jugar puzzles tácticos
 * - Obtener pistas
 * - Ver progreso y estadísticas
 * - Filtrar puzzles por tema
 * 
 * Ejecutar: npx ts-node ejemplos/17-modo-puzzle.ts
 */

import {
  PuzzleManager,
  PuzzleTheme,
  Color
} from '../src/index';

console.log('🧩 EJEMPLO 17: MODO PUZZLE (TÁCTICAS)\n');
console.log('='.repeat(60));

// ============================================
// 1. CREAR GESTOR DE PUZZLES
// ============================================

console.log('\n1️⃣ CREAR GESTOR DE PUZZLES:\n');

const puzzleManager = new PuzzleManager();

console.log('✅ Gestor de puzzles inicializado');
console.log('   Temas disponibles:');
console.log(`   - ${PuzzleTheme.MATE_IN_ONE}`);
console.log(`   - ${PuzzleTheme.MATE_IN_TWO}`);
console.log(`   - ${PuzzleTheme.FORK}`);
console.log(`   - ${PuzzleTheme.PIN}`);
console.log(`   - ${PuzzleTheme.SKEWER}`);
console.log(`   - ${PuzzleTheme.BACK_RANK}`);

// ============================================
// 2. OBTENER PUZZLE ALEATORIO
// ============================================

console.log('\n' + '='.repeat(60));
console.log('\n2️⃣ OBTENER PUZZLE ALEATORIO:\n');

const puzzle = puzzleManager.getRandomPuzzle();

if (puzzle) {
  console.log(`📋 Puzzle obtenido:`);
  console.log(`   ID: ${puzzle.id}`);
  console.log(`   Rating: ${puzzle.rating}`);
  console.log(`   Temas: ${puzzle.themes.join(', ')}`);
  console.log(`   Descripción: ${puzzle.description || 'N/A'}`);
  console.log(`   Turno: ${puzzle.toMove === Color.WHITE ? 'Blancas' : 'Negras'}`);
  console.log(`   Movimientos para ganar: ${puzzle.movesToWin}`);
}

// ============================================
// 3. JUGAR UN PUZZLE
// ============================================

console.log('\n' + '='.repeat(60));
console.log('\n3️⃣ JUGAR UN PUZZLE:\n');

if (puzzle) {
  // Iniciar el puzzle
  const started = puzzleManager.startPuzzle(puzzle);
  
  if (started) {
    console.log('Puzzle iniciado!');
    console.log(`FEN: ${puzzle.fen}`);
    console.log(`\nSolución esperada: ${puzzle.solution.join(', ')}`);
    
    // Simular un intento
    console.log('\nIntentando primer movimiento...');
    const result = puzzleManager.tryMove(puzzle.solution[0]);
    
    console.log(`   Correcto: ${result.correct ? 'Sí' : 'No'}`);
    console.log(`   Mensaje: ${result.message}`);
    console.log(`   Completado: ${result.completed ? 'Sí' : 'No'}`);
  }
}

// ============================================
// 4. OBTENER PISTAS
// ============================================

console.log('\n' + '='.repeat(60));
console.log('\n4️⃣ SISTEMA DE PISTAS:\n');

if (puzzle) {
  puzzleManager.startPuzzle(puzzle);
  
  const hint1 = puzzleManager.getHint();
  if (hint1) {
    console.log(`Pista nivel ${hint1.level}:`);
    console.log(`   ${hint1.hint}`);
  }
  
  const hint2 = puzzleManager.getHint();
  if (hint2) {
    console.log(`\nPista nivel ${hint2.level}:`);
    console.log(`   ${hint2.hint}`);
  }
}

// ============================================
// 5. FILTRAR PUZZLES POR TEMA
// ============================================

console.log('\n' + '='.repeat(60));
console.log('\n5️⃣ FILTRAR PUZZLES POR TEMA:\n');

const matesIn1 = puzzleManager.getPuzzlesByTheme(PuzzleTheme.MATE_IN_ONE);
console.log(`Puzzles de mate en 1: ${matesIn1.length}`);

const forkPuzzles = puzzleManager.getPuzzlesByTheme(PuzzleTheme.FORK);
console.log(`Puzzles de tenedor: ${forkPuzzles.length}`);

const pinPuzzles = puzzleManager.getPuzzlesByTheme(PuzzleTheme.PIN);
console.log(`Puzzles de clavada: ${pinPuzzles.length}`);

// ============================================
// 6. FILTRAR POR RATING
// ============================================

console.log('\n' + '='.repeat(60));
console.log('\n6️⃣ FILTRAR PUZZLES POR RATING:\n');

const easyPuzzles = puzzleManager.getPuzzlesByRating(800, 1200);
console.log(`Puzzles fáciles (800-1200): ${easyPuzzles.length}`);

const mediumPuzzles = puzzleManager.getPuzzlesByRating(1200, 1600);
console.log(`Puzzles medios (1200-1600): ${mediumPuzzles.length}`);

const hardPuzzles = puzzleManager.getPuzzlesByRating(1600, 2200);
console.log(`Puzzles difíciles (1600-2200): ${hardPuzzles.length}`);

// ============================================
// 7. VER PROGRESO
// ============================================

console.log('\n' + '='.repeat(60));
console.log('\n7️⃣ PROGRESO DEL JUGADOR:\n');

const progress = puzzleManager.getProgress();

console.log('Estadísticas:');
console.log(`   Puzzles resueltos: ${progress.puzzlesSolved}`);
console.log(`   Puzzles fallados: ${progress.puzzlesFailed}`);
console.log(`   Rating actual: ${progress.currentRating}`);
console.log(`   Racha actual: ${progress.streakCorrect}`);
console.log(`   Mejor racha: ${progress.bestStreak}`);

// ============================================
// 8. AÑADIR PUZZLES PERSONALIZADOS
// ============================================

console.log('\n' + '='.repeat(60));
console.log('\n8️⃣ AÑADIR PUZZLES PERSONALIZADOS:\n');

puzzleManager.addPuzzles([
  {
    id: 'custom_001',
    fen: 'r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4',
    solution: ['Qxf7#'],
    themes: [PuzzleTheme.MATE_IN_ONE],
    rating: 800,
    description: 'Mate del Pastor',
    toMove: Color.WHITE,
    movesToWin: 1
  }
]);

console.log('✅ Puzzle personalizado añadido');
console.log('   ID: custom_001');
console.log('   Tema: Mate en 1');
console.log('   Rating: 800');

// ============================================
// 9. TEMAS DE PUZZLES
// ============================================

console.log('\n' + '='.repeat(60));
console.log('\n9️⃣ TEMAS DE PUZZLES DISPONIBLES:\n');

console.log('Tácticos:');
console.log(`  👑 ${PuzzleTheme.MATE_IN_ONE} - Mate en 1`);
console.log(`  👑 ${PuzzleTheme.MATE_IN_TWO} - Mate en 2`);
console.log(`  👑 ${PuzzleTheme.MATE_IN_THREE} - Mate en 3`);
console.log(`  🍴 ${PuzzleTheme.FORK} - Tenedor`);
console.log(`  📌 ${PuzzleTheme.PIN} - Clavada`);
console.log(`  ↔️ ${PuzzleTheme.SKEWER} - Enfilada`);
console.log(`  💫 ${PuzzleTheme.DISCOVERED_ATTACK} - Ataque descubierto`);
console.log(`  ✓✓ ${PuzzleTheme.DOUBLE_CHECK} - Doble jaque`);
console.log(`  🔙 ${PuzzleTheme.BACK_RANK} - Mate en última fila`);
console.log(`  🐴 ${PuzzleTheme.SMOTHERED_MATE} - Mate ahogado`);

console.log('\nFinales:');
console.log(`  ♟️ ${PuzzleTheme.KING_PAWN_ENDGAME} - Final de rey y peón`);
console.log(`  ♜ ${PuzzleTheme.ROOK_ENDGAME} - Final de torres`);
console.log(`  ♛ ${PuzzleTheme.QUEEN_ENDGAME} - Final de damas`);

console.log('\nPosicionales:');
console.log(`  💱 ${PuzzleTheme.WINNING_EXCHANGE} - Cambio ganador`);
console.log(`  🪤 ${PuzzleTheme.TRAPPED_PIECE} - Pieza atrapada`);
console.log(`  🔄 ${PuzzleTheme.DEFLECTION} - Desviación`);
console.log(`  🎯 ${PuzzleTheme.DECOY} - Atracción`);

console.log('\nCuánticos:');
console.log(`  ⚛️ ${PuzzleTheme.QUANTUM_SUPERPOSITION} - Superposición`);
console.log(`  💥 ${PuzzleTheme.QUANTUM_COLLAPSE} - Colapso`);

console.log('\n' + '='.repeat(60));
console.log('\n✅ Ejemplo completado');
console.log('   El modo puzzle es ideal para');
console.log('   entrenar patrones tácticos.');
