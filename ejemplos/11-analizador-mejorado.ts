/**
 * ============================================
 * EJEMPLO 11: ANALIZADOR MEJORADO
 * ============================================
 * 
 * Este ejemplo muestra cómo:
 * - Usar el analizador con múltiples fuentes de datos
 * - Combinar Lichess API + Opening Books + PGN Database
 * - Obtener recomendaciones inteligentes
 * - Análisis con nivel de confianza
 * 
 * NOTA: Requiere conexión a internet para APIs externas
 * 
 * Ejecutar: npx ts-node ejemplos/11-analizador-mejorado.ts
 */

import {
  EnhancedAnalyzer,
  EnhancedAnalyzerConfig,
  ComprehensiveAnalysis,
  createEnhancedAnalyzer,
  createLichessAnalyzer,
  createClassicalGame,
  formatScore
} from '../src/index';

console.log('🔬 EJEMPLO 11: ANALIZADOR MEJORADO\n');
console.log('='.repeat(60));

// ============================================
// 1. CREAR ANALIZADOR MEJORADO
// ============================================

console.log('\n1️⃣ CREAR ANALIZADOR MEJORADO:\n');

// Configuración del analizador
const config: EnhancedAnalyzerConfig = {
  // Configuración de Lichess API (opcional: agregar token)
  lichess: {
    // token: 'lip_xxx...'  // Agregar token para más solicitudes
  },
  // Ruta a archivo de opening book (.bin) - opcional
  // openingBookPath: './books/performance.bin',
  // Rutas a archivos PGN - opcional
  // pgnDatabasePaths: ['./pgn/games.pgn'],
  // Usar cache para evitar consultas repetidas
  useCache: true,
  // Tiempo de expiración del cache (5 minutos)
  cacheExpiry: 5 * 60 * 1000
};

const analyzer = new EnhancedAnalyzer(config);

console.log('✅ Analizador mejorado creado');
console.log('   Combina múltiples fuentes de datos:');
console.log('   • Análisis local (motor interno)');
console.log('   • Lichess Opening Explorer');
console.log('   • Lichess Cloud Analysis');
console.log('   • Tablas de finales Syzygy');
console.log('   • Libros de aperturas (si configurado)');
console.log('   • Base de datos PGN (si configurado)');

// ============================================
// 2. CONECTAR CON UNA PARTIDA
// ============================================

console.log('\n' + '='.repeat(60));
console.log('\n2️⃣ CONECTAR CON PARTIDA:\n');

const game = createClassicalGame();
analyzer.connectEngine(game);

console.log('✅ Motor conectado al analizador');
console.log('   El analizador ahora puede evaluar el estado actual');

// ============================================
// 3. ANÁLISIS COMPLETO DE POSICIÓN
// ============================================

console.log('\n' + '='.repeat(60));
console.log('\n3️⃣ ANÁLISIS COMPLETO DE POSICIÓN:\n');

// FEN de posición inicial
const fen = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

console.log('Analizando posición inicial...');
console.log('(Esto puede tomar unos segundos por las consultas a Lichess)\n');

async function analizarPosicion() {
  try {
    const analisis: ComprehensiveAnalysis = await analyzer.analyzePosition(fen, {
      useCloud: true,           // Usar análisis en la nube de Lichess
      useTablebase: false,      // No hay tablebase para posición inicial
      useOpeningBook: true,     // Usar libro de aperturas interno
      useMastersDB: true,       // Usar base de datos de maestros
      useLichessDB: true,       // Usar base de datos de Lichess
      usePGNDatabase: false,    // No tenemos PGN cargado
      useLocalEngine: true      // Usar motor de análisis local
    });

    console.log('📊 RESULTADO DEL ANÁLISIS:');
    console.log('');
    
    // Evaluación local
    console.log('🔹 Evaluación local:');
    console.log(`   Score: ${formatScore(analisis.localEvaluation.score)}`);
    console.log(`   Evaluación: ${analisis.localEvaluation.evaluation}`);
    console.log(`   Lado favorecido: ${analisis.localEvaluation.favoredSide}`);
    console.log('');
    
    // Desglose
    console.log('🔹 Desglose:');
    const b = analisis.localEvaluation.breakdown;
    console.log(`   Material: ${b.material}`);
    console.log(`   Posición: ${b.position}`);
    console.log(`   Movilidad: ${b.mobility}`);
    console.log(`   Seguridad del rey: ${b.kingSafety}`);
    console.log(`   Estructura de peones: ${b.pawnStructure}`);
    console.log(`   Ventaja cuántica: ${b.quantumAdvantage}`);
    console.log('');
    
    // Fuentes utilizadas
    console.log('🔹 Fuentes utilizadas:');
    analisis.sources.forEach(source => {
      console.log(`   • ${source}`);
    });
    console.log('');
    
    // Apertura identificada
    if (analisis.opening) {
      console.log('🔹 Apertura identificada:');
      console.log(`   ${analisis.opening.eco}: ${analisis.opening.name}`);
      console.log('');
    }
    
    // Recomendaciones de movimiento
    if (analisis.recommendations.length > 0) {
      console.log('🔹 Mejores movimientos recomendados:');
      analisis.recommendations.slice(0, 5).forEach((rec, i) => {
        console.log(`   ${i + 1}. ${rec.san} - ${rec.reason}`);
        console.log(`      Confianza: ${rec.confidence}, Fuentes: ${rec.supportingSources.join(', ')}`);
      });
      console.log('');
    }
    
    // Opening Explorer (Maestros)
    if (analisis.openingExplorer?.masters) {
      console.log('🔹 Opening Explorer (Maestros):');
      const masters = analisis.openingExplorer.masters;
      masters.moves.slice(0, 3).forEach(m => {
        const total = m.white + m.draws + m.black;
        const winRate = total > 0 ? ((m.white + m.draws * 0.5) / total * 100).toFixed(1) : '0';
        console.log(`   ${m.san}: ${total} partidas, ${winRate}% score`);
      });
      console.log('');
    }
    
    // Cloud Analysis
    if (analisis.cloudAnalysis) {
      console.log('🔹 Análisis en la nube (Lichess):');
      console.log(`   Profundidad: ${analisis.cloudAnalysis.depth}`);
      analisis.cloudAnalysis.pvs.slice(0, 2).forEach((pv, i) => {
        const evalStr = pv.mate !== undefined 
          ? `M${pv.mate}`
          : `${((pv.cp ?? 0) / 100).toFixed(2)}`;
        console.log(`   PV${i + 1}: ${pv.moves.split(' ').slice(0, 5).join(' ')} (${evalStr})`);
      });
      console.log('');
    }
    
    // Tiempo de análisis
    console.log(`⏱️  Tiempo de análisis: ${analisis.analysisTime}ms`);
    
  } catch (error) {
    console.log('⚠️  Error durante el análisis (posiblemente sin conexión a internet)');
    console.log(`   ${error instanceof Error ? error.message : error}`);
  }
}

