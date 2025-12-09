/**
 * ============================================
 * EJEMPLO 6: SERIALIZACIÓN
 * ============================================
 * 
 * Este ejemplo muestra cómo:
 * - Exportar e importar posiciones en FEN
 * - Generar PGN y QPGN de partidas
 * - Serializar estados completos en JSON
 * - Guardar y cargar partidas
 * 
 * Ejecutar: npx ts-node ejemplos/06-serializacion.ts
 */

import {
  createClassicalGame,
  createAdvancedGame,
  importGameFromFEN,
  importGameFromJSON,
  PGNSerializer
} from '../src/index';

console.log('💾 EJEMPLO 6: SERIALIZACIÓN\n');
console.log('='.repeat(60));

// ============================================
// 1. EXPORTAR POSICIÓN A FEN
// ============================================

console.log('\n1️⃣ EXPORTAR POSICIÓN A FEN:\n');

const game1 = createClassicalGame();

// Posición inicial
console.log('Posición inicial:');
const fenInicial = game1.exportToFEN();
console.log(`FEN: ${fenInicial}`);

// Jugar algunos movimientos
const movimientos = ['Pe2-e4', 'Pe7-e5', 'Ng1-f3', 'Nb8-c6'];
for (const notacion of movimientos) {
  const mov = game1.getLegalMoves().find(m => m.notation === notacion);
  if (mov) game1.makeMove(mov);
}

console.log('\nDespués de 1.e4 e5 2.Nf3 Nc6:');
const fenActual = game1.exportToFEN();
console.log(`FEN: ${fenActual}`);

console.log('\n📋 Componentes del FEN:');
console.log('   1. Posición de piezas');
console.log('   2. Turno (w/b)');
console.log('   3. Derechos de enroque (KQkq)');
console.log('   4. Casilla en passant');
console.log('   5. Contador de medio-movimientos');
console.log('   6. Número de jugada completa');

// ============================================
// 2. IMPORTAR POSICIÓN DESDE FEN
// ============================================

console.log('\n' + '='.repeat(60));
console.log('\n2️⃣ IMPORTAR POSICIÓN DESDE FEN:\n');

// FEN de una posición famosa (Mate del Pastor)
const fenPastor = 'r1bqkb1r/pppp1Qpp/2n2n2/4p3/2B1P3/8/PPPP1PPP/RNB1K1NR b KQkq - 0 4';

console.log(`FEN a importar: ${fenPastor}`);

const gamePastor = importGameFromFEN(fenPastor);

console.log('\nPosición importada (Mate del Pastor):');
console.log(gamePastor.printBoard());

// Otra posición: Defensa Siciliana
const fenSiciliana = 'rnbqkbnr/pp1ppppp/8/2p5/4P3/8/PPPP1PPP/RNBQKBNR w KQkq c6 0 2';
console.log(`\nImportando Defensa Siciliana: ${fenSiciliana}`);

const gameSiciliana = importGameFromFEN(fenSiciliana);
console.log(gameSiciliana.printBoard());

// ============================================
// 3. EXPORTAR PARTIDA A PGN
// ============================================

console.log('='.repeat(60));
console.log('\n3️⃣ EXPORTAR PARTIDA A PGN:\n');

const game3 = createClassicalGame();

// Jugar una partida corta
const partidaCorta = [
  'Pe2-e4', 'Pe7-e5',
  'Bf1-c4', 'Nb8-c6',
  'Qd1-h5', 'Ng8-f6'
];

for (const notacion of partidaCorta) {
  const mov = game3.getLegalMoves().find(m => m.notation === notacion);
  if (mov) game3.makeMove(mov);
}

const pgn = game3.exportToPGN({
  event: 'Partida de Ejemplo',
  site: 'Quantum Chess',
  date: new Date().toISOString().split('T')[0],
  white: 'Jugador1',
  black: 'Jugador2',
  result: '*'
});

console.log('PGN generado:');
console.log('-'.repeat(40));
console.log(pgn);
console.log('-'.repeat(40));

// ============================================
// 4. PARSEAR PGN CON PGNSerializer
// ============================================

console.log('\n' + '='.repeat(60));
console.log('\n4️⃣ PARSEAR PGN CON PGNSerializer:\n');

const pgnImportar = `
[Event "Campeonato Mundial"]
[Site "Reykjavik"]
[Date "1972.07.11"]
[White "Fischer, Bobby"]
[Black "Spassky, Boris"]
[Result "1-0"]

1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 4. Ba4 Nf6 5. O-O 1-0
`;

