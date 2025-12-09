/**
 * Ejemplo de uso del Motor de Ajedrez Cuántico
 * 
 * Ejecutar con: npx ts-node src/example.ts
 */

import { 
  createGame,
  createClassicalGame,
  QuantumMoveType,
  PieceType,
  exportGame,
  importGameFromFEN,
  GameSerializer,
  createAnalyzer,
  quickEvaluate,
  formatScore,
  GameAnalyzer,
  Color,
  createAI,
  createAIWithDifficulty,
  getDifficultyInfo,
  AIDifficulty,
  // Reloj de ajedrez
  ChessClock,
  createClock,
  createClockFromString,
  getPresetConfigs,
  BLITZ_5_3,
  RAPID_15_10,
  BULLET_2_1,
  TimeCategory,
  // Modos de juego
  GameModeCategory,
  ALL_GAME_MODES,
  getGameMode,
  getModesByCategory,
  getGameModeInfo,
  filterGameModes,
  getRecommendedModes,
  getQuickPlayModes,
  BLITZ_5_3_CLASSICAL,
  QUANTUM_VS_HUMAN,
  QUANTUM_CHAOS,
  ANALYSIS_MODE,
  // Bases de datos
  LichessAPI,
  lichess,
  OpeningBook,
  createBasicOpeningBook,
  PGNDatabase,
  createEnhancedAnalyzer,
  createLichessAnalyzer,
  EnhancedAnalyzer
} from './index';

function demoAnalisis() {
  console.log('🎮 Motor de Ajedrez Cuántico v1.0\n');
  console.log('=' .repeat(50));
  console.log('🔬 DEMO: ANALIZADOR DE PARTIDAS\n');

  // ==========================================
  // CREAR Y JUGAR UNA PARTIDA
  // ==========================================
  console.log('1️⃣  Creando partida de ejemplo...\n');
  
  const game = createGame();
  
  // Jugar apertura italiana
  const moves = [
    { from: { file: 4, rank: 1 }, to: { file: 4, rank: 3 } }, // e4
    { from: { file: 4, rank: 6 }, to: { file: 4, rank: 4 } }, // e5
    { from: { file: 6, rank: 0 }, to: { file: 5, rank: 2 } }, // Nf3
    { from: { file: 1, rank: 7 }, to: { file: 2, rank: 5 } }, // Nc6
    { from: { file: 5, rank: 0 }, to: { file: 2, rank: 3 } }, // Bc4
    { from: { file: 5, rank: 7 }, to: { file: 2, rank: 4 } }, // Bc5
  ];
  
  console.log('Apertura Italiana:');
  for (const seq of moves) {
    const legalMoves = game.getLegalMoves();
    const move = legalMoves.find(m => 
      m.from.file === seq.from.file && m.from.rank === seq.from.rank &&
      (m.to as any).file === seq.to.file && (m.to as any).rank === seq.to.rank &&
      !m.isQuantum
    );
    if (move) {
      game.makeMove(move);
      console.log(`  ${move.notation}`);
    }
  }
  
  console.log('\n' + game.printBoard());

  // ==========================================
  // EVALUACIÓN DE POSICIÓN
  // ==========================================
  console.log('\n' + '=' .repeat(50));
  console.log('📊 EVALUACIÓN DE POSICIÓN\n');
  
  const analyzer = createAnalyzer(game);
  const evaluation = analyzer.evaluatePosition(game.getGameState().currentTurn);
  
  console.log(`Puntuación: ${formatScore(evaluation.score)}`);
  console.log(`Evaluación: ${evaluation.evaluation}`);
  console.log(`Favorece a: ${evaluation.favoredSide === 'equal' ? 'Ninguno (igual)' : evaluation.favoredSide}`);
  
  console.log('\nDesglose:');
  console.log(`  Material:       ${formatScore(evaluation.breakdown.material)}`);
  console.log(`  Posición:       ${formatScore(evaluation.breakdown.position)}`);
  console.log(`  Movilidad:      ${formatScore(evaluation.breakdown.mobility)}`);
  console.log(`  Seguridad Rey:  ${formatScore(evaluation.breakdown.kingSafety)}`);
  console.log(`  Est. Peones:    ${formatScore(evaluation.breakdown.pawnStructure)}`);
  console.log(`  Ventaja Quant:  ${formatScore(evaluation.breakdown.quantumAdvantage)}`);
  
  console.log(`\nFase del juego: ${analyzer.detectGamePhase()}`);

  // ==========================================
  // HACER UN MOVIMIENTO CUÁNTICO
  // ==========================================
  console.log('\n' + '=' .repeat(50));
  console.log('⚛️  MOVIMIENTO CUÁNTICO + ANÁLISIS\n');
  
  const splitMoves = game.getLegalMoves().filter(m => m.type === QuantumMoveType.SPLIT);
  if (splitMoves.length > 0) {
    // Elegir un SPLIT del caballo
    const knightSplit = splitMoves.find(m => 
      game.getBoard().getPiece(m.pieceId)?.type === PieceType.KNIGHT
    );
    
    if (knightSplit) {
      console.log(`Ejecutando: ${knightSplit.notation}`);
      game.makeMove(knightSplit);
      console.log('\n' + game.printBoard());
      
      // Re-evaluar
      const evalAfter = quickEvaluate(game);
      console.log(`\nEvaluación después del SPLIT: ${formatScore(evalAfter.score)}`);
      console.log(`Ventaja cuántica: ${formatScore(evalAfter.breakdown.quantumAdvantage)}`);
    }
  }

  // ==========================================
  // ANALIZAR POSICIÓN FAMOSA
  // ==========================================
  console.log('\n' + '=' .repeat(50));
  console.log('♟️  ANÁLISIS: Posición del Mate Pastor\n');
  
  // Posición justo antes del mate pastor
  const scholarFEN = 'r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4';
  const scholarGame = importGameFromFEN(scholarFEN);
  
  console.log(scholarGame.printBoard());
  
  const scholarAnalyzer = createAnalyzer(scholarGame);
  const scholarEval = scholarAnalyzer.evaluatePosition(Color.WHITE);
  
  console.log(`\nEvaluación: ${formatScore(scholarEval.score)}`);
  console.log(`Blancas tienen amenaza de mate en f7!`);
  
  // Mostrar movimientos legales que dan mate
  const mateMoves = scholarGame.getLegalMoves().filter(m => {
    const to = m.to as any;
    return to.file === 5 && to.rank === 6; // f7
  });
  
  if (mateMoves.length > 0) {
    console.log(`\nMovimiento ganador: ${mateMoves[0].notation}`);
  }

  // ==========================================
  // ESTADÍSTICAS DE PARTIDA
  // ==========================================
  console.log('\n' + '=' .repeat(50));
  console.log('📈 ESTADÍSTICAS DE LA PARTIDA\n');
  
  const gameData = game.exportToJSON();
  const stats = analyzer.calculateStatistics(gameData);
  
  console.log('Movimientos:');
  console.log(`  Total: ${stats.totalMoves}`);
  console.log(`  Blancas: ${stats.whiteMoves}`);
  console.log(`  Negras: ${stats.blackMoves}`);
  
  console.log('\nReglas especiales:');
  console.log(`  Capturas: ${stats.captures}`);
  console.log(`  Jaques: ${stats.checks}`);
  console.log(`  Enroques: ${stats.castles}`);
  
  console.log('\nMovimientos cuánticos:');
  console.log(`  SPLIT: ${stats.splits}`);
  console.log(`  ENTANGLE: ${stats.entanglements}`);
  console.log(`  MEASURE: ${stats.measurements}`);
  console.log(`  Colapsos: ${stats.collapses}`);

  // ==========================================
  // VALORES DE PIEZAS
  // ==========================================
  console.log('\n' + '=' .repeat(50));
  console.log('♛ VALORES DE PIEZAS (centipawns)\n');
  
  console.log(`  Peón:    ${GameAnalyzer.getPieceValue(PieceType.PAWN)}`);
  console.log(`  Caballo: ${GameAnalyzer.getPieceValue(PieceType.KNIGHT)}`);
  console.log(`  Alfil:   ${GameAnalyzer.getPieceValue(PieceType.BISHOP)}`);
  console.log(`  Torre:   ${GameAnalyzer.getPieceValue(PieceType.ROOK)}`);
  console.log(`  Dama:    ${GameAnalyzer.getPieceValue(PieceType.QUEEN)}`);

  // ==========================================
  // RESUMEN
  // ==========================================
  console.log('\n' + '=' .repeat(50));
  console.log('📋 FUNCIONES DEL ANALIZADOR\n');
  
  console.log('✅ evaluatePosition()   - Evalúa posición actual');
  console.log('✅ detectGamePhase()    - Apertura/Medio/Final');
  console.log('✅ analyzeMove()        - Analiza calidad del movimiento');
  console.log('✅ detectThreats()      - Detecta amenazas');
  console.log('✅ detectTactics()      - Fork, clavada, rayos X...');
  console.log('✅ analyzeGame()        - Reporte completo');
  console.log('✅ calculateStatistics() - Estadísticas');
  console.log('✅ generateQuantumInsights() - Insights cuánticos');
  
  console.log('\n✨ Analizador implementado exitosamente ✨');
}

