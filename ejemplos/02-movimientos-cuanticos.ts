/**
 * ============================================
 * EJEMPLO 2: MOVIMIENTOS CUÁNTICOS
 * ============================================
 * 
 * Este ejemplo muestra cómo:
 * - Crear partidas con diferentes niveles cuánticos
 * - Usar SPLIT (superposición)
 * - Usar ENTANGLE (entrelazamiento)
 * - Usar MEASURE (colapso forzado)
 * - Ver probabilidades de las piezas
 * 
 * Ejecutar: npx ts-node ejemplos/02-movimientos-cuanticos.ts
 */

import {
  createGame,
  QuantumMoveType,
  QuantumDifficulty,
  PieceType,
  Color,
  DEFAULT_CONFIG,
  BEGINNER_CONFIG,
  ADVANCED_CONFIG,
  EXPERT_CONFIG
} from '../src/index';

console.log('⚛️ EJEMPLO 2: MOVIMIENTOS CUÁNTICOS\n');
console.log('='.repeat(50));

// ============================================
// 1. NIVELES DE DIFICULTAD CUÁNTICA
// ============================================

console.log('\n1️⃣ NIVELES DE DIFICULTAD CUÁNTICA:\n');

console.log('CLASSICAL:     Sin movimientos cuánticos');
console.log('BEGINNER:      Solo SPLIT básico');
console.log('INTERMEDIATE:  SPLIT + MEASURE');
console.log('ADVANCED:      Todos los movimientos cuánticos');
console.log('EXPERT:        Todos + reglas adicionales\n');

// ============================================
// 2. CREAR PARTIDA CUÁNTICA AVANZADA
// ============================================

console.log('='.repeat(50));
console.log('\n2️⃣ CREANDO PARTIDA CUÁNTICA AVANZADA:\n');

const game = createGame({
  ...ADVANCED_CONFIG,
  maxSuperpositions: 3,     // Hasta 3 posiciones simultáneas
  maxEntanglements: 2,      // Hasta 2 entrelazamientos
  collapseOnCapture: true,  // Colapsar al intentar capturar
  collapseOnCheck: true,    // Colapsar cuando hay jaque
  minProbabilityThreshold: 0.1  // Mínimo 10% para mantener estado
});

console.log('Configuración:');
console.log(`  Max superposiciones: ${ADVANCED_CONFIG.maxSuperpositions}`);
console.log(`  Max entrelazamientos: ${ADVANCED_CONFIG.maxEntanglements}`);
console.log(`  Colapso en captura: ${ADVANCED_CONFIG.collapseOnCapture}`);
console.log(`  Colapso en jaque: ${ADVANCED_CONFIG.collapseOnCheck}`);

// Hacer algunos movimientos clásicos primero
console.log('\n📋 Jugando algunos movimientos clásicos primero...\n');

const movimientosIniciales = [
  () => game.getLegalMoves().find(m => m.notation === 'Pe2-e4'),
  () => game.getLegalMoves().find(m => m.notation === 'Pe7-e5'),
  () => game.getLegalMoves().find(m => m.notation === 'Ng1-f3'),
  () => game.getLegalMoves().find(m => m.notation === 'Nb8-c6'),
];

for (const getMov of movimientosIniciales) {
  const mov = getMov();
  if (mov) {
    game.makeMove(mov);
    console.log(`  ${mov.notation}`);
  }
}

console.log('\n' + game.printBoard());

// ============================================
// 3. MOVIMIENTO SPLIT (SUPERPOSICIÓN)
// ============================================

console.log('='.repeat(50));
console.log('\n3️⃣ MOVIMIENTO SPLIT (SUPERPOSICIÓN):\n');

console.log('El SPLIT divide una pieza en múltiples posiciones simultáneas.');
console.log('La pieza existe en todas las posiciones con cierta probabilidad.\n');

// Obtener movimientos SPLIT disponibles
const movimientosSplit = game.getLegalMoves(true).filter(
  m => m.type === QuantumMoveType.SPLIT
);

