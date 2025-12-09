/**
 * ============================================
 * EJEMPLO 10: BASE DE DATOS PGN
 * ============================================
 * 
 * Este ejemplo muestra cómo:
 * - Crear y configurar una base de datos PGN
 * - Buscar partidas por diferentes criterios
 * - Obtener estadísticas de jugadores y aperturas
 * 
 * Ejecutar: npx ts-node ejemplos/10-pgn-database.ts
 */

import {
  PGNDatabase,
  PGNGame,
  PGNSearchFilters,
  createClassicalGame
} from '../src/index';

console.log('🗄️  EJEMPLO 10: BASE DE DATOS PGN\n');
console.log('='.repeat(60));

// ============================================
// 1. CREAR BASE DE DATOS
// ============================================

console.log('\n1️⃣ CREAR BASE DE DATOS:\n');

const db = new PGNDatabase();

console.log('✅ Base de datos PGN creada');
console.log('   Lista para cargar partidas desde archivos .pgn');

// Nota: Para cargar partidas reales:
// await db.load('path/to/games.pgn');

// ============================================
// 2. SIMULAR BÚSQUEDAS (Demo sin archivos)
// ============================================

console.log('\n' + '='.repeat(60));
console.log('\n2️⃣ FILTROS DE BÚSQUEDA DISPONIBLES:\n');

// Mostrar estructura de filtros disponibles
const ejemploFiltros: PGNSearchFilters = {
  // Buscar por jugador (cualquier color)
  player: 'Kasparov',
  
  // O buscar por color específico
  // playerWhite: 'Carlsen',
  // playerBlack: 'Nakamura',
  
  // Buscar por código ECO
  eco: 'B33',  // Siciliana Sveshnikov
  
  // O por rango de ECO
  // ecoRange: { from: 'B00', to: 'B99' },  // Todas las Sicilianas
  
  // Buscar por nombre de apertura
  // opening: 'Sicilian',
  
  // Filtrar por ELO
  whiteEloMin: 2700,
  blackEloMin: 2700,
  // averageEloMin: 2600,
  
  // Filtrar por resultado
  // result: '1-0',  // Solo victorias blancas
  
  // Filtrar por fecha
  // dateFrom: '2020.01.01',
  // dateTo: '2023.12.31',
  
  // Filtrar por evento
  // event: 'World Championship',
  
  // Filtrar por número de jugadas
  minPlyCount: 40,
  // maxPlyCount: 100,
  
  // Buscar por secuencia de movimientos
  // moveSequence: ['e4', 'c5', 'Nf3', 'Nc6'],
  
  // Limitar resultados
  limit: 10
};

console.log('Ejemplo de filtros de búsqueda:');
console.log(JSON.stringify(ejemploFiltros, null, 2));

// La búsqueda se haría así:
// const resultados = db.search(ejemploFiltros);

// ============================================
// 3. MÉTODOS DISPONIBLES
// ============================================

console.log('\n' + '='.repeat(60));
console.log('\n3️⃣ MÉTODOS DISPONIBLES EN PGNDatabase:\n');

console.log('📥 Carga de datos:');
console.log('   • db.load(filePath) - Cargar archivo PGN');
console.log('   • db.loadStreaming(filePath, callbacks) - Carga con streaming');
console.log('');

console.log('🔍 Búsqueda:');
console.log('   • db.search(filters) - Buscar con filtros');
console.log('   • db.getGame(id) - Obtener partida por ID');
console.log('   • db.getAllGames() - Obtener todas las partidas');
console.log('');

console.log('📊 Estadísticas:');
console.log('   • db.getStats() - Estadísticas generales');
console.log('   • db.getPlayerStats(name) - Estadísticas de jugador');
console.log('   • db.getPlayerGames(name) - Partidas de un jugador');
console.log('   • db.getOpeningStats(eco) - Estadísticas de apertura');
console.log('');

// ============================================
// 4. EJEMPLO DE USO CON PARTIDA SIMULADA
// ============================================

console.log('\n' + '='.repeat(60));
console.log('\n4️⃣ ESTRUCTURA DE UNA PARTIDA PGN:\n');

