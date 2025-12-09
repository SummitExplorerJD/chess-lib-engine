/**
 * ============================================
 * EJEMPLO 5: MODOS DE JUEGO
 * ============================================
 * 
 * Este ejemplo muestra cómo:
 * - Explorar los modos de juego predefinidos
 * - Filtrar modos por categoría, tiempo y dificultad
 * - Crear partidas con modos específicos
 * - Obtener recomendaciones basadas en criterios
 * - Modos cuánticos vs clásicos
 * 
 * Ejecutar: npx ts-node ejemplos/05-modos-juego.ts
 */

import {
  createGame,
  // Tipos y enums
  GameModeCategory,
  GameModeConfig,
  QuantumDifficulty,
  
  // Modos individuales
  CLASSICAL_VS_HUMAN,
  CLASSICAL_VS_AI_EASY,
  CLASSICAL_VS_AI_MEDIUM,
  CLASSICAL_VS_AI_HARD,
  CLASSICAL_VS_AI_EXPERT,
  QUANTUM_BEGINNER,
  QUANTUM_VS_HUMAN,
  QUANTUM_ADVANCED,
  QUANTUM_EXPERT,
  QUANTUM_VS_AI_EASY,
  QUANTUM_VS_AI_MEDIUM,
  QUANTUM_VS_AI_HARD,
  BULLET_1_CLASSICAL,
  BULLET_2_CLASSICAL,
  BLITZ_3_CLASSICAL,
  BLITZ_3_2_CLASSICAL,
  BLITZ_5_CLASSICAL,
  BLITZ_5_3_CLASSICAL,
  RAPID_10_CLASSICAL,
  RAPID_15_10_CLASSICAL,
  CLASSICAL_30_MODE,
  BLITZ_5_3_QUANTUM,
  BULLET_VS_AI,
  ANALYSIS_MODE,
  OPENING_PRACTICE,
  ENDGAME_PRACTICE,
  QUANTUM_TUTORIAL,
  TIMED_MOVES_TRAINING,
  QUANTUM_CHAOS,
  QUANTUM_KING,
  HYPER_BULLET,
  QUANTUM_CHALLENGE,
  
  // Colecciones y utilidades
  ALL_GAME_MODES,
  getGameMode,
  getModesByCategory,
  getGameModeInfo,
  getAllGameModesInfo,
  filterGameModes,
  getRecommendedModes,
  getPopularMode,
  getQuickPlayModes
} from '../src/index';

console.log('🎮 EJEMPLO 5: MODOS DE JUEGO\n');
console.log('='.repeat(60));

// ============================================
// 1. VER TODOS LOS MODOS DISPONIBLES
// ============================================

console.log('\n1️⃣ TODOS LOS MODOS DE JUEGO:\n');

const todosModos = ALL_GAME_MODES;
console.log(`Total de modos: ${todosModos.length}\n`);

console.log('ID'.padEnd(30) + '| Categoría');
console.log('-'.repeat(60));

todosModos.forEach(modo => {
  console.log(`${modo.id.padEnd(29)} | ${modo.category}`);
});

// ============================================
// 2. CATEGORÍAS DE JUEGO
// ============================================

console.log('\n' + '='.repeat(60));
console.log('\n2️⃣ CATEGORÍAS DISPONIBLES:\n');

// GameModeCategory es un enum con las categorías
const categorias: Record<string, string> = {
  [GameModeCategory.CLASSICAL]: 'Ajedrez clásico tradicional',
  [GameModeCategory.QUANTUM]: 'Ajedrez cuántico con superposición y entrelazamiento',
  [GameModeCategory.SPEED]: 'Modos rápidos (bullet, blitz, rapid)',
  [GameModeCategory.TRAINING]: 'Práctica y aprendizaje',
  [GameModeCategory.CUSTOM]: 'Modos personalizados',
  [GameModeCategory.FUN]: 'Modos divertidos y casuales'
};

for (const [categoria, descripcion] of Object.entries(categorias)) {
  const modosEnCategoria = getModesByCategory(categoria as GameModeCategory);
  console.log(`📁 ${categoria} (${modosEnCategoria.length} modos)`);
  console.log(`   ${descripcion}\n`);
}

// ============================================
// 3. FILTRAR POR CATEGORÍA
// ============================================

console.log('='.repeat(60));
console.log('\n3️⃣ FILTRAR MODOS POR CATEGORÍA:\n');

// Modos clásicos
const modosClasicos = getModesByCategory(GameModeCategory.CLASSICAL);
console.log('♟️  MODOS CLÁSICOS:');
modosClasicos.forEach(m => console.log(`   - ${m.name}`));

console.log('');

// Modos cuánticos
const modosCuanticos = getModesByCategory(GameModeCategory.QUANTUM);
console.log('⚛️  MODOS CUÁNTICOS:');
modosCuanticos.forEach(m => console.log(`   - ${m.name}`));