console.log(`Movimientos SPLIT disponibles: ${movimientosSplit.length}\n`);

// Buscar un SPLIT del caballo
const splitCaballo = movimientosSplit.find(m => {
  const pieza = game.getBoard().getPiece(m.pieceId);
  return pieza?.type === PieceType.KNIGHT;
});

if (splitCaballo) {
  console.log(`Ejecutando SPLIT: ${splitCaballo.notation}`);
  console.log(`  Pieza: Caballo (${splitCaballo.pieceId})`);
  console.log(`  Desde: ${splitCaballo.from.file},${splitCaballo.from.rank}`);
  console.log(`  Hacia: ${JSON.stringify(splitCaballo.to)}`);
  
  const resultado = game.makeMove(splitCaballo);
  
  if (resultado.success) {
    console.log('\n✅ ¡SPLIT ejecutado exitosamente!\n');
    
    // Mostrar estado de la pieza
    const pieza = game.getBoard().getPiece(splitCaballo.pieceId);
    if (pieza) {
      console.log('Estado de la pieza después del SPLIT:');
      console.log(`  En superposición: ${pieza.isSuperposed}`);
      console.log(`  Posiciones: ${pieza.positions.length}`);
      console.log('  Probabilidades:');
      pieza.positions.forEach(pos => {
        const prob = pieza.getProbability(pos);
        console.log(`    [${pos.file},${pos.rank}]: ${(prob * 100).toFixed(1)}%`);
      });
    }
    
    console.log('\n' + game.printBoard());
    console.log('(Las piezas en superposición se muestran con ~)\n');
  }
} else {
  console.log('No hay movimientos SPLIT de caballo disponibles.');
  console.log('Mostrando otros SPLIT disponibles:');
  movimientosSplit.slice(0, 5).forEach(m => {
    const pieza = game.getBoard().getPiece(m.pieceId);
    console.log(`  ${m.notation} (${pieza?.type})`);
  });
}

// ============================================
// 4. MOVIMIENTO ENTANGLE (ENTRELAZAMIENTO)
// ============================================

console.log('='.repeat(50));
console.log('\n4️⃣ MOVIMIENTO ENTANGLE (ENTRELAZAMIENTO):\n');

console.log('El ENTANGLE conecta dos piezas cuánticamente.');
console.log('Cuando una colapsa, la otra también colapsa.\n');

// Obtener movimientos ENTANGLE disponibles
const movimientosEntangle = game.getLegalMoves(true).filter(
  m => m.type === QuantumMoveType.ENTANGLE
);

console.log(`Movimientos ENTANGLE disponibles: ${movimientosEntangle.length}\n`);

if (movimientosEntangle.length > 0) {
  const entangle = movimientosEntangle[0];
  console.log(`Ejecutando ENTANGLE: ${entangle.notation}`);
  
  const resultado = game.makeMove(entangle);
  
  if (resultado.success) {
    console.log('\n✅ ¡ENTANGLE ejecutado exitosamente!\n');
    console.log(game.printBoard());
  }
} else {
  console.log('No hay movimientos ENTANGLE disponibles.');
  console.log('(Necesitas tener piezas en superposición primero)\n');
}

// ============================================
// 5. MOVIMIENTO MEASURE (COLAPSO FORZADO)
// ============================================

console.log('='.repeat(50));
console.log('\n5️⃣ MOVIMIENTO MEASURE (COLAPSO FORZADO):\n');

console.log('El MEASURE fuerza el colapso de una pieza en superposición.');
console.log('La pieza "elige" aleatoriamente una de sus posiciones.\n');

// Obtener movimientos MEASURE disponibles
const movimientosMeasure = game.getLegalMoves(true).filter(
  m => m.type === QuantumMoveType.MEASURE
);

console.log(`Movimientos MEASURE disponibles: ${movimientosMeasure.length}\n`);

