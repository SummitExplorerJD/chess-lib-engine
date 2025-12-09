/**
 * ============================================
 * EJEMPLO 1: PARTIDA BÁSICA DE AJEDREZ
 * ============================================
 * 
 * Este ejemplo muestra cómo:
 * - Crear una partida de ajedrez
 * - Obtener movimientos legales
 * - Hacer movimientos
 * - Ver el estado del tablero
 * - Detectar jaque y mate
 * 
 * Ejecutar: npx ts-node ejemplos/01-partida-basica.ts
 */

import {
  // Funciones para crear partidas
  createGame,
  createClassicalGame,
  
  // Tipos y enums
  Color,
  GameStatus,
  GeneratedMove,
  
  // Configuraciones predefinidas
  DEFAULT_CONFIG
} from '../src/index';

// ============================================
// 1. CREAR UNA PARTIDA
// ============================================

console.log('🎮 EJEMPLO 1: PARTIDA BÁSICA DE AJEDREZ\n');
console.log('='.repeat(50));

// Crear partida clásica (sin mecánicas cuánticas)
console.log('\n1️⃣ Creando partida clásica...\n');
const gameClasico = createClassicalGame();

// Crear partida con mecánicas cuánticas por defecto
console.log('2️⃣ Creando partida cuántica (configuración por defecto)...\n');
const gameCuantico = createGame();

// Crear partida con configuración personalizada
console.log('3️⃣ Creando partida con configuración personalizada...\n');
const gamePersonalizado = createGame({
  ...DEFAULT_CONFIG,
  maxSuperpositions: 3,    // Permitir hasta 3 estados de superposición
  allowEntangle: true,     // Permitir entrelazamiento
  collapseOnCapture: true  // Colapsar al capturar
});

// ============================================
// 2. VER EL TABLERO INICIAL
// ============================================

console.log('='.repeat(50));
console.log('\n📋 TABLERO INICIAL:\n');
console.log(gameClasico.printBoard());

// ============================================
// 3. OBTENER MOVIMIENTOS LEGALES
// ============================================

console.log('='.repeat(50));
console.log('\n♟️ MOVIMIENTOS LEGALES:\n');

// Obtener todos los movimientos legales (solo clásicos)
const movimientos = gameClasico.getLegalMoves(false);
console.log(`Total de movimientos legales: ${movimientos.length}\n`);

// Mostrar movimientos de peones (sus movimientos empiezan con 'P' en la notación)
const movimientosPeones = movimientos.filter(m => m.notation.startsWith('P'));
console.log('Movimientos de peones:');
movimientosPeones.forEach(m => console.log(`  ${m.notation}`));

// Mostrar movimientos de caballos (sus movimientos empiezan con 'N' en la notación)
const movimientosCaballos = movimientos.filter(m => m.notation.startsWith('N'));
console.log('\nMovimientos de caballos:');
movimientosCaballos.forEach(m => console.log(`  ${m.notation}`));

// ============================================
// 4. HACER MOVIMIENTOS
// ============================================

console.log('\n' + '='.repeat(50));
console.log('\n🎯 JUGANDO APERTURA ITALIANA:\n');

// Definir secuencia de movimientos (Apertura Italiana)
const aperturaItaliana = [
  // Encontrar e4
  () => movimientos.find(m => m.notation === 'Pe2-e4'),
  // e5
  () => gameClasico.getLegalMoves().find(m => m.notation === 'Pe7-e5'),
  // Cf3
  () => gameClasico.getLegalMoves().find(m => m.notation === 'Ng1-f3'),
  // Cc6
  () => gameClasico.getLegalMoves().find(m => m.notation === 'Nb8-c6'),
  // Ac4
  () => gameClasico.getLegalMoves().find(m => m.notation === 'Bf1-c4'),
  // Ac5
  () => gameClasico.getLegalMoves().find(m => m.notation === 'Bf8-c5'),
];