console.log('');

// Modos de entrenamiento
const modosEntrenamiento = getModesByCategory(GameModeCategory.TRAINING);
console.log('📚 MODOS DE ENTRENAMIENTO:');
modosEntrenamiento.forEach(m => console.log(`   - ${m.name}`));

console.log('');

// Modos divertidos
const modosFun = getModesByCategory(GameModeCategory.FUN);
console.log('🎉 MODOS DIVERTIDOS:');
modosFun.forEach(m => console.log(`   - ${m.name}`));

// ============================================
// 4. FILTRAR POR CRITERIOS
// ============================================

console.log('\n' + '='.repeat(60));
console.log('\n4️⃣ FILTRAR MODOS CON filterGameModes():\n');

// Modos con control de tiempo
const modosConTiempo = filterGameModes({ hasTimeControl: true });
console.log(`⏱️  MODOS CON CONTROL DE TIEMPO (${modosConTiempo.length}):`);
modosConTiempo.slice(0, 5).forEach(m => {
  const info = getGameModeInfo(m);
  console.log(`   - ${m.name} (${info.timeDescription})`);
});
if (modosConTiempo.length > 5) {
  console.log(`   ... y ${modosConTiempo.length - 5} más`);
}

console.log('');

// Modos sin límite de tiempo
const modosSinTiempo = filterGameModes({ hasTimeControl: false });
console.log(`♾️  MODOS SIN LÍMITE DE TIEMPO (${modosSinTiempo.length}):`);
modosSinTiempo.slice(0, 5).forEach(m => console.log(`   - ${m.name}`));
if (modosSinTiempo.length > 5) {
  console.log(`   ... y ${modosSinTiempo.length - 5} más`);
}

// ============================================
// 5. MODOS CUÁNTICOS vs CLÁSICOS
// ============================================

console.log('\n' + '='.repeat(60));
console.log('\n5️⃣ MODOS CUÁNTICOS vs CLÁSICOS:\n');

// Filtrar modos cuánticos
const cuanticos = filterGameModes({ isQuantum: true });
console.log(`🔮 MODOS CUÁNTICOS (${cuanticos.length}):`);
cuanticos.forEach(m => console.log(`   - ${m.name}`));

// Filtrar modos clásicos
const clasicos = filterGameModes({ isQuantum: false });
console.log(`\n♟️  MODOS CLÁSICOS (${clasicos.length}):`);
clasicos.slice(0, 8).forEach(m => console.log(`   - ${m.name}`));
if (clasicos.length > 8) {
  console.log(`   ... y ${clasicos.length - 8} más`);
}

// ============================================
// 6. OBTENER MODO POR ID
// ============================================

console.log('\n' + '='.repeat(60));
console.log('\n6️⃣ OBTENER MODO ESPECÍFICO:\n');

const modoQuantumAdvanced = getGameMode('quantum-advanced');

if (modoQuantumAdvanced) {
  const info = getGameModeInfo(modoQuantumAdvanced);
  console.log('📌 QUANTUM ADVANCED:');
  console.log(`   ID: ${modoQuantumAdvanced.id}`);
  console.log(`   Nombre: ${modoQuantumAdvanced.name}`);
  console.log(`   Descripción: ${modoQuantumAdvanced.description}`);
  console.log(`   Categoría: ${modoQuantumAdvanced.category}`);
  console.log(`   Tiempo: ${info.timeDescription}`);
  console.log(`   Nivel cuántico: ${info.quantumLevel}`);
  console.log(`   Oponente: ${info.opponentDescription}`);
}

// ============================================
// 7. RECOMENDACIONES POR NIVEL
// ============================================

console.log('\n' + '='.repeat(60));
console.log('\n7️⃣ RECOMENDACIONES POR NIVEL DE HABILIDAD:\n');

// Para principiantes
console.log('👶 Para principiantes:');
const recomPrincipiante = getRecommendedModes('beginner');
recomPrincipiante.forEach(m => console.log(`   - ${m.name}`));

console.log('');

// Para jugadores intermedios
console.log('🎯 Para jugadores intermedios:');
const recomIntermedio = getRecommendedModes('intermediate');
recomIntermedio.forEach(m => console.log(`   - ${m.name}`));

console.log('');

// Para expertos
console.log('🏆 Para expertos:');
const recomExperto = getRecommendedModes('advanced');
recomExperto.forEach(m => console.log(`   - ${m.name}`));

// ============================================
// 8. CREAR PARTIDA CON MODO ESPECÍFICO
// ============================================

console.log('\n' + '='.repeat(60));
console.log('\n8️⃣ CREAR PARTIDA CON MODO ESPECÍFICO:\n');