if (movimientosMeasure.length > 0) {
  const measure = movimientosMeasure[0];
  
  // Ver estado antes del colapso
  const piezaAntes = game.getBoard().getPiece(measure.pieceId);
  console.log('Estado ANTES del MEASURE:');
  if (piezaAntes?.isSuperposed) {
    console.log(`  Posiciones: ${piezaAntes.positions.length}`);
    piezaAntes.positions.forEach(pos => {
      const prob = piezaAntes.getProbability(pos);
      console.log(`    [${pos.file},${pos.rank}]: ${(prob * 100).toFixed(1)}%`);
    });
  }
  
  console.log(`\nEjecutando MEASURE: ${measure.notation}`);
  const resultado = game.makeMove(measure);
  
  if (resultado.success) {
    console.log('\n✅ ¡MEASURE ejecutado!\n');
    
    // Ver estado después del colapso
    const piezaDespues = game.getBoard().getPiece(measure.pieceId);
    console.log('Estado DESPUÉS del MEASURE:');
    console.log(`  En superposición: ${piezaDespues?.isSuperposed}`);
    console.log(`  Posición final: ${JSON.stringify(piezaDespues?.positions[0])}`);
    
    if (resultado.collapsed.length > 0) {
      const collapse = resultado.collapsed[0];
      console.log(`\n  Colapso en: [${collapse.collapsedPosition.file},${collapse.collapsedPosition.rank}]`);
      console.log(`  Probabilidad que tenía: ${(collapse.probability * 100).toFixed(1)}%`);
    }
    
    console.log('\n' + game.printBoard());
  }
} else {
  console.log('No hay piezas en superposición para medir.');
}

// ============================================
// 6. INFORMACIÓN DE PIEZAS CUÁNTICAS
// ============================================

console.log('='.repeat(50));
console.log('\n6️⃣ INFORMACIÓN DE PIEZAS CUÁNTICAS:\n');

const tablero = game.getBoard();
const piezas = tablero.getAllActivePieces();

console.log('Piezas en el tablero:\n');

for (const pieza of piezas) {
  const enSuperposicion = pieza.isSuperposed;
  const numPosiciones = pieza.positions.length;
  const entrelazada = pieza.isEntangled;
  
  if (enSuperposicion || entrelazada) {
    console.log(`${pieza.type} (${pieza.color}) - ID: ${pieza.id}`);
    console.log(`  En superposición: ${enSuperposicion}`);
    console.log(`  Posiciones: ${numPosiciones}`);
    console.log(`  Entrelazada: ${entrelazada}`);
    
    if (enSuperposicion) {
      console.log('  Estados:');
      pieza.positions.forEach(pos => {
        const prob = pieza.getProbability(pos);
        console.log(`    [${pos.file},${pos.rank}]: ${(prob * 100).toFixed(1)}%`);
      });
    }
    console.log('');
  }
}

// ============================================
// 7. COLAPSO AUTOMÁTICO
// ============================================

console.log('='.repeat(50));
console.log('\n7️⃣ COLAPSO AUTOMÁTICO:\n');

console.log('Las piezas colapsan automáticamente cuando:');
console.log('  • Intentas capturar una pieza en superposición');
console.log('  • Una pieza en superposición da jaque');
console.log('  • La probabilidad cae por debajo del umbral mínimo');
console.log('');

// ============================================
// RESUMEN
// ============================================

console.log('='.repeat(50));
console.log('\n✅ FUNCIONES DEMOSTRADAS:\n');
console.log('  • Crear partida con configuración cuántica');
console.log('  • QuantumMoveType.SPLIT (superposición)');
console.log('  • QuantumMoveType.ENTANGLE (entrelazamiento)');
console.log('  • QuantumMoveType.MEASURE (colapso)');
console.log('  • piece.isInSuperposition()');
console.log('  • piece.getPositionCount()');
console.log('  • piece.isEntangled()');
console.log('  • piece.getQuantumState()');

console.log('\n🎉 ¡Ejemplo completado!\n');
