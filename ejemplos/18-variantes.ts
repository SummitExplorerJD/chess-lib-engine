/**
 * ============================================
 * EJEMPLO 18: VARIANTES DE AJEDREZ
 * ============================================
 * 
 * Este ejemplo muestra cómo:
 * - Generar posiciones Chess960
 * - Configurar handicaps
 * - Usar el gestor de variantes
 * 
 * Ejecutar: npx ts-node ejemplos/18-variantes.ts
 */

import {
  Chess960,
  VariantType,
  VariantManager,
  HandicapGame,
  QuantumBoard
} from '../src/index';

console.log('♟️ EJEMPLO 18: VARIANTES DE AJEDREZ\n');
console.log('='.repeat(60));

// ============================================
// 1. CHESS960 (FISCHER RANDOM)
// ============================================

console.log('\n1️⃣ CHESS960 (FISCHER RANDOM):\n');

// Generar posición aleatoria
const randomPosition = Chess960.generateRandomPosition();
console.log('Posición Chess960 aleatoria:');
console.log(`  Número: ${randomPosition.positionNumber}`);
console.log(`  Piezas: ${randomPosition.pieces.join(' ')}`);
console.log(`  FEN: ${randomPosition.fen}`);

// Posición específica (518 = posición estándar)
const standardPosition = Chess960.getStandardPosition();
console.log('\nPosición estándar (518):');
console.log(`  Piezas: ${standardPosition.pieces.join(' ')}`);

// Generar varias posiciones
console.log('\nPosiciones de ejemplo:');
[0, 100, 500, 959].forEach(num => {
  const pos = Chess960.generatePosition(num);
  console.log(`  ${num}: ${pos.pieces.join(' ')}`);
});

// ============================================
// 2. TIPOS DE VARIANTES DISPONIBLES
// ============================================

console.log('\n' + '='.repeat(60));
console.log('\n2️⃣ TIPOS DE VARIANTES DISPONIBLES:\n');

console.log('Variantes implementadas:');
console.log(`  ♟️ ${VariantType.STANDARD} - Ajedrez clásico`);
console.log(`  🎲 ${VariantType.CHESS960} - Fischer Random`);
console.log(`  🎯 ${VariantType.HANDICAP} - Con ventaja`);
console.log(`  💥 ${VariantType.ATOMIC} - Capturas explosivas`);
console.log(`  ⬜ ${VariantType.HORDE} - Horda de peones`);
console.log(`  🏔️ ${VariantType.KING_OF_HILL} - Rey al centro`);
console.log(`  ✓✓✓ ${VariantType.THREE_CHECK} - Tres jaques`);
console.log(`  ⚛️ ${VariantType.QUANTUM_CHAOS} - Caos cuántico`);

// ============================================
// 3. GESTOR DE VARIANTES
// ============================================

console.log('\n' + '='.repeat(60));
console.log('\n3️⃣ GESTOR DE VARIANTES:\n');

// VariantManager necesita un QuantumBoard
const board = new QuantumBoard();
board.setupInitialPosition();
const variantManager = new VariantManager(board);

console.log('Gestor de variantes inicializado');
console.log('Configurando variante Chess960...');

// Configurar tablero Chess960
variantManager.setupVariant(VariantType.CHESS960);
console.log('Tablero Chess960 configurado');

// ============================================
// 4. CONFIGURACIONES DE HANDICAP
// ============================================

console.log('\n' + '='.repeat(60));
console.log('\n4️⃣ CONFIGURACIONES DE HANDICAP:\n');

console.log('Handicaps predefinidos:');
console.log(`  QUEEN_ODDS: Jugar sin dama`);
console.log(`  ROOK_ODDS: Jugar sin una torre`);
console.log(`  KNIGHT_ODDS: Jugar sin un caballo`);
console.log(`  PAWN_AND_MOVE: Jugar sin un peón`);
console.log(`  TWO_PAWNS: Jugar sin dos peones`);

// Aplicar handicap
const boardHandicap = new QuantumBoard();
boardHandicap.setupInitialPosition();
HandicapGame.applyHandicap(boardHandicap, HandicapGame.QUEEN_ODDS);
console.log('\nHandicap QUEEN_ODDS aplicado');

// ============================================
// 5. REGLAS DE CHESS960
// ============================================

console.log('\n' + '='.repeat(60));
console.log('\n5️⃣ REGLAS DE CHESS960:\n');

console.log('Reglas del Chess960 (Fischer Random):');
console.log('');
console.log('  1. Los alfiles deben estar en casillas de');
console.log('     diferente color');
console.log('');
console.log('  2. El rey debe estar entre las torres');
console.log('');
console.log('  3. Las negras reflejan la posición de blancas');
console.log('');
console.log('  4. El enroque mueve el rey y torre a las');
console.log('     casillas tradicionales');
console.log('');
console.log('  5. Hay 960 posiciones iniciales posibles');

// ============================================
// 6. REGLAS DE OTRAS VARIANTES
// ============================================

console.log('\n' + '='.repeat(60));
console.log('\n6️⃣ REGLAS DE OTRAS VARIANTES:\n');

console.log('🏔️ KING OF THE HILL:');
console.log('   Gana quien lleve su rey a d4, d5, e4 o e5');
console.log('');
console.log('✓✓✓ THREE CHECK:');
console.log('   Gana quien dé 3 jaques al rey enemigo');
console.log('');
console.log('💥 ATOMIC:');
console.log('   Las capturas causan "explosiones"');
console.log('   que eliminan piezas adyacentes');
console.log('');
console.log('⬜ HORDE:');
console.log('   Blancas tienen 36 peones');
console.log('   Negras tienen piezas normales');
console.log('');
console.log('⚛️ QUANTUM CHAOS:');
console.log('   Todas las mecánicas cuánticas activadas');
console.log('   al máximo nivel');

console.log('\n' + '='.repeat(60));
console.log('\n✅ Ejemplo completado');
console.log('   Las variantes añaden diversidad');
console.log('   al juego tradicional.');