function demoIA() {
  console.log('\n' + '=' .repeat(50));
  console.log('🤖 DEMO: INTELIGENCIA ARTIFICIAL\n');
  
  // ==========================================
  // NIVELES DE DIFICULTAD
  // ==========================================
  console.log('📊 NIVELES DE DIFICULTAD DISPONIBLES:\n');
  
  const difficultyInfo = getDifficultyInfo();
  const difficulties: AIDifficulty[] = [
    AIDifficulty.BEGINNER, 
    AIDifficulty.EASY, 
    AIDifficulty.MEDIUM, 
    AIDifficulty.HARD, 
    AIDifficulty.EXPERT,
    AIDifficulty.MASTER
  ];
  
  for (const diff of difficulties) {
    const info = difficultyInfo[diff];
    console.log(`  ${diff.toUpperCase()}:`);
    console.log(`    Profundidad: ${info.depth}`);
    console.log(`    Descripción: ${info.description}\n`);
  }
  
  // ==========================================
  // CREAR IA CON PROFUNDIDAD PERSONALIZADA
  // ==========================================
  console.log('=' .repeat(50));
  console.log('🎯 IA CON PROFUNDIDAD PERSONALIZADA (1-10)\n');
  
  // Crear IA con profundidad 4
  const game = createGame();
  const ai = createAI(game, 4);
  
  console.log(`IA creada con profundidad: 4`);
  console.log(`Configuración: Tiempo límite 30s, movimientos cuánticos habilitados\n`);
  
  // ==========================================
  // PARTIDA HUMANO VS IA
  // ==========================================
  console.log('=' .repeat(50));
  console.log('♟️  PARTIDA: HUMANO (Blancas) vs IA (Negras)\n');
  
  // Movimiento humano: e4
  const humanMoves = game.getLegalMoves();
  const e4 = humanMoves.find(m => 
    m.from.file === 4 && m.from.rank === 1 &&
    (m.to as any).file === 4 && (m.to as any).rank === 3 &&
    !m.isQuantum
  );
  
  if (e4) {
    console.log('Humano juega: e4');
    game.makeMove(e4);
  }
  
  // Respuesta de la IA
  console.log('\nIA pensando...');
  const startTime = Date.now();
  const aiResult = ai.findBestMove();
  const thinkTime = Date.now() - startTime;
  
  if (aiResult.bestMove) {
    console.log(`\nIA juega: ${aiResult.bestMove.notation}`);
    console.log(`  Evaluación: ${formatScore(Math.round(aiResult.evaluation))}`);
    console.log(`  Profundidad: ${aiResult.depthSearched}`);
    console.log(`  Nodos evaluados: ${aiResult.nodesEvaluated.toLocaleString()}`);
    console.log(`  Tiempo: ${thinkTime}ms`);
    
    game.makeMove(aiResult.bestMove);
  }
  
  console.log('\n' + game.printBoard());
  
  // Continuar unos movimientos más
  console.log('\n' + '=' .repeat(50));
  console.log('🔄 CONTINUANDO LA PARTIDA...\n');
  
  // Nf3
  const nf3 = game.getLegalMoves().find(m => 
    m.from.file === 6 && m.from.rank === 0 &&
    (m.to as any).file === 5 && (m.to as any).rank === 2 &&
    !m.isQuantum
  );
  
  if (nf3) {
    console.log('Humano juega: Nf3');
    game.makeMove(nf3);
    
    // Respuesta IA
    console.log('IA pensando...');
    const aiMove2 = ai.findBestMove();
    if (aiMove2.bestMove) {
      console.log(`IA juega: ${aiMove2.bestMove.notation} (eval: ${formatScore(Math.round(aiMove2.evaluation))})`);
      game.makeMove(aiMove2.bestMove);
    }
  }
  
  // Bc4
  const bc4 = game.getLegalMoves().find(m => 
    m.from.file === 5 && m.from.rank === 0 &&
    (m.to as any).file === 2 && (m.to as any).rank === 3 &&
    !m.isQuantum
  );
  
  if (bc4) {
    console.log('Humano juega: Bc4');
    game.makeMove(bc4);
    
    // Respuesta IA
    console.log('IA pensando...');
    const aiMove3 = ai.findBestMove();
    if (aiMove3.bestMove) {
      console.log(`IA juega: ${aiMove3.bestMove.notation} (eval: ${formatScore(Math.round(aiMove3.evaluation))})`);
      game.makeMove(aiMove3.bestMove);
    }
  }
  
  console.log('\n' + game.printBoard());
  
  // ==========================================
  // DEMO DE DIFERENTES PROFUNDIDADES
  // ==========================================
  console.log('\n' + '=' .repeat(50));
  console.log('📈 COMPARACIÓN DE PROFUNDIDADES\n');
  
  const testGame = createGame();
  // e4
  const testMove = testGame.getLegalMoves().find(m => 
    m.from.file === 4 && m.from.rank === 1 &&
    (m.to as any).file === 4 && (m.to as any).rank === 3 &&
    !m.isQuantum
  );
  if (testMove) testGame.makeMove(testMove);
  
  console.log('Posición: 1.e4 (turno de negras)\n');
  console.log('Profundidad | Mejor Mov | Evaluación |  Nodos   | Tiempo');
  console.log('-'.repeat(60));
  
  for (let depth = 1; depth <= 4; depth++) {
    const testAI = createAI(testGame, depth);
    const start = Date.now();
    const result = testAI.findBestMove();
    const time = Date.now() - start;
    
    if (result.bestMove) {
      console.log(
        `     ${depth}      |   ${result.bestMove.notation.padEnd(6)}  |` +
        `   ${formatScore(Math.round(result.evaluation)).padStart(6)}   |` +
        ` ${result.nodesEvaluated.toString().padStart(7)} |` +
        ` ${time}ms`
      );
    }
  }
  
  // ==========================================
  // USAR DIFICULTADES PREDEFINIDAS
  // ==========================================
  console.log('\n' + '=' .repeat(50));
  console.log('🎮 CREAR IA CON DIFICULTAD PREDEFINIDA\n');
  
  const easyGame = createGame();
  const easyAI = createAIWithDifficulty(easyGame, AIDifficulty.EASY);
  console.log('✓ IA Fácil creada (profundidad 2)');
  
  const mediumGame = createGame();
  const mediumAI = createAIWithDifficulty(mediumGame, AIDifficulty.MEDIUM);
  console.log('✓ IA Media creada (profundidad 4)');
  
  const hardGame = createGame();
  const hardAI = createAIWithDifficulty(hardGame, AIDifficulty.HARD);
  console.log('✓ IA Difícil creada (profundidad 6)');
  
  const expertGame = createGame();
  const expertAI = createAIWithDifficulty(expertGame, AIDifficulty.EXPERT);
  console.log('✓ IA Experta creada (profundidad 8)');
  
  // ==========================================
  // RESUMEN DE LA IA
  // ==========================================
  console.log('\n' + '=' .repeat(50));
  console.log('📋 FUNCIONES DE LA IA\n');
  
  console.log('✅ createAI(game, depth)         - Crear IA con profundidad 1-10');
  console.log('✅ createAIWithDifficulty(game)  - IA con dificultad predefinida');
  console.log('✅ getDifficultyInfo()           - Info sobre dificultades');
  console.log('✅ ai.findBestMove()             - Buscar mejor movimiento');
  console.log('✅ ai.setDepth(n)                - Cambiar profundidad');
  console.log('✅ ai.setDifficulty(level)       - Cambiar dificultad');
  console.log('✅ ai.evaluatePosition()         - Evaluar posición actual');
  console.log('✅ ai.playBestMove()             - Jugar mejor movimiento');
  
  console.log('\n🎛️  DIFICULTADES DISPONIBLES:');
  console.log('  • BEGINNER  (profundidad 1)');
  console.log('  • EASY      (profundidad 2)');
  console.log('  • MEDIUM    (profundidad 4)');
  console.log('  • HARD      (profundidad 6)');
  console.log('  • EXPERT    (profundidad 8)');
  console.log('  • MASTER    (profundidad 10)');
  
  console.log('\n✨ Motor de IA implementado exitosamente ✨');
}