// ============================================
// 4. FACTORIES DISPONIBLES
// ============================================

console.log('\n' + '='.repeat(60));
console.log('\n4️⃣ FACTORIES DISPONIBLES:\n');

console.log('```typescript');
console.log(`// Analizador con configuración por defecto
const analyzer1 = createEnhancedAnalyzer();

// Analizador solo con Lichess API
const analyzer2 = createLichessAnalyzer();

// Con token para más solicitudes
const analyzer3 = createLichessAnalyzer('lip_xxx...');

// Analizador offline con bases de datos locales
const analyzer4 = await createOfflineAnalyzer(
  './books/opening.bin',   // Opening book
  ['./pgn/games.pgn']      // Base de datos PGN
);`);
console.log('```');

// ============================================
// 5. MÉTODOS ADICIONALES
// ============================================

console.log('\n' + '='.repeat(60));
console.log('\n5️⃣ MÉTODOS ADICIONALES:\n');

console.log('📚 Opening Book:');
console.log('   • analyzer.selectBookMove(fen) - Seleccionar movimiento del libro');
console.log('   • analyzer.isInBook(fen) - Verificar si posición está en libro');
console.log('');

console.log('📊 Propiedades:');
console.log('   • analyzer.lichessAPI - Acceso a API de Lichess');
console.log('   • analyzer.book - Acceso al libro de aperturas');
console.log('   • analyzer.databases - Acceso a bases de datos PGN');
console.log('');

console.log('🔧 Inicialización:');
console.log('   • await analyzer.initialize() - Cargar libros y bases de datos');
console.log('   • analyzer.connectEngine(engine) - Conectar motor de juego');

// ============================================
// 6. ESTRUCTURA ComprehensiveAnalysis
// ============================================

console.log('\n' + '='.repeat(60));
console.log('\n6️⃣ ESTRUCTURA DE ANÁLISIS COMPLETO:\n');

console.log('ComprehensiveAnalysis incluye:');
console.log('   • fen - Posición FEN analizada');
console.log('   • turn - Turno (Color.WHITE o Color.BLACK)');
console.log('   • localEvaluation - Evaluación del motor local');
console.log('   • cloudAnalysis - Análisis de Lichess cloud');
console.log('   • tablebase - Resultado de tablebase (si aplica)');
console.log('   • bookMoves - Movimientos del opening book');
console.log('   • openingExplorer - Datos de masters y lichess DB');
console.log('   • similarGames - Partidas similares de PGN');
console.log('   • opening - Apertura identificada (eco, name)');
console.log('   • recommendations - Movimientos recomendados ordenados');
console.log('   • sources - Fuentes de datos utilizadas');
console.log('   • analysisTime - Tiempo de análisis en ms');

// ============================================
// EJECUTAR ANÁLISIS ASYNC
// ============================================

console.log('\n' + '='.repeat(60));
console.log('\n⏳ EJECUTANDO ANÁLISIS...\n');

analizarPosicion().then(() => {
  console.log('\n' + '='.repeat(60));
  console.log('\n🏁 Ejemplo completado!\n');
}).catch(err => {
  console.error('Error:', err);
});