// Ejecutar cada movimiento
let numeroMovimiento = 1;
let turnoActual = Color.WHITE; // El juego empieza con blancas
for (const getMov of aperturaItaliana) {
  const mov = getMov();
  if (mov) {
    const resultado = gameClasico.makeMove(mov);
    if (resultado.success) {
      const turno = turnoActual === Color.WHITE ? 'Blancas' : 'Negras';
      console.log(`${numeroMovimiento}. ${turno}: ${mov.notation}`);
      // Alternar turno para el próximo movimiento
      turnoActual = turnoActual === Color.WHITE ? Color.BLACK : Color.WHITE;
      
      // Información adicional del resultado
      if (resultado.collapsed.length > 0) console.log('   Colapso cuántico ocurrió');
      if (mov.capturedPieceId) console.log(`   Captura realizada`);
    }
    numeroMovimiento++;
  }
}

// Mostrar tablero después de la apertura
console.log('\n📋 TABLERO DESPUÉS DE LA APERTURA:\n');
console.log(gameClasico.printBoard());

// ============================================
// 5. ESTADO DEL JUEGO
// ============================================

console.log('='.repeat(50));
console.log('\n📊 ESTADO DEL JUEGO:\n');

const estado = gameClasico.getGameState();
console.log(`Turno actual: ${estado.currentTurn === Color.WHITE ? 'Blancas' : 'Negras'}`);
console.log(`Status: ${estado.status}`);
console.log(`En jaque: ${estado.inCheck ? 'Sí (' + estado.inCheck + ')' : 'No'}`);
console.log(`Jaque mate: ${estado.status === GameStatus.CHECKMATE ? 'Sí' : 'No'}`);
console.log(`Tablas: ${estado.status === GameStatus.STALEMATE ? 'Sí' : 'No'}`);
console.log(`Juego terminado: ${estado.status !== GameStatus.ONGOING && estado.status !== GameStatus.CHECK ? 'Sí' : 'No'}`);

// ============================================
// 6. BUSCAR MOVIMIENTOS ESPECÍFICOS
// ============================================

console.log('\n' + '='.repeat(50));
console.log('\n🔍 BUSCANDO MOVIMIENTOS ESPECÍFICOS:\n');

const movimientosActuales = gameClasico.getLegalMoves();

// Buscar capturas
const capturas = movimientosActuales.filter(m => m.capturedPieceId !== undefined);
console.log(`Capturas disponibles: ${capturas.length}`);
capturas.forEach(m => console.log(`  ${m.notation}`));

// Buscar enroques
const enroques = movimientosActuales.filter(m => m.isCastling);
console.log(`\nEnroques disponibles: ${enroques.length}`);
enroques.forEach(m => console.log(`  ${m.notation}`));

// ============================================
// 7. INFORMACIÓN DEL TABLERO
// ============================================

console.log('\n' + '='.repeat(50));
console.log('\n📋 INFORMACIÓN DEL TABLERO:\n');

const tablero = gameClasico.getBoard();
console.log(`Turno actual: ${estado.currentTurn}`);
console.log(`Movimientos en historial: ${estado.moveHistory.length}`);

// ============================================
// 8. HISTORIAL DE MOVIMIENTOS
// ============================================

console.log('\n' + '='.repeat(50));
console.log('\n📜 HISTORIAL DE MOVIMIENTOS:\n');

const historial = estado.moveHistory;
historial.forEach((mov: GeneratedMove, i: number) => {
  const numero = Math.floor(i / 2) + 1;
  // El índice par (0, 2, 4...) corresponde a blancas, impar a negras
  const esBlancas = i % 2 === 0;
  const sufijo = esBlancas ? '.' : '...';
  console.log(`${numero}${sufijo} ${mov.notation}`);
});

// ============================================
// RESUMEN
// ============================================

console.log('\n' + '='.repeat(50));
console.log('\n✅ FUNCIONES DEMOSTRADAS:\n');
console.log('  • createGame() / createClassicalGame()');
console.log('  • getLegalMoves()');
console.log('  • makeMove()');
console.log('  • printBoard()');
console.log('  • getGameState()');
console.log('  • Filtrar movimientos por tipo');

console.log('\n🎉 ¡Ejemplo completado!\n');
