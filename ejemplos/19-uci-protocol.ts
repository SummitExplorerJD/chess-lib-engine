/**
 * ============================================
 * EJEMPLO 19: PROTOCOLO UCI
 * ============================================
 * 
 * Este ejemplo muestra cómo:
 * - Crear un motor UCI
 * - Procesar comandos UCI
 * - Configurar opciones
 * - Buscar mejores movimientos
 * 
 * Ejecutar: npx ts-node ejemplos/19-uci-protocol.ts
 */

import { UCIProtocol } from '../src/index';

console.log('🔌 EJEMPLO 19: PROTOCOLO UCI\n');
console.log('='.repeat(60));

// ============================================
// 1. CREAR MOTOR UCI
// ============================================

console.log('\n1️⃣ CREAR MOTOR UCI:\n');

// Crear motor con función de salida personalizada
const output: string[] = [];
const uci = new UCIProtocol((message) => {
  output.push(message);
  console.log(`  > ${message}`);
});

console.log('✅ Motor UCI inicializado');

// ============================================
// 2. COMANDOS UCI BÁSICOS
// ============================================

console.log('\n' + '='.repeat(60));
console.log('\n2️⃣ COMANDOS UCI BÁSICOS:\n');

// Comando: uci
console.log('>>> uci');
uci.processCommand('uci');

// Comando: isready
console.log('\n>>> isready');
uci.processCommand('isready');

// Comando: ucinewgame
console.log('\n>>> ucinewgame');
uci.processCommand('ucinewgame');
console.log('  (nuevo juego iniciado)');

// ============================================
// 3. CONFIGURAR POSICIÓN
// ============================================

console.log('\n' + '='.repeat(60));
console.log('\n3️⃣ CONFIGURAR POSICIÓN:\n');

// Posición inicial
console.log('>>> position startpos');
uci.processCommand('position startpos');
console.log('  Posición inicial establecida');

// Posición con movimientos
console.log('\n>>> position startpos moves e2e4 e7e5 g1f3');
uci.processCommand('position startpos moves e2e4 e7e5 g1f3');
console.log('  Posición con movimientos establecida');

// Posición FEN
const fen = 'r1bqkb1r/pppp1ppp/2n2n2/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3';
console.log(`\n>>> position fen ${fen}`);
uci.processCommand(`position fen ${fen}`);
console.log('  Posición FEN establecida');

// ============================================
// 4. BUSCAR MEJOR MOVIMIENTO
// ============================================

console.log('\n' + '='.repeat(60));
console.log('\n4️⃣ BUSCAR MEJOR MOVIMIENTO:\n');

// Establecer posición
uci.processCommand('position startpos');

// Buscar con profundidad limitada
console.log('>>> go depth 4');
console.log('  Buscando...');
uci.processCommand('go depth 4');

// ============================================
// 5. CONFIGURAR OPCIONES
// ============================================

console.log('\n' + '='.repeat(60));
console.log('\n5️⃣ CONFIGURAR OPCIONES:\n');

console.log('Opciones disponibles del motor:');
console.log('');
console.log('  📊 Hash (spin, 1-1024, default: 64)');
console.log('     Tamaño de la tabla hash en MB');
console.log('');
console.log('  🔄 Threads (spin, 1-32, default: 1)');
console.log('     Número de hilos de búsqueda');
console.log('');
console.log('  ⚛️ QuantumMode (check, default: false)');
console.log('     Habilitar evaluación cuántica');
console.log('');
console.log('  📏 Depth (spin, 1-20, default: 6)');
console.log('     Profundidad de búsqueda');

// Cambiar opciones
console.log('\n>>> setoption name Hash value 128');
uci.processCommand('setoption name Hash value 128');
console.log('  Hash configurado a 128 MB');

console.log('\n>>> setoption name Depth value 8');
uci.processCommand('setoption name Depth value 8');
console.log('  Profundidad configurada a 8');

// ============================================
// 6. INFORMACIÓN DE BÚSQUEDA
// ============================================

console.log('\n' + '='.repeat(60));
console.log('\n6️⃣ INFORMACIÓN DE BÚSQUEDA:\n');

console.log('Durante la búsqueda, el motor envía información:');
console.log('');
console.log('  info depth 12 seldepth 18 score cp 35');
console.log('       nodes 245123 nps 892145 time 275');
console.log('       pv e2e4 e7e5 g1f3 b8c6');
console.log('');
console.log('Significado:');
console.log('  depth:    Profundidad de búsqueda actual');
console.log('  seldepth: Profundidad selectiva máxima');
console.log('  score cp: Evaluación en centipeones');
console.log('  nodes:    Posiciones evaluadas');
console.log('  nps:      Nodos por segundo');
console.log('  time:     Tiempo en milisegundos');
console.log('  pv:       Variante principal');

// ============================================
// 7. FORMATO DE MOVIMIENTOS UCI
// ============================================

console.log('\n' + '='.repeat(60));
console.log('\n7️⃣ FORMATO DE MOVIMIENTOS UCI:\n');

console.log('UCI usa notación algebraica larga:');
console.log('');
console.log('  Movimiento normal:   e2e4 (peón e2 a e4)');
console.log('  Captura:            e4d5 (captura en d5)');
console.log('  Enroque corto:      e1g1 (rey de e1 a g1)');
console.log('  Enroque largo:      e1c1 (rey de e1 a c1)');
console.log('  Promoción a dama:   e7e8q');
console.log('  Promoción a torre:  e7e8r');
console.log('  Promoción a alfil:  e7e8b');
console.log('  Promoción a caballo: e7e8n');

// ============================================
// 8. GUIs COMPATIBLES
// ============================================

console.log('\n' + '='.repeat(60));
console.log('\n8️⃣ GUIs COMPATIBLES:\n');

console.log('GUIs de ajedrez que soportan UCI:');
console.log('');
console.log('  🖥️ Arena Chess GUI');
console.log('     https://www.playwitharena.de/');
console.log('');
console.log('  🖥️ Cute Chess');
console.log('     https://cutechess.com/');
console.log('');
console.log('  🖥️ Lucas Chess');
console.log('     https://lucaschess.pythonanywhere.com/');
console.log('');
console.log('  🖥️ Scid vs PC');
console.log('     https://scidvspc.sourceforge.net/');
console.log('');
console.log('Para conectar:');
console.log('  1. Compila el motor');
console.log('  2. En la GUI, agrega motor UCI');
console.log('  3. Selecciona el ejecutable');

console.log('\n' + '='.repeat(60));
console.log('\n✅ Ejemplo completado');
console.log('   El protocolo UCI permite integrar');
console.log('   el motor con GUIs de ajedrez.');