async function demoReloj() {
  console.log('\n' + '=' .repeat(50));
  console.log('⏱️  DEMO: RELOJ DE AJEDREZ\n');
  
  // ==========================================
  // CONFIGURACIONES PREDEFINIDAS
  // ==========================================
  console.log('📊 CONFIGURACIONES DE TIEMPO DISPONIBLES:\n');
  
  const presets = getPresetConfigs();
  for (const [name, config] of Object.entries(presets)) {
    const category = ChessClock.getCategory(config);
    const desc = ChessClock.getDescription(config);
    console.log(`  ${name.padEnd(18)} | ${desc.padEnd(20)} | ${category}`);
  }
  
  // ==========================================
  // CREAR RELOJ BÁSICO
  // ==========================================
  console.log('\n' + '=' .repeat(50));
  console.log('🕐 CREAR RELOJ BLITZ 5+3\n');
  
  const clock = createClock(BLITZ_5_3);
  
  console.log(`Configuración: ${ChessClock.getDescription(BLITZ_5_3)}`);
  console.log(`Categoría: ${clock.getTimeCategory()}`);
  console.log(`Tiempo blancas: ${clock.getFormattedTime(Color.WHITE)}`);
  console.log(`Tiempo negras: ${clock.getFormattedTime(Color.BLACK)}`);
  
  // ==========================================
  // CREAR DESDE STRING
  // ==========================================
  console.log('\n' + '=' .repeat(50));
  console.log('📝 CREAR RELOJ DESDE STRING\n');
  
  const examples = ['3+2', '10:00', '5m', '15+10', 'bullet', 'rapid'];
  
  for (const str of examples) {
    const c = createClockFromString(str);
    const config = c.getConfig();
    console.log(`  "${str}" => ${ChessClock.getDescription(config)} (${c.getTimeCategory()})`);
  }
  
  // ==========================================
  // SIMULAR PARTIDA CON RELOJ
  // ==========================================
  console.log('\n' + '=' .repeat(50));
  console.log('♟️  SIMULACIÓN DE PARTIDA CON RELOJ\n');
  
  const gameClock = createClock(BULLET_2_1);
  console.log(`Reloj: ${ChessClock.getDescription(gameClock.getConfig())}`);
  console.log(`Categoría: ${gameClock.getTimeCategory()}\n`);
  
  // Registrar eventos
  gameClock.on((event) => {
    if (event.type === 'low_time') {
      const color = event.color === Color.WHITE ? 'Blancas' : 'Negras';
      console.log(`⚠️  ${color}: ¡Tiempo bajo! (${ChessClock.formatTime(event.timeRemaining)})`);
    }
    if (event.type === 'critical_time') {
      const color = event.color === Color.WHITE ? 'Blancas' : 'Negras';
      console.log(`🚨 ${color}: ¡Tiempo crítico! (${ChessClock.formatTime(event.timeRemaining)})`);
    }
  });
  
  // Simular algunos movimientos
  console.log('Simulando movimientos...\n');
  
  gameClock.start(Color.WHITE);
  
  // Simular movimiento 1 (blancas piensan 500ms)
  await sleep(500);
  console.log(`1. Blancas mueven - Tiempo usado: 500ms`);
  console.log(`   Tiempo restante: ${gameClock.getFormattedTime(Color.WHITE, true)}`);
  gameClock.switchTurn();
  
  // Simular movimiento 1 (negras piensan 300ms)
  await sleep(300);
  console.log(`1... Negras mueven - Tiempo usado: 300ms`);
  console.log(`   Tiempo restante: ${gameClock.getFormattedTime(Color.BLACK, true)}`);
  gameClock.switchTurn();
  
  // Simular movimiento 2 (blancas piensan 800ms)
  await sleep(800);
  console.log(`2. Blancas mueven - Tiempo usado: 800ms`);
  console.log(`   Tiempo restante: ${gameClock.getFormattedTime(Color.WHITE, true)}`);
  gameClock.switchTurn();
  
  // Simular movimiento 2 (negras piensan 600ms)
  await sleep(600);
  console.log(`2... Negras mueven - Tiempo usado: 600ms`);
  console.log(`   Tiempo restante: ${gameClock.getFormattedTime(Color.BLACK, true)}`);
  gameClock.switchTurn();
  
  gameClock.stop();
  
  // Mostrar estadísticas
  console.log('\n📈 Estadísticas de tiempo:');
  
  const whiteStats = gameClock.getTimeStats(Color.WHITE);
  const blackStats = gameClock.getTimeStats(Color.BLACK);
  
  console.log('\nBlancas:');
  console.log(`  Movimientos: ${whiteStats.totalMoves}`);
  console.log(`  Tiempo promedio: ${Math.round(whiteStats.averageMoveTime)}ms`);
  console.log(`  Más rápido: ${whiteStats.fastestMove}ms`);
  console.log(`  Más lento: ${whiteStats.slowestMove}ms`);
  
  console.log('\nNegras:');
  console.log(`  Movimientos: ${blackStats.totalMoves}`);
  console.log(`  Tiempo promedio: ${Math.round(blackStats.averageMoveTime)}ms`);
  console.log(`  Más rápido: ${blackStats.fastestMove}ms`);
  console.log(`  Más lento: ${blackStats.slowestMove}ms`);
  
  // ==========================================
  // PAUSAR Y RESUMIR
  // ==========================================
  console.log('\n' + '=' .repeat(50));
  console.log('⏸️  PAUSAR Y RESUMIR\n');
  
  const pauseClock = createClock(RAPID_15_10);
  pauseClock.start(Color.WHITE);
  
  console.log(`Tiempo inicial: ${pauseClock.getFormattedTime(Color.WHITE)}`);
  
  await sleep(500);
  console.log(`Después de 500ms: ${pauseClock.getFormattedTime(Color.WHITE)}`);
  
  pauseClock.pause();
  console.log('⏸️  Reloj pausado');
  
  await sleep(1000); // Este tiempo no cuenta
  console.log(`Después de 1s pausado: ${pauseClock.getFormattedTime(Color.WHITE)}`);
  
  pauseClock.resume();
  console.log('▶️  Reloj resumido');
  
  await sleep(500);
  console.log(`Después de 500ms más: ${pauseClock.getFormattedTime(Color.WHITE)}`);
  
  pauseClock.stop();
  
  // ==========================================
  // FORMATOS DE TIEMPO
  // ==========================================
  console.log('\n' + '=' .repeat(50));
  console.log('🕐 FORMATEO DE TIEMPO\n');
  
  const times = [
    5 * 60 * 1000,      // 5:00
    2 * 60 * 1000 + 30 * 1000, // 2:30
    59 * 1000,          // 0:59
    15 * 1000 + 500,    // 0:15.5
    5 * 1000 + 300,     // 0:05.3
    1000                // 0:01
  ];
  
  for (const ms of times) {
    console.log(`  ${ms}ms => ${ChessClock.formatTime(ms)} | con décimas: ${ChessClock.formatTime(ms, true)}`);
  }
  
  // ==========================================
  // CREAR CONFIGURACIÓN PERSONALIZADA
  // ==========================================
  console.log('\n' + '=' .repeat(50));
  console.log('⚙️  CONFIGURACIÓN PERSONALIZADA\n');
  
  const custom1 = ChessClock.createConfig(7, 5); // 7+5
  console.log(`7+5: ${ChessClock.getDescription(custom1)} (${ChessClock.getCategory(custom1)})`);
  
  const custom2 = ChessClock.createConfig(25, 0); // 25+0
  console.log(`25+0: ${ChessClock.getDescription(custom2)} (${ChessClock.getCategory(custom2)})`);
  
  const custom3 = ChessClock.createConfig(1.5, 1); // 1.5+1 (90 segundos + 1s)
  console.log(`1.5+1: ${ChessClock.getDescription(custom3)} (${ChessClock.getCategory(custom3)})`);
  
  // ==========================================
  // RESUMEN
  // ==========================================
  console.log('\n' + '=' .repeat(50));
  console.log('📋 FUNCIONES DEL RELOJ\n');
  
  console.log('✅ createClock(config)           - Crear reloj con configuración');
  console.log('✅ createClockFromString("5+3")  - Crear desde string');
  console.log('✅ clock.start(color)            - Iniciar reloj');
  console.log('✅ clock.stop()                  - Detener reloj');
  console.log('✅ clock.pause() / resume()      - Pausar/resumir');
  console.log('✅ clock.switchTurn()            - Cambiar turno');
  console.log('✅ clock.getTimeRemaining(color) - Tiempo restante (ms)');
  console.log('✅ clock.getFormattedTime(color) - Tiempo formateado');
  console.log('✅ clock.getTimeStats(color)     - Estadísticas');
  console.log('✅ clock.on(handler)             - Escuchar eventos');
  console.log('✅ ChessClock.formatTime(ms)     - Formatear tiempo');
  console.log('✅ ChessClock.parseTime(str)     - Parsear string');
  
  console.log('\n🏷️  CATEGORÍAS DE TIEMPO:');
  console.log('  • BULLET    (< 3 min)');
  console.log('  • BLITZ     (3-10 min)');
  console.log('  • RAPID     (10-30 min)');
  console.log('  • CLASSICAL (> 30 min)');
  console.log('  • UNLIMITED (sin límite)');
  
  console.log('\n⏰ EVENTOS DISPONIBLES:');
  console.log('  • tick          - Cada segundo');
  console.log('  • low_time      - Menos de 30s');
  console.log('  • critical_time - Menos de 10s');
  console.log('  • flag_fallen   - Tiempo agotado');
  console.log('  • move_made     - Movimiento realizado');
  console.log('  • paused/resumed');
  
  console.log('\n✨ Reloj de ajedrez implementado exitosamente ✨');
}

