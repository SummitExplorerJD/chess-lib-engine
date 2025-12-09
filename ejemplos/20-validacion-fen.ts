/**
 * ============================================
 * EJEMPLO 20: VALIDACIÓN FEN AVANZADA
 * ============================================
 * 
 * Este ejemplo muestra cómo:
 * - Validar cadenas FEN
 * - Detectar errores específicos
 * - Obtener advertencias
 * - Verificar posiciones legales
 * 
 * Ejecutar: npx ts-node ejemplos/20-validacion-fen.ts
 */

import { FENValidator, FENErrorType } from '../src/index';

console.log('🔍 EJEMPLO 20: VALIDACIÓN FEN AVANZADA\n');
console.log('='.repeat(60));

// ============================================
// 1. VALIDAR FEN CORRECTO
// ============================================

console.log('\n1️⃣ VALIDAR FEN CORRECTO:\n');

const fenCorrecto = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
console.log(`FEN: ${fenCorrecto}`);

const resultado1 = FENValidator.validate(fenCorrecto);
mostrarResultado(resultado1);

// Otro FEN válido
const fenValido2 = 'r1bqkb1r/pppp1ppp/2n2n2/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4';
console.log(`\nFEN: ${fenValido2}`);
const resultado2 = FENValidator.validate(fenValido2);
mostrarResultado(resultado2);

// ============================================
// 2. DETECTAR ERRORES DE ESTRUCTURA
// ============================================

console.log('\n' + '='.repeat(60));
console.log('\n2️⃣ DETECTAR ERRORES DE ESTRUCTURA:\n');

// Pocos campos
const fenPocosCampos = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w';
console.log(`FEN: ${fenPocosCampos}`);
const resultado3 = FENValidator.validate(fenPocosCampos);
mostrarResultado(resultado3);

// Muchas filas
const fenMuchasFilas = 'rnbqkbnr/pppppppp/8/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
console.log(`\nFEN: ${fenMuchasFilas}`);
const resultado4 = FENValidator.validate(fenMuchasFilas);
mostrarResultado(resultado4);

// ============================================
// 3. DETECTAR ERRORES DE PIEZAS
// ============================================

console.log('\n' + '='.repeat(60));
console.log('\n3️⃣ DETECTAR ERRORES DE PIEZAS:\n');

// Carácter inválido
const fenCaracterInvalido = 'rnbxkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
console.log(`FEN: ${fenCaracterInvalido}`);
const resultado5 = FENValidator.validate(fenCaracterInvalido);
mostrarResultado(resultado5);

// Sin rey
const fenSinRey = 'rnbq1bnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
console.log(`\nFEN: ${fenSinRey}`);
const resultado6 = FENValidator.validate(fenSinRey);
mostrarResultado(resultado6);

// ============================================
// 4. DETECTAR ERRORES DE ENROQUE
// ============================================

console.log('\n' + '='.repeat(60));
console.log('\n4️⃣ DETECTAR ERRORES DE ENROQUE:\n');

// Carácter de enroque inválido
const fenEnroqueInvalido = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQxq - 0 1';
console.log(`FEN: ${fenEnroqueInvalido}`);
const resultado7 = FENValidator.validate(fenEnroqueInvalido);
mostrarResultado(resultado7);

// ============================================
// 5. DETECTAR ERRORES DE TURNO
// ============================================

console.log('\n' + '='.repeat(60));
console.log('\n5️⃣ DETECTAR ERRORES DE TURNO:\n');

// Turno inválido
const fenTurnoInvalido = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR x KQkq - 0 1';
console.log(`FEN: ${fenTurnoInvalido}`);
const resultado8 = FENValidator.validate(fenTurnoInvalido);
mostrarResultado(resultado8);

// ============================================
// 6. DETECTAR ERRORES DE CONTADORES
// ============================================

console.log('\n' + '='.repeat(60));
console.log('\n6️⃣ DETECTAR ERRORES DE CONTADORES:\n');

// Fullmove cero
const fenFullmoveCero = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 0';
console.log(`FEN: ${fenFullmoveCero}`);
const resultado9 = FENValidator.validate(fenFullmoveCero);
mostrarResultado(resultado9);

// ============================================
// 7. TIPOS DE ERRORES DETECTADOS
// ============================================

console.log('\n' + '='.repeat(60));
console.log('\n7️⃣ TIPOS DE ERRORES DETECTADOS:\n');

console.log('Errores de estructura:');
console.log(`  ${FENErrorType.INVALID_FORMAT}`);
console.log(`  ${FENErrorType.INVALID_PIECE_PLACEMENT}`);

console.log('\nErrores de piezas:');
console.log(`  ${FENErrorType.MISSING_KING}`);
console.log(`  ${FENErrorType.MULTIPLE_KINGS}`);
console.log(`  ${FENErrorType.INVALID_PAWN_RANK}`);

console.log('\nErrores de campos:');
console.log(`  ${FENErrorType.INVALID_TURN}`);
console.log(`  ${FENErrorType.INVALID_CASTLING}`);
console.log(`  ${FENErrorType.INVALID_EN_PASSANT}`);
console.log(`  ${FENErrorType.INVALID_HALFMOVE}`);
console.log(`  ${FENErrorType.INVALID_FULLMOVE}`);

console.log('\nErrores de legalidad:');
console.log(`  ${FENErrorType.KINGS_ADJACENT}`);
console.log(`  ${FENErrorType.BOTH_IN_CHECK}`);
console.log(`  ${FENErrorType.INVALID_CASTLING_STATE}`);

// ============================================
// 8. DETALLES DE VALIDACIÓN
// ============================================

console.log('\n' + '='.repeat(60));
console.log('\n8️⃣ DETALLES DE VALIDACIÓN:\n');

const fenDetalle = 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1';
console.log(`FEN: ${fenDetalle}`);

const resultadoDetalle = FENValidator.validate(fenDetalle);
console.log(`\nVálido: ${resultadoDetalle.valid ? 'Sí' : 'No'}`);

if (resultadoDetalle.details) {
  console.log('\nDetalles:');
  console.log(`  Tablero válido: ${resultadoDetalle.details.boardValid}`);
  console.log(`  Turno válido: ${resultadoDetalle.details.turnValid}`);
  console.log(`  Enroque válido: ${resultadoDetalle.details.castlingValid}`);
  console.log(`  En passant válido: ${resultadoDetalle.details.enPassantValid}`);
  console.log(`  Halfmove válido: ${resultadoDetalle.details.halfmoveValid}`);
  console.log(`  Fullmove válido: ${resultadoDetalle.details.fullmoveValid}`);
  console.log(`  Posición legal: ${resultadoDetalle.details.legalPosition}`);
}

if (resultadoDetalle.normalizedFEN) {
  console.log(`\nFEN normalizado: ${resultadoDetalle.normalizedFEN}`);
}

console.log('\n' + '='.repeat(60));
console.log('\n✅ Ejemplo completado');
console.log('   La validación FEN detecta errores');
console.log('   antes de crear partidas.');

// ============================================
// FUNCIÓN AUXILIAR
// ============================================

function mostrarResultado(result: { valid: boolean; errors: Array<{ type: string; message: string }>; warnings: Array<{ message: string }> }): void {
  if (result.valid) {
    console.log('  ✅ FEN válido');
  } else {
    console.log('  ❌ FEN inválido');
    for (const error of result.errors) {
      console.log(`     - ${error.type}: ${error.message}`);
    }
  }
  if (result.warnings.length > 0) {
    console.log('  ⚠️ Advertencias:');
    for (const warning of result.warnings) {
      console.log(`     - ${warning.message}`);
    }
  }
}
