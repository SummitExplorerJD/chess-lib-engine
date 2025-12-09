/**
 * ============================================
 * EJEMPLO 9: LIBROS DE APERTURAS
 * ============================================
 * 
 * Este ejemplo muestra cómo:
 * - Cargar libros de aperturas en formato Polyglot
 * - Crear libros con OpeningBookBuilder
 * - Buscar movimientos de apertura
 * - Selección probabilística de movimientos
 * - Integrar libros con partidas
 * 
 * Ejecutar: npx ts-node ejemplos/09-opening-books.ts
 */

import {
  OpeningBook,
  OpeningBookBuilder,
  createClassicalGame,
  createBasicOpeningBook,
  COMMON_OPENINGS,
  BookMove
} from '../src/index';

console.log('📖 EJEMPLO 9: LIBROS DE APERTURAS\n');
console.log('='.repeat(60));

// ============================================
// 1. CREAR LIBRO CON BUILDER
// ============================================

console.log('\n1️⃣ CREAR LIBRO CON OpeningBookBuilder:\n');

const builder = new OpeningBookBuilder();

console.log('✅ OpeningBookBuilder creado');
console.log('   Permite crear libros de apertura personalizados');

// Añadir aperturas comunes
console.log('\n📚 Aperturas comunes disponibles:');
Object.keys(COMMON_OPENINGS).forEach(name => {
  console.log(`   - ${name}`);
});

// ============================================
// 2. CREAR LIBRO BÁSICO
// ============================================

console.log('\n' + '='.repeat(60));
console.log('\n2️⃣ CREAR LIBRO BÁSICO:\n');

// createBasicOpeningBook crea un libro con aperturas comunes
const basicBook = createBasicOpeningBook();
console.log('✅ Libro básico creado con createBasicOpeningBook()');

// ============================================
// 3. BUSCAR MOVIMIENTOS
// ============================================

console.log('\n' + '='.repeat(60));
console.log('\n3️⃣ BUSCAR MOVIMIENTOS EN EL LIBRO:\n');

const fenInicial = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

const movimientos = basicBook.findByFen(fenInicial);

console.log('Movimientos encontrados para posición inicial:');
if (movimientos.length > 0) {
  movimientos.forEach((mov: BookMove, i: number) => {
    console.log(`   ${i + 1}. ${mov.move} - peso: ${mov.weight} (${mov.probability.toFixed(1)}%)`);
  });
} else {
  console.log('   No hay movimientos en el libro para esta posición');
}

// ============================================
// 4. SELECCIÓN PROBABILÍSTICA
// ============================================

console.log('\n' + '='.repeat(60));
console.log('\n4️⃣ SELECCIÓN PROBABILÍSTICA:\n');

console.log('Seleccionando movimiento aleatorio basado en pesos:\n');

// Seleccionar movimiento usando el libro
const selectedMove = basicBook.selectMove(fenInicial, {
  useWeights: true,
  temperature: 1.0
});

if (selectedMove) {
  console.log(`✅ Movimiento seleccionado: ${selectedMove.move}`);
  console.log(`   Peso: ${selectedMove.weight}`);
  console.log(`   Probabilidad: ${selectedMove.probability.toFixed(1)}%`);
} else {
  console.log('   No se pudo seleccionar movimiento');
}

// ============================================
// 5. LIBRO POLYGLOT (FORMATO ESTÁNDAR)
// ============================================

console.log('\n' + '='.repeat(60));
console.log('\n5️⃣ LIBRO POLYGLOT (FORMATO .BIN):\n');

console.log('El formato Polyglot es el estándar de la industria:\n');

console.log(`
// Cargar libro Polyglot desde archivo:
const book = new OpeningBook();
await book.load('./aperturas/gm_openings.bin');

// Buscar movimientos por FEN
const moves = book.findByFen(fen);

// Seleccionar movimiento
const selectedMove = book.selectMove(fen, {
  useWeights: true,
  temperature: 1.0
});

// Estadísticas
const stats = book.getStats();
`);