console.log('PGN a parsear:');
console.log(pgnImportar);

const pgnParseado = PGNSerializer.parse(pgnImportar);

console.log('PGN parseado:');
console.log(`  Evento: ${pgnParseado.metadata.event}`);
console.log(`  Blancas: ${pgnParseado.metadata.white}`);
console.log(`  Negras: ${pgnParseado.metadata.black}`);
console.log(`  Resultado: ${pgnParseado.result}`);
console.log(`  Movimientos: ${pgnParseado.moves.length}`);

// ============================================
// 5. QPGN - PGN CUÁNTICO EXTENDIDO
// ============================================

console.log('\n' + '='.repeat(60));
console.log('\n5️⃣ QPGN - PGN CUÁNTICO EXTENDIDO:\n');

// Crear juego con configuración cuántica avanzada
const gameCuantico = createAdvancedGame();

// Jugar movimientos normales
const e4 = gameCuantico.getLegalMoves().find(m => m.notation === 'Pe2-e4');
if (e4) gameCuantico.makeMove(e4);

const e5 = gameCuantico.getLegalMoves().find(m => m.notation === 'Pe7-e5');
if (e5) gameCuantico.makeMove(e5);

// Intentar movimiento cuántico SPLIT (buscar en movimientos con isQuantum=true)
const allMoves = gameCuantico.getLegalMoves(true);
const splitMove = allMoves.find(m => m.isQuantum);
if (splitMove) {
  gameCuantico.makeMove(splitMove);
  console.log(`Movimiento cuántico realizado: ${splitMove.notation}`);
} else {
  console.log('No hay movimientos cuánticos disponibles en esta posición');
}

const qpgn = gameCuantico.exportToQPGN({
  event: 'Partida Cuántica',
  white: 'AliceQ',
  black: 'BobQ'
});

console.log('QPGN generado:');
console.log('-'.repeat(40));
console.log(qpgn);
console.log('-'.repeat(40));

console.log('\n📋 QPGN incluye etiquetas especiales:');
console.log('   [Variant "Quantum Chess"]');
console.log('   [QuantumMoves "enabled"]');
console.log('   Anotaciones: {SPLIT}, {ENTANGLE}, {MEASURE}');

// ============================================
// 6. EXPORTAR ESTADO COMPLETO A JSON
// ============================================

console.log('\n' + '='.repeat(60));
console.log('\n6️⃣ EXPORTAR ESTADO COMPLETO A JSON:\n');

const game6 = createClassicalGame();

// Jugar algunos movimientos
const aperturaRuy = ['Pe2-e4', 'Pe7-e5', 'Ng1-f3', 'Nb8-c6', 'Bf1-b5'];
for (const notacion of aperturaRuy) {
  const mov = game6.getLegalMoves().find(m => m.notation === notacion);
  if (mov) game6.makeMove(mov);
}

const json = game6.export('json');
const jsonObj = JSON.parse(json);

console.log('Estado JSON exportado:');
console.log(`  Versión: ${jsonObj.version}`);
console.log(`  Formato: ${jsonObj.format}`);
console.log(`  FEN actual: ${jsonObj.currentPosition}`);
console.log(`  Turno: ${jsonObj.currentTurn === 0 ? 'Blancas' : 'Negras'}`);
console.log(`  Movimientos: ${jsonObj.moves?.length || 0}`);
console.log(`  Estado cuántico: ${jsonObj.quantumState ? 'Sí' : 'No'}`);

console.log('\n📋 JSON parcial:');
console.log(JSON.stringify(jsonObj, null, 2).substring(0, 500) + '...');

// ============================================
// 7. IMPORTAR ESTADO DESDE JSON
// ============================================

console.log('\n' + '='.repeat(60));
console.log('\n7️⃣ IMPORTAR ESTADO DESDE JSON:\n');

// Crear JSON de estado
const estadoGuardado = {
  version: '1.0',
  timestamp: new Date().toISOString(),
  fen: 'r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3',
  turn: 'white',
  moveHistory: [
    { notation: 'Pe2-e4', algebraic: 'e4' },
    { notation: 'Pe7-e5', algebraic: 'e5' },
    { notation: 'Ng1-f3', algebraic: 'Nf3' },
    { notation: 'Nb8-c6', algebraic: 'Nc6' }
  ],
  quantumEnabled: false
};