const ejemploPartida: PGNGame = {
  id: 0,
  headers: {
    Event: 'World Championship',
    Site: 'New York',
    Date: '2023.11.15',
    Round: '1',
    White: 'Carlsen, Magnus',
    Black: 'Nakamura, Hikaru',
    Result: '1-0',
    WhiteElo: '2839',
    BlackElo: '2788',
    ECO: 'C50',
    Opening: 'Italian Game'
  },
  moves: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5', 'd3', 'Nf6', 'O-O', 'O-O'],
  result: '1-0',
  plyCount: 10
};

console.log('Encabezados:');
console.log(`   Evento: ${ejemploPartida.headers.Event}`);
console.log(`   Blancas: ${ejemploPartida.headers.White} (${ejemploPartida.headers.WhiteElo})`);
console.log(`   Negras: ${ejemploPartida.headers.Black} (${ejemploPartida.headers.BlackElo})`);
console.log(`   ECO: ${ejemploPartida.headers.ECO} - ${ejemploPartida.headers.Opening}`);
console.log(`   Resultado: ${ejemploPartida.result}`);
console.log('');
console.log('Movimientos:');
console.log(`   ${ejemploPartida.moves.slice(0, 10).join(' ')}...`);

// ============================================
// 5. ESTADÍSTICAS DE JUGADOR (Estructura)
// ============================================

console.log('\n' + '='.repeat(60));
console.log('\n5️⃣ ESTRUCTURA DE ESTADÍSTICAS:\n');

console.log('PlayerStats incluye:');
console.log('   • playerName - Nombre del jugador');
console.log('   • totalGames - Total de partidas');
console.log('   • asWhite: { games, wins, losses, draws }');
console.log('   • asBlack: { games, wins, losses, draws }');
console.log('   • winRate - Porcentaje de victorias');
console.log('   • mostPlayedOpenings - Aperturas más jugadas');
console.log('   • averageOpponentElo - ELO promedio de oponentes');

console.log('\nOpeningStats incluye:');
console.log('   • eco - Código ECO');
console.log('   • name - Nombre de la apertura');
console.log('   • totalGames - Total de partidas');
console.log('   • whiteWins, blackWins, draws');
console.log('   • whiteWinRate, drawRate');

// ============================================
// 6. EJEMPLO DE FLUJO COMPLETO
// ============================================

console.log('\n' + '='.repeat(60));
console.log('\n6️⃣ EJEMPLO DE FLUJO COMPLETO:\n');

console.log('```typescript');
console.log(`// 1. Crear base de datos
const db = new PGNDatabase();

// 2. Cargar archivo PGN
await db.load('./partidas/torneos-2023.pgn');

// 3. Ver estadísticas generales
const stats = db.getStats();
console.log(\`Total de partidas: \${stats?.totalGames}\`);

// 4. Buscar partidas de un jugador
const partidasCarlsen = db.search({ player: 'Carlsen' });

// 5. Buscar Sicilianas
const sicilianas = db.search({ 
  ecoRange: { from: 'B20', to: 'B99' } 
});

// 6. Estadísticas de jugador
const statsCarlsen = db.getPlayerStats('Carlsen');
console.log(\`Win rate: \${statsCarlsen.winRate.toFixed(1)}%\`);

// 7. Estadísticas de apertura
const statsC50 = db.getOpeningStats('C50');
console.log(\`Italian Game: \${statsC50.totalGames} partidas\`);`);
console.log('```');

// ============================================
// RESUMEN
// ============================================

console.log('\n' + '='.repeat(60));
console.log('\n✅ RESUMEN:\n');

console.log('PGNDatabase permite:');
console.log('  📥 Cargar archivos PGN (incluyendo grandes bases de datos)');
console.log('  🔍 Buscar con filtros flexibles (jugador, apertura, ELO, etc.)');
console.log('  📊 Obtener estadísticas detalladas');
console.log('  📁 Procesar archivos grandes con streaming');
console.log('');

console.log('Nota: Este ejemplo es demostrativo.');
console.log('Para uso real, cargar archivos .pgn con db.load()');

console.log('\n' + '='.repeat(60));
console.log('\n🏁 Ejemplo completado!\n');