console.log('📋 Archivos Polyglot populares:');
console.log('   • gm2600.bin - Partidas de GMs +2600');
console.log('   • performance.bin - Líneas de alto rendimiento');
console.log('   • komodo.bin - Libro del engine Komodo');

// ============================================
// 6. INTEGRACIÓN CON PARTIDA
// ============================================

console.log('\n' + '='.repeat(60));
console.log('\n6️⃣ INTEGRACIÓN CON PARTIDA:\n');

const game = createClassicalGame();

console.log('Jugando apertura desde el libro:\n');

// Usar libro básico para jugar apertura
let turno = 1;

for (let i = 0; i < 4; i++) {
  const fen = game.exportToFEN();
  const movLibro = basicBook.selectMove(fen);
  
  if (movLibro) {
    // Buscar el movimiento legal que coincida
    const legalMoves = game.getLegalMoves();
    const movLegal = legalMoves.find(m => m.notation.includes(movLibro.move));
    
    if (movLegal) {
      game.makeMove(movLegal);
      console.log(`${Math.ceil(turno/2)}${turno % 2 === 1 ? '.' : '...'} ${movLegal.notation} (desde libro)`);
      turno++;
    } else {
      console.log('   Fin del libro - movimiento no encontrado');
      break;
    }
  } else {
    console.log(`\n📖 Fin del libro después de ${turno - 1} medios-movimientos`);
    break;
  }
}

console.log('\nPosición final:');
console.log(game.printBoard());

// ============================================
// 7. ESTADÍSTICAS DEL LIBRO
// ============================================

console.log('='.repeat(60));
console.log('\n7️⃣ ESTADÍSTICAS DEL LIBRO:\n');

const stats = basicBook.getStats();

if (stats) {
  console.log('Estadísticas del libro:');
  console.log(`   Total de entradas: ${stats.totalEntries}`);
  console.log(`   Posiciones únicas: ${stats.uniquePositions}`);
  console.log(`   Peso promedio: ${stats.averageWeight.toFixed(2)}`);
  console.log(`   Peso máximo: ${stats.maxWeight}`);
} else {
  console.log('   No hay estadísticas disponibles');
}

// ============================================
// 8. APERTURAS COMUNES
// ============================================

console.log('\n' + '='.repeat(60));
console.log('\n8️⃣ APERTURAS COMUNES PREDEFINIDAS:\n');

console.log('Aperturas disponibles en COMMON_OPENINGS:\n');

Object.entries(COMMON_OPENINGS).forEach(([name, movesStr]) => {
  console.log(`📖 ${name}:`);
  const moves = typeof movesStr === 'string' ? movesStr.split(' ') : movesStr;
  console.log(`   Movimientos: ${moves.slice(0, 4).join(' ')}...`);
});

// ============================================
// RESUMEN
// ============================================

console.log('\n' + '='.repeat(60));
console.log('\n✅ CLASES Y MÉTODOS DEMOSTRADOS:\n');
console.log('  • new OpeningBook()');
console.log('  • book.load(path)');
console.log('  • book.findByFen(fen)');
console.log('  • book.selectMove(fen, options)');
console.log('  • book.getStats()');
console.log('  • createBasicOpeningBook()');
console.log('  • new OpeningBookBuilder()');
console.log('  • COMMON_OPENINGS');

console.log('\n📖 INTERFACES DISPONIBLES:');
console.log('  • BookMove');
console.log('  • BookEntry');
console.log('  • BookStats');
console.log('  • BookSelectionOptions');

console.log('\n🎯 CASOS DE USO:');
console.log('  • Jugar aperturas conocidas');
console.log('  • Variar el repertorio');
console.log('  • Evitar preparación del oponente');
console.log('  • Entrenar líneas específicas');

console.log('\n🎉 ¡Ejemplo completado!\n');
