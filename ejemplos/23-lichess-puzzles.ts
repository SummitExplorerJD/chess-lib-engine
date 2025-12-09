/**
 * Ejemplo 23: Integración con API de Puzzles de Lichess
 * 
 * Este ejemplo demuestra cómo:
 * - Obtener el puzzle diario de Lichess
 * - Buscar puzzles por ID
 * - Usar el OnlinePuzzleManager para combinar puzzles locales y online
 * 
 * API de Lichess: https://lichess.org/api#tag/Puzzles
 */

import {
  LichessPuzzleAPI,
  OnlinePuzzleManager,
  PuzzleManager,
  PuzzleDifficulty,
  DIFFICULTY_RANGES,
  Color,
  createClassicalGame
} from '../src/index';

// Colores para la consola
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
  cyan: '\x1b[36m'
};

function log(message: string, color: string = colors.reset): void {
  console.log(`${color}${message}${colors.reset}`);
}

function separator(): void {
  console.log('═'.repeat(60));
}

async function main(): Promise<void> {
  log('\n🌐 INTEGRACIÓN CON API DE PUZZLES DE LICHESS\n', colors.bright + colors.cyan);
  separator();

  // ============================================
  // 1. Usar la API directamente
  // ============================================
  
  log('\n1️⃣  USANDO LA API DIRECTAMENTE\n', colors.bright);
  
  const api = new LichessPuzzleAPI();
  
  // Obtener puzzle diario
  log('📅 Obteniendo puzzle diario de Lichess...', colors.yellow);
  const dailyPuzzle = await api.getDailyPuzzle();
  
  if (dailyPuzzle) {
    const difficulty = PuzzleManager.getPuzzleDifficulty(dailyPuzzle.rating);
    const diffInfo = DIFFICULTY_RANGES[difficulty];
    
    log('\n✅ Puzzle diario obtenido:', colors.green);
    log(`   ID: ${dailyPuzzle.id}`, colors.reset);
    log(`   Rating: ${dailyPuzzle.rating} (${diffInfo.label})`, colors.reset);
    log(`   Temas: ${dailyPuzzle.themes.join(', ')}`, colors.reset);
    log(`   Turno: ${dailyPuzzle.toMove === Color.WHITE ? 'Blancas' : 'Negras'}`, colors.reset);
    log(`   Descripción: ${dailyPuzzle.description}`, colors.reset);
    log(`   Solución: ${dailyPuzzle.solution.join(' → ')}`, colors.magenta);
    
    // Mostrar tablero
    const game = createClassicalGame();
    game.importFromFEN(dailyPuzzle.fen);
    log('\n📋 Posición del puzzle:', colors.cyan);
    console.log(game.printBoard());
  } else {
    log('\n❌ No se pudo obtener el puzzle diario', colors.yellow);
    log('   Verifica tu conexión a internet', colors.reset);
  }

  separator();

  // ============================================
  // 2. Usar OnlinePuzzleManager
  // ============================================
  
  log('\n2️⃣  USANDO ONLINE PUZZLE MANAGER\n', colors.bright);
  
  const onlineManager = new OnlinePuzzleManager();
  
  // Cargar puzzle diario
  log('🔄 Cargando puzzle diario al manager...', colors.yellow);
  const loadedPuzzle = await onlineManager.loadDailyPuzzle();
  
  if (loadedPuzzle) {
    log('✅ Puzzle cargado exitosamente', colors.green);
    
    // Mostrar estadísticas
    const stats = onlineManager.getOnlineStats();
    log(`   Puzzles online cargados: ${stats.loaded}`, colors.reset);
    log(`   Puzzles en cache: ${stats.cached}`, colors.reset);
    
    // Iniciar el puzzle
    onlineManager.startPuzzle(loadedPuzzle);
    log('\n🎯 Puzzle iniciado. Puedes intentar resolverlo.', colors.cyan);
    
    // Obtener pistas
    log('\n💡 Pistas disponibles:', colors.magenta);
    for (let i = 0; i < 3; i++) {
      const hint = onlineManager.getHint();
      if (hint) {
        log(`   Nivel ${hint.level}: ${hint.hint}`, colors.reset);
      }
    }
  }

  separator();

  // ============================================
  // 3. Buscar puzzle por ID
  // ============================================
  
  log('\n3️⃣  BUSCAR PUZZLE POR ID\n', colors.bright);
  
  // Algunos IDs de puzzles populares de Lichess
  const exampleIds = ['CJNrp', 'Ue5lV', 'yYpQ8'];
  
  log('🔍 Buscando puzzles por ID...', colors.yellow);
  
  for (const id of exampleIds) {
    const puzzle = await api.getPuzzleById(id);
    if (puzzle) {
      const difficulty = PuzzleManager.getPuzzleDifficulty(puzzle.rating);
      log(`\n   ✅ ${id}: Rating ${puzzle.rating} (${DIFFICULTY_RANGES[difficulty].label})`, colors.green);
      log(`      Temas: ${puzzle.themes.join(', ')}`, colors.reset);
    } else {
      log(`\n   ❌ ${id}: No encontrado`, colors.yellow);
    }
  }

  separator();

  // ============================================
  // 4. Comparar puzzles locales vs online
  // ============================================
  
  log('\n4️⃣  COMPARACIÓN: PUZZLES LOCALES VS ONLINE\n', colors.bright);
  
  const localManager = new PuzzleManager();
  
  // Contar puzzles por dificultad
  const difficulties = [
    PuzzleDifficulty.EASY,
    PuzzleDifficulty.MEDIUM,
    PuzzleDifficulty.HARD,
    PuzzleDifficulty.EXPERT
  ];
  
  log('📊 Puzzles locales por dificultad:', colors.cyan);
  for (const diff of difficulties) {
    const count = localManager.getPuzzlesByDifficulty(diff).length;
    const info = DIFFICULTY_RANGES[diff];
    log(`   ${info.label}: ${count} puzzles`, colors.reset);
  }
  
  log('\n🌐 Ventajas de usar la API de Lichess:', colors.cyan);
  log('   • Miles de puzzles actualizados diariamente', colors.reset);
  log('   • Ratings verificados por millones de jugadores', colors.reset);
  log('   • Puzzles clasificados por temas específicos', colors.reset);
  log('   • Puzzle diario diferente cada día', colors.reset);
  log('   • Historial de actividad del usuario', colors.reset);

  separator();

  // ============================================
  // 5. Estadísticas de cache
  // ============================================
  
  log('\n5️⃣  ESTADÍSTICAS DE CACHE\n', colors.bright);
  
  const cacheStats = api.getCacheStats();
  log(`📦 Cache de la API:`, colors.cyan);
  log(`   Puzzles en cache: ${cacheStats.size}`, colors.reset);
  if (cacheStats.ids.length > 0) {
    log(`   IDs: ${cacheStats.ids.join(', ')}`, colors.reset);
  }

  separator();

  // ============================================
  // Resumen
  // ============================================
  
  log('\n📖 RESUMEN\n', colors.bright + colors.green);
  log('La integración con Lichess permite:', colors.reset);
  log('  1. Obtener el puzzle diario con getDailyPuzzle()', colors.reset);
  log('  2. Buscar puzzles específicos con getPuzzleById(id)', colors.reset);
  log('  3. Combinar puzzles locales y online con OnlinePuzzleManager', colors.reset);
  log('  4. Cache automático para mejorar rendimiento', colors.reset);
  log('\nEndpoints utilizados:', colors.yellow);
  log('  • GET /api/puzzle/daily - Puzzle diario', colors.reset);
  log('  • GET /api/puzzle/{id} - Puzzle por ID', colors.reset);
  log('  • GET /api/puzzle/activity - Actividad del usuario', colors.reset);
  log('  • GET /api/puzzle/dashboard/{days} - Dashboard', colors.reset);
  
  log('\n✨ ¡Listo! Ahora puedes usar puzzles de Lichess en tu aplicación.\n', colors.bright + colors.green);
}

// Ejecutar
main().catch(console.error);
