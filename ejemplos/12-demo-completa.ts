/**
 * ============================================
 * EJEMPLO 12: DEMO COMPLETA
 * ============================================
 * 
 * Este script muestra todas las funcionalidades
 * del motor de ajedrez cuántico en una demo
 * interactiva completa.
 * 
 * Incluye:
 * - Partida clásica
 * - Movimientos cuánticos
 * - IA jugando
 * - Reloj de ajedrez
 * - Análisis de posiciones
 * - Integración con bases de datos
 * 
 * Ejecutar: npx ts-node ejemplos/12-demo-completa.ts
 */

import {
  // Core
  createGame,
  createClassicalGame,
  createAdvancedGame,
  
  // Modos de juego
  BLITZ_5_3_CLASSICAL,
  QUANTUM_ADVANCED,
  ALL_GAME_MODES,
  
  // IA
  createAI,
  createAIWithDifficulty,
  AIDifficulty,
  
  // Reloj
  ChessClock,
  BLITZ_5_3,
  Color,
  
  // Análisis
  GameAnalyzer,
  EnhancedAnalyzer,
  
  // Utilidades
  formatScore
} from '../src/index';

// Función auxiliar para esperar
const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

// Separador visual
const separator = () => console.log('\n' + '═'.repeat(60) + '\n');