function demoModos() {
  console.log('\n' + '=' .repeat(50));
  console.log('🎮 DEMO: MODOS DE JUEGO PRECONFIGURADOS\n');
  
  // ==========================================
  // TODOS LOS MODOS DISPONIBLES
  // ==========================================
  console.log('📋 MODOS DE JUEGO DISPONIBLES:\n');
  console.log(`Total: ${ALL_GAME_MODES.length} modos\n`);
  
  // Agrupar por categoría
  const categories = [
    { cat: GameModeCategory.CLASSICAL, name: '♟️ CLÁSICOS', desc: 'Ajedrez tradicional' },
    { cat: GameModeCategory.QUANTUM, name: '⚛️ CUÁNTICOS', desc: 'Con mecánica cuántica' },
    { cat: GameModeCategory.SPEED, name: '⚡ RÁPIDOS', desc: 'Con control de tiempo' },
    { cat: GameModeCategory.TRAINING, name: '📚 ENTRENAMIENTO', desc: 'Práctica y análisis' },
    { cat: GameModeCategory.FUN, name: '🎉 DIVERTIDOS', desc: 'Modos especiales' }
  ];
  
  for (const { cat, name, desc } of categories) {
    const modes = getModesByCategory(cat);
    console.log(`${name} (${desc})`);
    for (const mode of modes) {
      const info = getGameModeInfo(mode);
      console.log(`  ${mode.icon} ${mode.name.padEnd(25)} | ${info.timeDescription.padEnd(10)} | ${info.opponentDescription}`);
    }
    console.log('');
  }
  
  // ==========================================
  // INFORMACIÓN DETALLADA DE UN MODO
  // ==========================================
  console.log('=' .repeat(50));
  console.log('📊 DETALLE DE MODO: Blitz 5+3\n');
  
  const blitzMode = BLITZ_5_3_CLASSICAL;
  const blitzInfo = getGameModeInfo(blitzMode);
  
  console.log(`ID: ${blitzMode.id}`);
  console.log(`Nombre: ${blitzMode.icon} ${blitzMode.name}`);
  console.log(`Descripción: ${blitzMode.description}`);
  console.log(`Categoría: ${blitzMode.category}`);
  console.log(`Tiempo: ${blitzInfo.timeDescription}`);
  console.log(`Nivel cuántico: ${blitzInfo.quantumLevel}`);
  console.log(`Oponente: ${blitzInfo.opponentDescription}`);
  
  if (blitzMode.options) {
    console.log('\nOpciones:');
    console.log(`  Deshacer: ${blitzMode.options.allowUndo ?? 'No especificado'}`);
    console.log(`  Sugerencias: ${blitzMode.options.showHints ?? 'No especificado'}`);
  }
  
  // ==========================================
  // MODO CUÁNTICO
  // ==========================================
  console.log('\n' + '=' .repeat(50));
  console.log('⚛️ DETALLE DE MODO: Cuántico vs Humano\n');
  
  const quantumMode = QUANTUM_VS_HUMAN;
  const quantumInfo = getGameModeInfo(quantumMode);
  
  console.log(`Nombre: ${quantumMode.icon} ${quantumMode.name}`);
  console.log(`Descripción: ${quantumMode.description}`);
  console.log(`Nivel cuántico: ${quantumInfo.quantumLevel}`);
  console.log('\nConfiguración cuántica:');
  console.log(`  Dificultad: ${quantumMode.gameConfig.quantumDifficulty}`);
  console.log(`  Max superposiciones: ${quantumMode.gameConfig.maxSuperpositions}`);
  console.log(`  Entrelazamiento: ${quantumMode.gameConfig.allowEntangle ? 'Sí' : 'No'}`);
  console.log(`  Colapso en captura: ${quantumMode.gameConfig.collapseOnCapture ? 'Sí' : 'No'}`);
  
  // ==========================================
  // MODO CAOS CUÁNTICO
  // ==========================================
  console.log('\n' + '=' .repeat(50));
  console.log('🌀 MODO ESPECIAL: ¡Caos Cuántico!\n');
  
  const chaosMode = QUANTUM_CHAOS;
  console.log(`Nombre: ${chaosMode.icon} ${chaosMode.name}`);
  console.log(`Descripción: ${chaosMode.description}`);
  console.log('\nConfiguración especial:');
  console.log(`  Max superposiciones: ${chaosMode.gameConfig.maxSuperpositions}`);
  console.log(`  Max entrelazamientos: ${chaosMode.gameConfig.maxEntanglements}`);
  console.log(`  Colapso en captura: ${chaosMode.gameConfig.collapseOnCapture ? 'Sí' : '¡NO!'}`);
  console.log(`  Colapso en jaque: ${chaosMode.gameConfig.collapseOnCheck ? 'Sí' : '¡NO!'}`);
  console.log(`  Umbral mínimo: ${chaosMode.gameConfig.minProbabilityThreshold * 100}%`);
  
  // ==========================================
  // FILTRAR MODOS
  // ==========================================
  console.log('\n' + '=' .repeat(50));
  console.log('🔍 FILTRAR MODOS\n');
  
  // Modos cuánticos vs IA
  const quantumVsAI = filterGameModes({ isQuantum: true, vsAI: true });
  console.log(`Modos cuánticos vs IA (${quantumVsAI.length}):`);
  for (const mode of quantumVsAI) {
    console.log(`  ${mode.icon} ${mode.name}`);
  }
  
  // Modos con tiempo vs humano
  console.log('');
  const timedVsHuman = filterGameModes({ hasTimeControl: true, vsHuman: true });
  console.log(`Modos con tiempo vs humano (${timedVsHuman.length}):`);
  for (const mode of timedVsHuman.slice(0, 5)) {
    const info = getGameModeInfo(mode);
    console.log(`  ${mode.icon} ${mode.name} (${info.timeDescription})`);
  }
  if (timedVsHuman.length > 5) {
    console.log(`  ... y ${timedVsHuman.length - 5} más`);
  }
  
  // ==========================================
  // MODOS RECOMENDADOS
  // ==========================================
  console.log('\n' + '=' .repeat(50));
  console.log('⭐ MODOS RECOMENDADOS POR NIVEL\n');
  
  const levels = ['beginner', 'intermediate', 'advanced'] as const;
  for (const level of levels) {
    const recommended = getRecommendedModes(level);
    console.log(`${level.toUpperCase()}:`);
    for (const mode of recommended) {
      console.log(`  ${mode.icon} ${mode.name}`);
    }
    console.log('');
  }
  
  // ==========================================
  // PARTIDA RÁPIDA
  // ==========================================
  console.log('=' .repeat(50));
  console.log('🚀 MODOS PARA PARTIDA RÁPIDA\n');
  
  const quickModes = getQuickPlayModes();
  for (const mode of quickModes) {
    const info = getGameModeInfo(mode);
    console.log(`${mode.icon} ${mode.name.padEnd(20)} - ${info.timeDescription.padEnd(10)} ${info.opponentDescription}`);
  }
  
  // ==========================================
  // RESUMEN
  // ==========================================
  console.log('\n' + '=' .repeat(50));
  console.log('📋 FUNCIONES DE MODOS DE JUEGO\n');
  
  console.log('✅ getGameMode(id)             - Obtener modo por ID');
  console.log('✅ getModesByCategory(cat)     - Modos por categoría');
  console.log('✅ getGameModeInfo(mode)       - Info resumida');
  console.log('✅ getAllGameModesInfo()       - Info de todos');
  console.log('✅ filterGameModes(criteria)   - Filtrar modos');
  console.log('✅ createCustomMode(config)    - Crear modo personalizado');
  console.log('✅ getRecommendedModes(skill)  - Modos recomendados');
  console.log('✅ getQuickPlayModes()         - Partida rápida');
  
  console.log('\n🏷️  CATEGORÍAS:');
  console.log('  • CLASSICAL   - Ajedrez tradicional');
  console.log('  • QUANTUM     - Con mecánica cuántica');
  console.log('  • SPEED       - Con control de tiempo');
  console.log('  • TRAINING    - Práctica y análisis');
  console.log('  • FUN         - Modos especiales');
  console.log('  • CUSTOM      - Personalizados');
  
  console.log('\n👤 TIPOS DE OPONENTE:');
  console.log('  • HUMAN_LOCAL  - Jugador local');
  console.log('  • HUMAN_REMOTE - Jugador online (futuro)');
  console.log('  • AI           - Inteligencia artificial');
  console.log('  • ANALYSIS     - Sin oponente');
  
  console.log('\n✨ Modos de juego implementados exitosamente ✨');
}