console.log('JSON a importar:');
console.log(JSON.stringify(estadoGuardado, null, 2));

const gameImportado = importGameFromJSON(JSON.stringify(estadoGuardado));

console.log('\nPartida importada:');
console.log(gameImportado.printBoard());

// ============================================
// 8. GUARDAR Y CARGAR PARTIDA
// ============================================

console.log('='.repeat(60));
console.log('\n8️⃣ FLUJO COMPLETO: GUARDAR Y CARGAR:\n');

console.log('// Código de ejemplo para guardar/cargar:\n');

console.log(`
// === GUARDAR PARTIDA ===
const game = createClassicalGame();
// ... jugar movimientos ...

// Opción 1: Guardar solo posición (FEN)
const fen = exportToFEN(game.getBoard());
localStorage.setItem('chessSave_position', fen);

// Opción 2: Guardar partida completa (PGN)
const pgn = exportToPGN(game, { event: 'Mi Partida' });
localStorage.setItem('chessSave_pgn', pgn);

// Opción 3: Guardar estado completo (JSON)
const json = exportToJSON(game);
localStorage.setItem('chessSave_full', json);

// === CARGAR PARTIDA ===

// Desde FEN (solo posición)
const savedFen = localStorage.getItem('chessSave_position');
const board = importFromFEN(savedFen);
const game = new QuantumChessEngine(board);

// Desde PGN (con historial)
const savedPgn = localStorage.getItem('chessSave_pgn');
const { moves, headers } = importFromPGN(savedPgn);

// Desde JSON (estado completo)
const savedJson = localStorage.getItem('chessSave_full');
const game = importFromJSON(savedJson);
`);

// ============================================
// 9. POSICIONES FEN FAMOSAS
// ============================================

console.log('='.repeat(60));
console.log('\n9️⃣ POSICIONES FEN FAMOSAS:\n');

const posicionesFamosas = [
  {
    nombre: 'Posición Inicial',
    fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'
  },
  {
    nombre: 'Gambito de Dama',
    fen: 'rnbqkbnr/ppp1pppp/8/3p4/2PP4/8/PP2PPPP/RNBQKBNR b KQkq c3 0 2'
  },
  {
    nombre: 'Apertura Italiana',
    fen: 'r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R b KQkq - 3 3'
  },
  {
    nombre: 'Defensa Francesa',
    fen: 'rnbqkbnr/pppp1ppp/4p3/8/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2'
  },
  {
    nombre: 'Mate en 1 (blancas)',
    fen: '6k1/5ppp/8/8/8/8/5PPP/4Q1K1 w - - 0 1'
  }
];

posicionesFamosas.forEach(pos => {
  console.log(`📌 ${pos.nombre}`);
  console.log(`   FEN: ${pos.fen}\n`);
});

// ============================================
// 10. VALIDACIÓN DE FEN
// ============================================

console.log('='.repeat(60));
console.log('\n🔟 VALIDACIÓN DE FEN:\n');

const fensParaValidar = [
  'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', // Válido
  'invalido/fen/string', // Inválido
  'r1bqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1' // Válido pero raro
];

fensParaValidar.forEach((fen, i) => {
  try {
    const game = importGameFromFEN(fen);
    console.log(`✅ FEN ${i + 1}: Válido`);
  } catch (error) {
    console.log(`❌ FEN ${i + 1}: Inválido - ${(error as Error).message}`);
  }
});

// ============================================
// RESUMEN
// ============================================

console.log('\n' + '='.repeat(60));
console.log('\n✅ FUNCIONES DEMOSTRADAS:\n');
console.log('  • exportToFEN(board)');
console.log('  • importFromFEN(fen)');
console.log('  • exportToPGN(game, headers)');
console.log('  • importFromPGN(pgn)');
console.log('  • exportToQPGN(game, headers)');
console.log('  • importFromQPGN(qpgn)');
console.log('  • exportToJSON(game)');
console.log('  • importFromJSON(json)');

console.log('\n📋 FORMATOS SOPORTADOS:');
console.log('  • FEN - Posición estática');
console.log('  • PGN - Partida con historial');
console.log('  • QPGN - PGN con extensiones cuánticas');
console.log('  • JSON - Estado completo serializado');

console.log('\n🎉 ¡Ejemplo completado!\n');
