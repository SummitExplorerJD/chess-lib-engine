/**
 * ============================================
 * EJEMPLO 22: HISTORIAL DE PARTIDAS
 * ============================================
 * 
 * Este ejemplo muestra cómo:
 * - Guardar historial de partidas
 * - Registrar movimientos con timestamps
 * - Analizar partidas completadas
 * - Exportar/importar historial
 * 
 * Ejecutar: npx ts-node ejemplos/22-historial-partidas.ts
 */

import {
  createClassicalGame,
  GameHistoryManager,
  PostGameAnalyzer,
  Color
} from '../src/index';
import { PlayerInfo, GameResult } from '../src/game-history';

console.log('📚 EJEMPLO 22: HISTORIAL DE PARTIDAS\n');
console.log('='.repeat(60));

// ============================================
// 1. CREAR GESTOR DE HISTORIAL
// ============================================

console.log('\n1️⃣ CREAR GESTOR DE HISTORIAL:\n');

const historyManager = new GameHistoryManager();

console.log('✅ Gestor de historial creado');

// Definir jugadores
const white: PlayerInfo = {
  name: 'Jugador1',
  rating: 1500
};

const black: PlayerInfo = {
  name: 'IA Cuántica',
  rating: 1800,
  isAI: true,
  aiDifficulty: 'medium'
};

console.log(`  Blancas: ${white.name} (${white.rating})`);
console.log(`  Negras: ${black.name} (${black.rating})`);

// ============================================
// 2. INICIAR NUEVA PARTIDA
// ============================================

console.log('\n' + '='.repeat(60));
console.log('\n2️⃣ INICIAR NUEVA PARTIDA:\n');

const gameId = historyManager.startNewGame(white, black, {
  event: 'Torneo de Práctica',
  site: 'Local',
  timeControl: {
    initial: 600,
    increment: 5,
    type: 'rapid'
  }
});

console.log(`✅ Partida iniciada`);
console.log(`  ID: ${gameId}`);

// ============================================
// 3. REGISTRAR MOVIMIENTOS
// ============================================

console.log('\n' + '='.repeat(60));
console.log('\n3️⃣ REGISTRAR MOVIMIENTOS:\n');

const game = createClassicalGame();

// Obtener movimientos legales y hacer algunos
const legalMoves = game.getLegalMoves();

// Jugar hasta 4 movimientos o hasta que no haya más
for (let i = 0; i < Math.min(4, legalMoves.length); i++) {
  const move = legalMoves[i];
  
  historyManager.startMoveTimer();
  const result = game.makeMove(move);
  
  if (result.success) {
    const fen = game.exportToFEN();
    const timeSpent = historyManager.getMoveTime();
    
    historyManager.recordMove(move, fen, game, timeSpent);
    
    console.log(`  ${move.notation} registrado (${timeSpent}ms)`);
  }
}

// ============================================
// 4. OBTENER HISTORIAL ACTUAL
// ============================================

console.log('\n' + '='.repeat(60));
console.log('\n4️⃣ HISTORIAL ACTUAL:\n');

const currentHistory = historyManager.getCurrentHistory();

if (currentHistory) {
  console.log('Información de la partida:');
  console.log(`  Evento: ${currentHistory.event}`);
  console.log(`  Fecha: ${currentHistory.date}`);
  console.log(`  Blancas: ${currentHistory.white.name}`);
  console.log(`  Negras: ${currentHistory.black.name}`);
  console.log(`  Movimientos: ${currentHistory.moves.length}`);
  
  console.log('\nMovimientos registrados:');
  for (const histMove of currentHistory.moves) {
    const symbol = histMove.color === Color.WHITE ? '♙' : '♟';
    console.log(`  ${histMove.moveNumber}. ${symbol} ${histMove.move.notation}`);
    if (histMove.quantumState) {
      console.log(`     ⚛️ Piezas superpuestas: ${histMove.quantumState.superposedPieces}`);
    }
  }
}

// ============================================
// 5. FINALIZAR PARTIDA
// ============================================