// Función auxiliar para simular delay
function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function demoDatabases() {
  console.log('\n' + '=' .repeat(50));
  console.log('🗄️  DEMO: BASES DE DATOS Y ANÁLISIS MEJORADO\n');

  // ==========================================
  // LICHESS API - Opening Explorer
  // ==========================================
  console.log('📖 LICHESS API - Opening Explorer\n');
  
  try {
    // Posición inicial
    const startFen = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
    console.log('Consultando apertura para posición inicial...\n');
    
    const opening = await lichess.getMasterGames(startFen, { moves: 5 });
    
    console.log('Top 5 movimientos de Masters:');
    console.log('-'.repeat(50));
    console.log('Movimiento | Blancas | Tablas | Negras | Avg ELO');
    console.log('-'.repeat(50));
    
    for (const move of opening.moves.slice(0, 5)) {
      const total = move.white + move.draws + move.black;
      const winRate = ((move.white / total) * 100).toFixed(1);
      console.log(
        `${move.san.padEnd(10)} | ${move.white.toString().padStart(7)} | ${move.draws.toString().padStart(6)} | ${move.black.toString().padStart(6)} | ${move.averageRating}`
      );
    }
    
    // Identificar apertura después de e4 e5
    console.log('\n📚 Identificar apertura:');
    const openingId = await lichess.identifyOpening(['e2e4', 'e7e5', 'g1f3', 'b8c6']);
    if (openingId) {
      console.log(`  ECO: ${openingId.eco}`);
      console.log(`  Nombre: ${openingId.name}`);
    }
    
  } catch (error) {
    console.log('⚠️  Error conectando con Lichess API (requiere conexión a internet)');
    console.log(`   ${(error as Error).message}`);
  }

  // ==========================================
  // LICHESS API - Cloud Analysis
  // ==========================================
  console.log('\n' + '=' .repeat(50));
  console.log('☁️  LICHESS API - Cloud Analysis\n');
  
  try {
    // Posición interesante (Gambito de Dama)
    const qgdFen = 'rnbqkbnr/ppp1pppp/8/3p4/2PP4/8/PP2PPPP/RNBQKBNR b KQkq c3 0 2';
    console.log('Consultando análisis de nube para Gambito de Dama...\n');
    
    const cloudAnalysis = await lichess.getCloudAnalysis(qgdFen, 3);
    
    if (cloudAnalysis) {
      console.log(`Profundidad: ${cloudAnalysis.depth}`);
      console.log(`Nodos analizados: ${cloudAnalysis.knodes}k\n`);
      
      console.log('Variantes principales:');
      for (let i = 0; i < cloudAnalysis.pvs.length; i++) {
        const pv = cloudAnalysis.pvs[i];
        const eval_ = pv.cp !== undefined 
          ? `${(pv.cp / 100).toFixed(2)}` 
          : `M${pv.mate}`;
        console.log(`  ${i + 1}. ${pv.moves.split(' ').slice(0, 5).join(' ')} (${eval_})`);
      }
    } else {
      console.log('Posición no encontrada en la nube de análisis');
    }
  } catch (error) {
    console.log('⚠️  Error consultando Cloud Analysis');
    console.log(`   ${(error as Error).message}`);
  }

  // ==========================================
  // LICHESS API - Tablebase
  // ==========================================
  console.log('\n' + '=' .repeat(50));
  console.log('📊 LICHESS API - Tablebase (Finales)\n');
  
  try {
    // Final de Rey y Torre vs Rey
    const endgameFen = '8/8/8/4k3/8/8/8/4K2R w - - 0 1';
    console.log('Consultando tablebase para KR vs K...\n');
    
    const tablebase = await lichess.getTablebase(endgameFen);
    
    if (tablebase) {
      console.log(`Categoría: ${tablebase.category}`);
      if (tablebase.dtm) console.log(`Mate en: ${tablebase.dtm} movimientos`);
      console.log(`Mejor movimiento: ${tablebase.bestmove}`);
      
      console.log('\nMovimientos disponibles:');
      for (const move of tablebase.moves.slice(0, 5)) {
        console.log(`  ${move.san}: ${move.category}${move.dtm ? ` (mate en ${move.dtm})` : ''}`);
      }
    }
  } catch (error) {
    console.log('⚠️  Error consultando Tablebase');
    console.log(`   ${(error as Error).message}`);
  }

  // ==========================================
  // OPENING BOOK - Polyglot
  // ==========================================
  console.log('\n' + '=' .repeat(50));
  console.log('📕 OPENING BOOK - Libro de Aperturas Local\n');
  
  // Crear libro básico en memoria
  const book = createBasicOpeningBook();
  const stats = book.getStats();
  
  console.log('Libro de aperturas básico cargado:');
  console.log(`  Entradas: ${stats?.totalEntries}`);
  console.log(`  Posiciones únicas: ${stats?.uniquePositions}`);
  
  // Consultar posición inicial
  const startFen = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
  const bookMoves = book.findByFen(startFen);
  
  console.log('\nMovimientos desde posición inicial:');
  for (const move of bookMoves) {
    console.log(`  ${move.move}: ${move.probability.toFixed(1)}% probabilidad`);
  }
  
  // Selección probabilística
  console.log('\nSelección de movimiento (5 muestras):');
  for (let i = 0; i < 5; i++) {
    const selected = book.selectMove(startFen, { temperature: 1.0 });
    if (selected) {
      console.log(`  Muestra ${i + 1}: ${selected.move}`);
    }
  }

  // ==========================================
  // PGN DATABASE - Base de datos de partidas
  // ==========================================
  console.log('\n' + '=' .repeat(50));
  console.log('📁 PGN DATABASE - Procesador de Partidas\n');
  
  // Crear una base de datos de ejemplo
  const db = new PGNDatabase();
  
  // Cargar PGN de ejemplo
  const samplePGN = `[Event "Example Tournament"]
[Site "Online"]
[Date "2024.01.15"]
[Round "1"]
[White "Player1"]
[Black "Player2"]
[Result "1-0"]
[WhiteElo "2100"]
[BlackElo "2050"]
[ECO "C50"]
[Opening "Italian Game"]

1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 4. O-O Nf6 5. d3 d6 6. c3 O-O 7. Re1 1-0

[Event "Example Tournament"]
[Site "Online"]
[Date "2024.01.15"]
[Round "2"]
[White "Player2"]
[Black "Player1"]
[Result "0-1"]
[WhiteElo "2050"]
[BlackElo "2100"]
[ECO "B20"]
[Opening "Sicilian Defense"]

1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 a6 0-1

[Event "Example Tournament"]
[Site "Online"]
[Date "2024.01.16"]
[Round "3"]
[White "Player3"]
[Black "Player1"]
[Result "1/2-1/2"]
[WhiteElo "2200"]
[BlackElo "2100"]
[ECO "D35"]
[Opening "Queen's Gambit Declined"]

1. d4 d5 2. c4 e6 3. Nc3 Nf6 4. cxd5 exd5 5. Bg5 Be7 1/2-1/2`;

  db.loadFromString(samplePGN);
  
  const dbStats = db.getStats();
  console.log('Base de datos cargada:');
  console.log(`  Total partidas: ${dbStats?.totalGames}`);
  console.log(`  Jugadores únicos: ${dbStats?.uniquePlayers}`);
  console.log(`  Aperturas únicas: ${dbStats?.uniqueEcos}`);
  console.log(`  Victorias blancas: ${dbStats?.resultStats.whiteWins}`);
  console.log(`  Victorias negras: ${dbStats?.resultStats.blackWins}`);
  console.log(`  Tablas: ${dbStats?.resultStats.draws}`);
  console.log(`  ELO promedio: ${dbStats?.averageElo}`);
  
  // Buscar partidas
  console.log('\n🔍 Búsqueda de partidas:');
  
  const italianGames = db.search({ eco: 'C50' });
  console.log(`  Partidas de Italiana (C50): ${italianGames.length}`);
  
  const player1Games = db.getPlayerGames('Player1');
  console.log(`  Partidas de Player1: ${player1Games.all.length}`);
  console.log(`    Como blancas: ${player1Games.asWhite.length}`);
  console.log(`    Como negras: ${player1Games.asBlack.length}`);
  
  // Estadísticas de jugador
  const playerStats = db.getPlayerStats('Player1');
  console.log(`\n📈 Estadísticas de Player1:`);
  console.log(`  Partidas: ${playerStats.totalGames}`);
  console.log(`  Win rate: ${playerStats.winRate.toFixed(1)}%`);
  console.log(`  ELO oponentes promedio: ${playerStats.averageOpponentElo}`);

  // ==========================================
  // ANALIZADOR MEJORADO
  // ==========================================
  console.log('\n' + '=' .repeat(50));
  console.log('🔬 ANALIZADOR MEJORADO CON BASES DE DATOS\n');
  
  try {
    // Crear analizador con Lichess API
    const enhancedAnalyzer = createLichessAnalyzer();
    
    // Posición inicial
    console.log('Analizando posición inicial con todas las fuentes...\n');
    
    const analysis = await enhancedAnalyzer.analyzePosition(startFen, {
      useCloud: true,
      useMastersDB: true,
      useLichessDB: true,
      useOpeningBook: true,
      useTablebase: false // No aplica para posición inicial
    });
    
    console.log(`Fuentes utilizadas: ${analysis.sources.join(', ')}`);
    console.log(`Tiempo de análisis: ${analysis.analysisTime}ms`);
    
    if (analysis.opening) {
      console.log(`Apertura: ${analysis.opening.eco} - ${analysis.opening.name}`);
    }
    
    console.log('\n🎯 Recomendaciones de movimiento:');
    for (const rec of analysis.recommendations.slice(0, 5)) {
      const sources = rec.supportingSources.join(', ');
      console.log(`  ${rec.san}: ${rec.score.toFixed(1)} pts (${rec.confidence}) - ${sources}`);
      console.log(`     ${rec.reason}`);
    }
    
    // Mejor movimiento
    const bestMove = await enhancedAnalyzer.getBestMove(startFen);
    if (bestMove) {
      console.log(`\n✅ Mejor movimiento recomendado: ${bestMove.san}`);
      console.log(`   Razón: ${bestMove.reason}`);
      console.log(`   Confianza: ${bestMove.confidence}`);
      console.log(`   Fuentes: ${bestMove.supportingSources.join(', ')}`);
    }
    
  } catch (error) {
    console.log('⚠️  Error en análisis mejorado');
    console.log(`   ${(error as Error).message}`);
  }

  // ==========================================
  // RESUMEN DE FUNCIONES
  // ==========================================
  console.log('\n' + '=' .repeat(50));
  console.log('📋 FUNCIONES DE BASES DE DATOS\n');
  
  console.log('🌐 LICHESS API:');
  console.log('  lichess.getMasterGames(fen)    - Opening Explorer Masters');
  console.log('  lichess.getLichessGames(fen)   - Opening Explorer Lichess');
  console.log('  lichess.getCloudAnalysis(fen)  - Análisis de nube Stockfish');
  console.log('  lichess.getTablebase(fen)      - Tablebase Syzygy');
  console.log('  lichess.identifyOpening(moves) - Identificar apertura');
  console.log('  lichess.getPlayerGamesList()   - Partidas de jugador');
  
  console.log('\n📕 OPENING BOOK:');
  console.log('  book.load(path)                - Cargar libro .bin');
  console.log('  book.findByFen(fen)            - Buscar movimientos');
  console.log('  book.selectMove(fen)           - Seleccionar movimiento');
  console.log('  book.hasPosition(fen)          - Verificar si existe');
  console.log('  createBasicOpeningBook()       - Libro básico en memoria');
  
  console.log('\n📁 PGN DATABASE:');
  console.log('  db.load(path)                  - Cargar archivo PGN');
  console.log('  db.loadFromString(pgn)         - Cargar desde string');
  console.log('  db.search(filters)             - Buscar partidas');
  console.log('  db.getPlayerStats(name)        - Estadísticas jugador');
  console.log('  db.getOpeningStats(eco)        - Estadísticas apertura');
  console.log('  db.toPGN()                     - Exportar a PGN');
  
  console.log('\n🔬 ANALIZADOR MEJORADO:');
  console.log('  createEnhancedAnalyzer()       - Crear analizador');
  console.log('  createLichessAnalyzer(token)   - Solo con Lichess');
  console.log('  analyzer.analyzePosition(fen)  - Análisis completo');
  console.log('  analyzer.getBestMove(fen)      - Mejor movimiento');
  console.log('  analyzer.selectBookMove(fen)   - Desde opening book');
  console.log('  analyzer.isInBook(fen)         - ¿Está en libro?');
  
  console.log('\n✨ Módulo de bases de datos implementado exitosamente ✨');
}

// Ejecutar demos
async function main() {
  demoAnalisis();
  demoIA();
  await demoReloj();
  demoModos();
  await demoDatabases();
}

main();