// Crear partida con configuración de modo cuántico
const modoBlitz = BLITZ_5_3_QUANTUM;
const partidaCuantica = createGame(modoBlitz.gameConfig);
const configCuantica = partidaCuantica.getConfig();
const esCuantico = configCuantica.quantumDifficulty !== QuantumDifficulty.CLASSICAL;
console.log('✅ Partida Blitz 5+3 Cuántico creada');
console.log(`   Nombre del modo: ${modoBlitz.name}`);
console.log(`   Movimientos cuánticos: ${esCuantico ? 'Activados' : 'Desactivados'}`);

console.log('');

// Crear partida Bullet clásica
const modoBullet = BULLET_1_CLASSICAL;
const partidaBullet = createGame(modoBullet.gameConfig);
const configBullet = partidaBullet.getConfig();
const bulletEsCuantico = configBullet.quantumDifficulty !== QuantumDifficulty.CLASSICAL;
console.log('✅ Partida Bullet 1+0 creada');
console.log(`   Nombre del modo: ${modoBullet.name}`);
console.log(`   Movimientos cuánticos: ${bulletEsCuantico ? 'Activados' : 'Desactivados'}`);

// ============================================
// 9. EXPLORAR MODOS ESPECIALES
// ============================================

console.log('\n' + '='.repeat(60));
console.log('\n9️⃣ MODOS ESPECIALES DESTACADOS:\n');

const modosEspeciales = [
  QUANTUM_CHAOS,
  QUANTUM_KING,
  ANALYSIS_MODE,
  QUANTUM_TUTORIAL,
  QUANTUM_CHALLENGE
];

modosEspeciales.forEach(modo => {
  const info = getGameModeInfo(modo);
  console.log(`🎯 ${modo.name.toUpperCase()}`);
  console.log(`   ${modo.description}`);
  console.log(`   Tiempo: ${info.timeDescription}`);
  console.log(`   Nivel cuántico: ${info.quantumLevel}\n`);
});

// ============================================
// 10. MODOS RÁPIDOS Y POPULARES
// ============================================

console.log('='.repeat(60));
console.log('\n🔟 MODOS RÁPIDOS Y POPULARES:\n');

// Modo más popular
const popular = getPopularMode();
console.log(`🌟 MODO MÁS POPULAR: ${popular.name}`);
console.log(`   ${popular.description}\n`);

// Modos para partida rápida
console.log('⚡ MODOS PARA PARTIDA RÁPIDA:');
const quickModes = getQuickPlayModes();
quickModes.forEach(m => {
  const info = getGameModeInfo(m);
  console.log(`   - ${m.name} (${info.timeDescription})`);
});

console.log('\n// Acceso directo a modos individuales:');
console.log('CLASSICAL_VS_HUMAN');
console.log('CLASSICAL_VS_AI_EASY');
console.log('QUANTUM_BEGINNER');
console.log('QUANTUM_ADVANCED');
console.log('BLITZ_5_3_CLASSICAL');
console.log('BULLET_1_CLASSICAL');
console.log('ANALYSIS_MODE');
console.log('QUANTUM_CHAOS');

// ============================================
// RESUMEN
// ============================================

console.log('\n' + '='.repeat(60));
console.log('\n✅ FUNCIONES DEMOSTRADAS:\n');
console.log('  • ALL_GAME_MODES - Lista de todos los modos');
console.log('  • getModesByCategory(categoria) - Filtrar por categoría');
console.log('  • filterGameModes(criterios) - Filtrar por múltiples criterios');
console.log('  • getGameMode(id) - Obtener modo por ID');
console.log('  • getGameModeInfo(modo) - Información resumida');
console.log('  • getRecommendedModes(nivel) - Recomendaciones por habilidad');
console.log('  • getPopularMode() - Modo más popular');
console.log('  • getQuickPlayModes() - Modos para partida rápida');
console.log('  • createGame(modo.gameConfig) - Crear partida con configuración');

console.log('\n📁 CATEGORÍAS (GameModeCategory):');
console.log('  • CLASSICAL - Ajedrez tradicional');
console.log('  • QUANTUM - Ajedrez cuántico');
console.log('  • SPEED - Bullet, Blitz, Rapid');
console.log('  • TRAINING - Práctica y tutoriales');
console.log('  • CUSTOM - Modos personalizados');
console.log('  • FUN - Modos divertidos');

console.log('\n🔮 FILTROS CON filterGameModes():');
console.log('  • { isQuantum: true } - Solo modos cuánticos');
console.log('  • { isQuantum: false } - Solo modos clásicos');
console.log('  • { hasTimeControl: true } - Con límite de tiempo');
console.log('  • { vsAI: true } - Contra IA');
console.log('  • { vsHuman: true } - Contra humano');

console.log('\n🎉 ¡Ejemplo completado!\n');