console.log('\n' + '='.repeat(60));
console.log('\n5️⃣ FINALIZAR PARTIDA:\n');

const gameResult: GameResult = {
  winner: null,
  termination: 'draw',
  reason: 'Acuerdo mutuo'
};

historyManager.endGame(gameResult);

console.log('✅ Partida finalizada');
console.log(`  Resultado: ${gameResult.winner ? (gameResult.winner === Color.WHITE ? 'Blancas ganan' : 'Negras ganan') : 'Tablas'}`);
console.log(`  Terminación: ${gameResult.termination}`);
if (gameResult.reason) {
  console.log(`  Razón: ${gameResult.reason}`);
}

// ============================================
// 6. ANALIZAR PARTIDA
// ============================================

console.log('\n' + '='.repeat(60));
console.log('\n6️⃣ ANALIZAR PARTIDA:\n');

const analyzer = new PostGameAnalyzer();
const savedGame = historyManager.getGame(gameId);

if (savedGame) {
  console.log('Analizando partida...');
  const analysis = analyzer.analyzeGame(savedGame);
  
  console.log('\nResultados del análisis:');
  console.log(`  Precisión blancas: ${analysis.averageAccuracy.white.toFixed(1)}%`);
  console.log(`  Precisión negras: ${analysis.averageAccuracy.black.toFixed(1)}%`);
  
  console.log('\nMomentos críticos:');
  if (analysis.criticalMoments.length === 0) {
    console.log('  No se detectaron momentos críticos');
  } else {
    for (const moment of analysis.criticalMoments.slice(0, 3)) {
      console.log(`  Mov ${moment.moveNumber}: ${moment.description}`);
    }
  }
  
  console.log('\nSugerencias:');
  if (analysis.suggestions.length === 0) {
    console.log('  Sin sugerencias adicionales');
  } else {
    for (const suggestion of analysis.suggestions.slice(0, 3)) {
      console.log(`  💡 ${suggestion}`);
    }
  }
}

// ============================================
// 7. EXPORTAR HISTORIAL
// ============================================

console.log('\n' + '='.repeat(60));
console.log('\n7️⃣ EXPORTAR HISTORIAL:\n');

const json = historyManager.exportToJSON(gameId);
console.log('JSON exportado (primeros 200 caracteres):');
console.log(json.substring(0, 200) + '...');

// ============================================
// 8. LISTAR PARTIDAS GUARDADAS
// ============================================

console.log('\n' + '='.repeat(60));
console.log('\n8️⃣ PARTIDAS GUARDADAS:\n');

// Crear otra partida para demostrar listado
historyManager.startNewGame(
  { name: 'Magnus', rating: 2850 },
  { name: 'Fabiano', rating: 2800 }
);

const resultWin: GameResult = {
  winner: Color.WHITE,
  termination: 'checkmate'
};
historyManager.endGame(resultWin);

const allGames = historyManager.listGames();
console.log(`Total de partidas guardadas: ${allGames.length}`);
console.log('');

for (const game of allGames) {
  const resultText = game.result 
    ? (game.result.winner === null 
        ? '½-½' 
        : game.result.winner === Color.WHITE ? '1-0' : '0-1')
    : '*';
  console.log(`  📁 ${game.id}`);
  console.log(`     ${game.white.name} vs ${game.black.name}`);
  console.log(`     Resultado: ${resultText}, Movimientos: ${game.moves.length}`);
  console.log('');
}

// ============================================
// 9. IMPORTAR PARTIDA
// ============================================

console.log('='.repeat(60));
console.log('\n9️⃣ IMPORTAR PARTIDA:\n');

// Importar desde JSON
const importedId = historyManager.importFromJSON(json);
console.log(`✅ Partida importada con ID: ${importedId}`);

const importedGame = historyManager.getGame(importedId);
if (importedGame) {
  console.log(`  Evento: ${importedGame.event}`);
  console.log(`  Movimientos: ${importedGame.moves.length}`);
}

console.log('\n' + '='.repeat(60));
console.log('\n✅ Ejemplo completado');
console.log('   El historial permite revisar y');
console.log('   analizar partidas pasadas.');