async function main() {
  console.log(`
╔══════════════════════════════════════════════════════════╗
║                                                          ║
║     ♔ ♕ ♖ ♗ ♘ ♙  QUANTUM CHESS ENGINE  ♟ ♞ ♝ ♜ ♛ ♚     ║
║                                                          ║
║              DEMO COMPLETA DE FUNCIONALIDADES            ║
║                                                          ║
╚══════════════════════════════════════════════════════════╝
  `);

  // ============================================
  // PARTE 1: PARTIDA CLÁSICA BÁSICA
  // ============================================
  
  separator();
  console.log('🎮 PARTE 1: PARTIDA CLÁSICA BÁSICA\n');
  
  const gameClasico = createClassicalGame();
  
  console.log('Posición inicial:');
  console.log(gameClasico.printBoard());
  
  // Jugar Apertura Italiana
  console.log('Jugando Apertura Italiana (Giuoco Piano)...\n');
  
  const aperturaItaliana = ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4', 'Bc5'];
  
  let moveNum = 1;
  for (let i = 0; i < aperturaItaliana.length; i++) {
    const san = aperturaItaliana[i];
    const mov = gameClasico.getLegalMoves().find(m => m.notation.includes(san) || m.notation.endsWith(san.slice(-2)));
    if (mov) {
      gameClasico.makeMove(mov);
      if (i % 2 === 0) {
        process.stdout.write(`${moveNum}. ${san} `);
      } else {
        console.log(san);
        moveNum++;
      }
    }
  }
  
  console.log('\nPosición resultante:');
  console.log(gameClasico.printBoard());
  
  const fen = gameClasico.exportToFEN();
  console.log(`FEN: ${fen}`);

  // ============================================
  // PARTE 2: MOVIMIENTOS CUÁNTICOS
  // ============================================
  
  separator();
  console.log('🔮 PARTE 2: MOVIMIENTOS CUÁNTICOS\n');
  
  const gameCuantico = createAdvancedGame();
  
  // Jugar e4 e5
  const movimientos = gameCuantico.getLegalMoves();
  const e4 = movimientos.find(m => m.notation.includes('e4'));
  if (e4) gameCuantico.makeMove(e4);
  
  const movNegras = gameCuantico.getLegalMoves();
  const e5 = movNegras.find(m => m.notation.includes('e5'));
  if (e5) gameCuantico.makeMove(e5);
  
  console.log('Posición después de 1.e4 e5:');
  console.log(gameCuantico.printBoard());
  
  // Mostrar movimientos cuánticos disponibles
  const legalMoves = gameCuantico.getLegalMoves();
  const quantumMoves = legalMoves.filter(m => m.isQuantum);
  
  if (quantumMoves.length > 0) {
    const firstQuantumMove = quantumMoves[0];
    console.log(`\n🌀 Movimientos cuánticos disponibles: ${quantumMoves.length}`);
    console.log(`   Ejemplo: ${firstQuantumMove.notation}`);
    gameCuantico.makeMove(firstQuantumMove);
    console.log('¡Movimiento cuántico ejecutado!\n');
    console.log(gameCuantico.printBoard());
  } else {
    console.log('\n(No hay movimientos cuánticos disponibles en esta posición)');
  }
  
  console.log('\n📋 Tipos de movimientos cuánticos:');
  console.log('   SPLIT - Divide una pieza en dos casillas');
  console.log('   ENTANGLE - Entrelaza dos piezas');
  console.log('   MEASURE - Colapsa superposición');

  // ============================================
  // PARTE 3: INTELIGENCIA ARTIFICIAL
  // ============================================
  
  separator();
  console.log('🤖 PARTE 3: INTELIGENCIA ARTIFICIAL\n');
  
  const gameVsIA = createClassicalGame();
  const ia = createAIWithDifficulty(gameVsIA, AIDifficulty.MEDIUM);
  
  console.log(`IA configurada: MEDIUM\n`);
  
  // Jugador hace e4
  const primerMov = gameVsIA.getLegalMoves().find(m => m.notation.includes('e4'));
  if (primerMov) {
    gameVsIA.makeMove(primerMov);
    console.log('Jugador: 1. e4');
  }
  
  // IA responde
  console.log('IA pensando...');
  const inicioIA = Date.now();
  const respuestaIA = ia.findBestMove();
  const tiempoIA = Date.now() - inicioIA;
  
  if (respuestaIA.bestMove) {
    gameVsIA.makeMove(respuestaIA.bestMove);
    console.log(`IA: 1... ${respuestaIA.bestMove.notation}`);
    console.log(`   Evaluación: ${formatScore(Math.round(respuestaIA.evaluation))}`);
    console.log(`   Nodos: ${respuestaIA.nodesEvaluated.toLocaleString()}`);
    console.log(`   Profundidad: ${respuestaIA.depthSearched}`);
    console.log(`   Tiempo: ${tiempoIA}ms`);
  }
  
  console.log('\nPosición después de 1 jugada:');
  console.log(gameVsIA.printBoard());

  // ============================================
  // PARTE 4: RELOJ DE AJEDREZ
  // ============================================
  
  separator();
  console.log('⏱️  PARTE 4: RELOJ DE AJEDREZ\n');
  
  const reloj = new ChessClock(BLITZ_5_3);
  
  console.log('Reloj configurado: 5 minutos + 3 segundos de incremento\n');
  
  // Registrar evento
  reloj.on((event) => {
    if (event.type === 'move_made') {
      console.log(`   [Evento] Movimiento realizado`);
    }
  });
  
  console.log(`Tiempo inicial blancas: ${reloj.getFormattedTime(Color.WHITE)}`);
  console.log(`Tiempo inicial negras: ${reloj.getFormattedTime(Color.BLACK)}`);
  
  // Simular uso del reloj
  console.log('\nSimulando jugadas...');
  reloj.start(Color.WHITE);
  
  await sleep(100);
  reloj.switchTurn();
  console.log(`Después de mov 1 - Blancas: ${reloj.getFormattedTime(Color.WHITE)} (con incremento)`);
  
  await sleep(100);
  reloj.switchTurn();
  console.log(`Después de mov 1... - Negras: ${reloj.getFormattedTime(Color.BLACK)} (con incremento)`);
  
  reloj.stop();
  console.log('\n✅ Reloj detenido');

  // ============================================
  // PARTE 5: ANÁLISIS DE POSICIONES
  // ============================================
  
  separator();
  console.log('🔬 PARTE 5: ANÁLISIS DE POSICIONES\n');
  
  const gameAnalisis = createClassicalGame();
  
  // Crear posición interesante - usar movimientos que encontremos
  const movsAnalisis = ['e4', 'e5', 'Qh5', 'Nc6', 'Bc4', 'Nf6'];
  
  for (const san of movsAnalisis) {
    const mov = gameAnalisis.getLegalMoves().find(m => 
      m.notation.includes(san) || m.notation.endsWith(san.slice(-2))
    );
    if (mov) gameAnalisis.makeMove(mov);
  }
  
  console.log('Posición a analizar:');
  console.log(gameAnalisis.printBoard());
  
  const analyzer = new GameAnalyzer(gameAnalisis.getBoard());
  const evaluacion = analyzer.evaluatePosition();
  
  console.log('📊 Evaluación:');
  console.log(`   Puntuación: ${formatScore(Math.round(evaluacion.score))}`);
  console.log(`   Evaluación: ${evaluacion.evaluation}`);
  console.log(`   Lado favorecido: ${evaluacion.favoredSide}`);
  
  console.log('\n📊 Desglose:');
  console.log(`   Material: ${evaluacion.breakdown.material}`);
  console.log(`   Posición: ${evaluacion.breakdown.position}`);
  console.log(`   Movilidad: ${evaluacion.breakdown.mobility}`);
  console.log(`   Seguridad rey: ${evaluacion.breakdown.kingSafety}`);
  console.log(`   Estructura peones: ${evaluacion.breakdown.pawnStructure}`);

  // ============================================
  // PARTE 6: MODOS DE JUEGO
  // ============================================
  
  separator();
  console.log('🎯 PARTE 6: MODOS DE JUEGO\n');
  
  console.log('Modos disponibles:\n');
  
  // Mostrar algunos modos destacados
  const modosDestacados = [
    BLITZ_5_3_CLASSICAL,
    QUANTUM_ADVANCED
  ];
  
  modosDestacados.forEach((modo) => {
    console.log(`📦 ${modo.name}`);
    console.log(`   Categoría: ${modo.category}`);
    const isQuantum = modo.gameConfig.allowSplit || modo.gameConfig.allowEntangle || modo.gameConfig.allowMeasure;
    console.log(`   Cuántico: ${isQuantum ? 'Sí' : 'No'}`);
    if (modo.timeControl) {
      const increment = modo.timeControl.increment ?? 0;
      console.log(`   Control de tiempo: ${modo.timeControl.initialTime / 60000}+${increment / 1000}`);
    }
    console.log('');
  });
  
  console.log(`Total de modos disponibles: ${ALL_GAME_MODES.length}`);

  // ============================================
  // PARTE 7: SERIALIZACIÓN
  // ============================================
  
  separator();
  console.log('💾 PARTE 7: SERIALIZACIÓN\n');
  
  // Usar partida anterior
  console.log('Exportando partida clásica...\n');
  
  // FEN
  const fenExport = gameClasico.exportToFEN();
  console.log('📄 FEN:');
  console.log(`   ${fenExport}\n`);
  
  // PGN
  const pgnExport = gameClasico.export('pgn', {
    event: 'Demo Quantum Chess',
    white: 'Demo',
    black: 'Demo',
    result: '*'
  });
  console.log('📄 PGN:');
  console.log(pgnExport);
  
  // JSON
  const jsonExport = gameClasico.export('json');
  const jsonObj = JSON.parse(jsonExport);
  console.log('\n📄 JSON (resumen):');
  console.log(`   Version: ${jsonObj.version || 'N/A'}`);
  console.log(`   Movimientos: ${jsonObj.moveHistory?.length || 0}`);
  console.log(`   Turno: ${jsonObj.currentTurn || 'N/A'}`);

  // ============================================
  // PARTE 8: INTEGRACIÓN CON LICHESS
  // ============================================
  
  separator();
  console.log('🌐 PARTE 8: INTEGRACIÓN CON LICHESS\n');
  
  console.log('Funcionalidades disponibles (requieren internet):');
  console.log('');
  console.log('📚 Opening Explorer:');
  console.log('   • Estadísticas de millones de partidas');
  console.log('   • Filtros por ELO y velocidad');
  console.log('   • Movimientos más populares');
  console.log('');
  console.log('☁️ Cloud Analysis:');
  console.log('   • Análisis con Stockfish nivel 8');
  console.log('   • Profundidad 30-50 plies');
  console.log('   • Múltiples variantes');
  console.log('');
  console.log('📊 Tablas Syzygy:');
  console.log('   • Finales de hasta 7 piezas');
  console.log('   • Resultado teórico perfecto');
  console.log('   • DTZ (Distance to Zeroing)');

  // ============================================
  // RESUMEN FINAL
  // ============================================
  
  separator();
  console.log(`
╔══════════════════════════════════════════════════════════╗
║                    RESUMEN DE LA DEMO                    ║
╚══════════════════════════════════════════════════════════╝

✅ Funcionalidades demostradas:

   🎮 Partida Clásica
      • Crear partidas
      • Ejecutar movimientos
      • Historial de jugadas

   🔮 Mecánicas Cuánticas
      • SPLIT (superposición)
      • ENTANGLE (entrelazamiento)
      • MEASURE (colapso)

   🤖 Inteligencia Artificial
      • Minimax + Alpha-Beta
      • Múltiples dificultades
      • Evaluación de posiciones

   ⏱️ Reloj de Ajedrez
      • Controles de tiempo
      • Incrementos Fischer
      • Eventos (tick, timeout)

   🔬 Análisis
      • Evaluación material
      • Detección de amenazas
      • Estructura de peones

   💾 Serialización
      • FEN, PGN, JSON, QPGN
      • Guardar/Cargar partidas

   🌐 Bases de Datos
      • Lichess API
      • Libros de aperturas
      • PGN Database

═══════════════════════════════════════════════════════════

📖 Ver ejemplos individuales en carpeta /ejemplos:
   01-partida-basica.ts
   02-movimientos-cuanticos.ts
   03-inteligencia-artificial.ts
   04-reloj-ajedrez.ts
   05-modos-juego.ts
   06-serializacion.ts
   07-analizador.ts
   08-lichess-api.ts
   09-opening-books.ts
   10-pgn-database.ts
   11-analizador-mejorado.ts

═══════════════════════════════════════════════════════════

🎉 ¡Demo completada exitosamente!

`);
}

// Ejecutar demo
main().catch(console.error);
