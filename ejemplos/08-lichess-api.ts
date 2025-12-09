/**
 * ============================================
 * EJEMPLO 8: API DE LICHESS
 * ============================================
 * 
 * Este ejemplo muestra cómo:
 * - Conectarse a la API de Lichess
 * - Consultar el explorador de aperturas
 * - Usar análisis en la nube
 * - Consultar tablas de finales (Syzygy)
 * 
 * NOTA: Requiere conexión a internet
 * 
 * Ejecutar: npx ts-node ejemplos/08-lichess-api.ts
 */

import {
  lichess,
  LichessAPI,
  createClassicalGame,
  OpeningMove
} from '../src/index';

console.log('🌐 EJEMPLO 8: API DE LICHESS\n');
console.log('='.repeat(60));

// ============================================
// FUNCIÓN PRINCIPAL ASÍNCRONA
// ============================================

async function main() {
  // ============================================
  // 1. CLIENTE DE API
  // ============================================

  console.log('\n1️⃣ CLIENTE DE API:\n');

  // lichess es la instancia por defecto exportada
  console.log('✅ Usando cliente Lichess por defecto (importado como "lichess")');
  
  // También puedes crear tu propio cliente con token
  // const miLichess = new LichessAPI({ token: 'tu-token' });

  console.log('\n📋 Funcionalidades disponibles:');
  console.log('   - getMasterGames(): Partidas de maestros');
  console.log('   - getLichessGames(): Partidas de Lichess');
  console.log('   - getCloudAnalysis(): Análisis en la nube');
  console.log('   - getTablebase(): Tablas de finales Syzygy');

  // ============================================
  // 2. EXPLORADOR DE APERTURAS - MAESTROS
  // ============================================

  console.log('\n' + '='.repeat(60));
  console.log('\n2️⃣ EXPLORADOR DE APERTURAS (Maestros):\n');

  const fenInicial = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

  try {
    console.log('Consultando posición inicial...');
    const stats = await lichess.getMasterGames(fenInicial);

    console.log(`\n📊 Estadísticas de posición inicial:`);
    console.log(`   Partidas analizadas: ${stats.white + stats.draws + stats.black}`);
    console.log(`   Victorias blancas: ${stats.white}`);
    console.log(`   Tablas: ${stats.draws}`);
    console.log(`   Victorias negras: ${stats.black}`);

    if (stats.moves && stats.moves.length > 0) {
      console.log(`\n📋 Movimientos más jugados:`);
      stats.moves.slice(0, 5).forEach((mov: OpeningMove, i: number) => {
        const total = mov.white + mov.draws + mov.black;
        const winRate = ((mov.white + mov.draws * 0.5) / total * 100).toFixed(1);
        console.log(`   ${i + 1}. ${mov.uci} (${mov.san}) - ${total} partidas, ${winRate}% para blancas`);
      });
    }
  } catch (error) {
    console.log(`⚠️  Error al consultar: ${(error as Error).message}`);
    console.log('   (Esto puede ocurrir sin conexión a internet)');
  }

  // ============================================
  // 3. EXPLORADOR - POSICIÓN ESPECÍFICA
  // ============================================

  console.log('\n' + '='.repeat(60));
  console.log('\n3️⃣ EXPLORADOR - SICILIANA NAJDORF:\n');

  // FEN después de 1.e4 c5 2.Nf3 d6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 a6
  const fenNajdorf = 'rnbqkb1r/1p2pppp/p2p1n2/8/3NP3/2N5/PPP2PPP/R1BQKB1R w KQkq - 0 6';

  try {
    console.log('Consultando Siciliana Najdorf...');
    const statsNajdorf = await lichess.getMasterGames(fenNajdorf);

    console.log(`\n📊 Estadísticas Najdorf:`);
    console.log(`   Total partidas: ${statsNajdorf.white + statsNajdorf.draws + statsNajdorf.black}`);

    if (statsNajdorf.moves && statsNajdorf.moves.length > 0) {
      console.log(`\n📋 Continuaciones principales:`);
      statsNajdorf.moves.slice(0, 5).forEach((mov: OpeningMove, i: number) => {
        console.log(`   ${i + 1}. ${mov.san} - Blancas: ${mov.white}, Tablas: ${mov.draws}, Negras: ${mov.black}`);
      });
    }

    if (statsNajdorf.topGames && statsNajdorf.topGames.length > 0) {
      console.log(`\n🏆 Partidas destacadas:`);
      statsNajdorf.topGames.slice(0, 3).forEach((game, i: number) => {
        console.log(`   ${i + 1}. ${game.white.name} vs ${game.black.name} (${game.year})`);
      });
    }
  } catch (error) {
    console.log(`⚠️  Error: ${(error as Error).message}`);
  }

  // ============================================
  // 4. ANÁLISIS EN LA NUBE
  // ============================================

  console.log('\n' + '='.repeat(60));
  console.log('\n4️⃣ ANÁLISIS EN LA NUBE:\n');

  // Posición táctica
  const fenTactico = 'r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4';
  
  console.log('Posición: Amenaza de mate del pastor');
  console.log(`FEN: ${fenTactico}`);

  try {
    const analisis = await lichess.getCloudAnalysis(fenTactico, 3);

    if (analisis) {
      console.log(`\n📊 Análisis de Stockfish:`);
      console.log(`   Profundidad: ${analisis.depth}`);
      console.log(`   KNodos: ${analisis.knodes}`);

      if (analisis.pvs && analisis.pvs.length > 0) {
        console.log(`\n📋 Mejores líneas:`);
        analisis.pvs.forEach((pv, i: number) => {
          const score = pv.cp !== undefined ? `${pv.cp / 100}` : `M${pv.mate}`;
          console.log(`   ${i + 1}. ${pv.moves} (${score})`);
        });
      }
    } else {
      console.log('   No hay análisis disponible en la nube para esta posición');
    }
  } catch (error) {
    console.log(`⚠️  Error: ${(error as Error).message}`);
  }

  // ============================================
  // 5. TABLAS DE FINALES (SYZYGY)
  // ============================================

  console.log('\n' + '='.repeat(60));
  console.log('\n5️⃣ TABLAS DE FINALES SYZYGY:\n');

  // Final de rey y dama vs rey
  const fenFinal = '8/8/8/4k3/8/8/3Q4/4K3 w - - 0 1';
  
  console.log('Final: K+Q vs K');
  console.log(`FEN: ${fenFinal}`);

  try {
    const tablebase = await lichess.getTablebase(fenFinal);

    if (tablebase) {
      console.log(`\n📊 Resultado del tablebase:`);
      console.log(`   Categoría: ${tablebase.category}`);
      console.log(`   DTZ (Distance to Zeroing): ${tablebase.dtz}`);

      if (tablebase.moves && tablebase.moves.length > 0) {
        console.log(`\n📋 Mejores movimientos:`);
        tablebase.moves.slice(0, 3).forEach((mov, i: number) => {
          console.log(`   ${i + 1}. ${mov.uci} (${mov.san}) - ${mov.category}, DTZ: ${mov.dtz}`);
        });
      }
    } else {
      console.log('   No hay datos de tablebase para esta posición');
    }
  } catch (error) {
    console.log(`⚠️  Error: ${(error as Error).message}`);
  }

  // ============================================
  // 6. INTEGRACIÓN CON PARTIDA
  // ============================================

  console.log('\n' + '='.repeat(60));
  console.log('\n6️⃣ INTEGRACIÓN CON PARTIDA:\n');

  const game = createClassicalGame();
  
  // Jugar apertura
  const movs = ['Pe2-e4', 'Pe7-e5', 'Ng1-f3'];
  for (const notacion of movs) {
    const m = game.getLegalMoves().find(mov => mov.notation === notacion);
    if (m) game.makeMove(m);
  }

  const fenActual = game.exportToFEN();
  console.log(`Posición actual: ${fenActual}`);

  try {
    const stats = await lichess.getMasterGames(fenActual);

    if (stats.moves && stats.moves.length > 0) {
      console.log(`\n💡 Continuaciones recomendadas para negras:`);
      stats.moves.slice(0, 3).forEach((mov: OpeningMove, i: number) => {
        console.log(`   ${i + 1}. ${mov.san}`);
      });
    }
  } catch (error) {
    console.log(`⚠️  Error: ${(error as Error).message}`);
  }

  // ============================================
  // RESUMEN
  // ============================================

  console.log('\n' + '='.repeat(60));
  console.log('\n✅ FUNCIONES DEMOSTRADAS:\n');
  console.log('  • lichess (instancia por defecto)');
  console.log('  • lichess.getMasterGames(fen)');
  console.log('  • lichess.getLichessGames(fen)');
  console.log('  • lichess.getCloudAnalysis(fen, multiPv)');
  console.log('  • lichess.getTablebase(fen)');

  console.log('\n📋 INTERFACES DISPONIBLES:');
  console.log('  • OpeningExplorerResponse');
  console.log('  • OpeningMove');
  console.log('  • CloudAnalysisResponse');
  console.log('  • TablebaseResponse');

  console.log('\n⚠️  NOTAS:');
  console.log('  • Requiere conexión a internet');
  console.log('  • Respeta los rate limits de Lichess');
  console.log('  • Para más funcionalidades, usa un token personal');

  console.log('\n🎉 ¡Ejemplo completado!\n');
}

// Ejecutar
main().catch(console.error);
