/**
 * ============================================
 * EJEMPLO 13: JUEGO INTERACTIVO POR CONSOLA
 * ============================================
 * 
 * Un juego completo de ajedrez cuántico interactivo
 * donde puedes configurar todos los parámetros y
 * jugar contra la IA o contra otro jugador.
 * 
 * Ejecutar: npx ts-node ejemplos/13-juego-interactivo.ts
 */

import * as readline from 'readline';
import {
  // Core
  createGame,
  createClassicalGame,
  createAdvancedGame,
  createExpertGame,
  QuantumChessEngine,
  GeneratedMove,
  Color,
  PieceType,
  
  // IA
  ChessAI,
  createAIWithDifficulty,
  AIDifficulty,
  
  // Reloj
  ChessClock,
  TimeControlConfig,
  BULLET_1_0,
  BULLET_2_1,
  BLITZ_3_0,
  BLITZ_5_0,
  BLITZ_5_3,
  RAPID_10_0,
  RAPID_15_10,
  CLASSICAL_30_0,
  UNLIMITED_TIME,
  
  // Análisis
  GameAnalyzer,
  formatScore
} from '../src/index';

// ============================================
// INTERFAZ DE LÍNEA DE COMANDOS
// ============================================

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

function pregunta(texto: string): Promise<string> {
  return new Promise((resolve) => {
    rl.question(texto, (respuesta) => {
      resolve(respuesta.trim());
    });
  });
}

function limpiarPantalla(): void {
  console.clear();
}

function mostrarTitulo(): void {
  console.log(`
╔══════════════════════════════════════════════════════════╗
║                                                          ║
║     ♔ ♕ ♖ ♗ ♘ ♙  QUANTUM CHESS  ♟ ♞ ♝ ♜ ♛ ♚           ║
║                                                          ║
║              JUEGO INTERACTIVO POR CONSOLA               ║
║                                                          ║
╚══════════════════════════════════════════════════════════╝
  `);
}

// ============================================
// CONFIGURACIÓN DEL JUEGO
// ============================================

interface ConfiguracionPartida {
  modoJuego: 'clasico' | 'cuantico-basico' | 'cuantico-avanzado' | 'cuantico-experto';
  tipoOponente: 'humano' | 'ia';
  dificultadIA?: AIDifficulty;
  controlTiempo: TimeControlConfig | null;
  colorJugador: Color;
}

async function configurarPartida(): Promise<ConfiguracionPartida> {
  limpiarPantalla();
  mostrarTitulo();
  
  console.log('═══════════════════════════════════════════════════════════');
  console.log('                    CONFIGURACIÓN DE PARTIDA');
  console.log('═══════════════════════════════════════════════════════════\n');
  
  // 1. Modo de juego
  console.log('📋 MODO DE JUEGO:');
  console.log('   1. Clásico (sin mecánicas cuánticas)');
  console.log('   2. Cuántico Básico (solo SPLIT)');
  console.log('   3. Cuántico Avanzado (SPLIT + ENTANGLE)');
  console.log('   4. Cuántico Experto (todas las mecánicas)');
  console.log('');
  
  let modoJuego: ConfiguracionPartida['modoJuego'] = 'clasico';
  const opcionModo = await pregunta('Selecciona modo (1-4) [1]: ');
  switch (opcionModo) {
    case '2': modoJuego = 'cuantico-basico'; break;
    case '3': modoJuego = 'cuantico-avanzado'; break;
    case '4': modoJuego = 'cuantico-experto'; break;
    default: modoJuego = 'clasico';
  }
  
  console.log(`\n✅ Modo seleccionado: ${modoJuego}\n`);
  
  // 2. Tipo de oponente
  console.log('🎮 TIPO DE OPONENTE:');
  console.log('   1. Jugador vs Jugador (local)');
  console.log('   2. Jugador vs IA');
  console.log('');
  
  let tipoOponente: ConfiguracionPartida['tipoOponente'] = 'ia';
  let dificultadIA: AIDifficulty | undefined;
  
  const opcionOponente = await pregunta('Selecciona oponente (1-2) [2]: ');
  if (opcionOponente === '1') {
    tipoOponente = 'humano';
  } else {
    tipoOponente = 'ia';
    
    // Dificultad de IA
    console.log('\n🤖 DIFICULTAD DE LA IA:');
    console.log('   1. Principiante');
    console.log('   2. Fácil');
    console.log('   3. Media');
    console.log('   4. Difícil');
    console.log('   5. Experto');
    console.log('   6. Maestro');
    console.log('');
    
    const opcionDificultad = await pregunta('Selecciona dificultad (1-6) [3]: ');
    switch (opcionDificultad) {
      case '1': dificultadIA = AIDifficulty.BEGINNER; break;
      case '2': dificultadIA = AIDifficulty.EASY; break;
      case '4': dificultadIA = AIDifficulty.HARD; break;
      case '5': dificultadIA = AIDifficulty.EXPERT; break;
      case '6': dificultadIA = AIDifficulty.MASTER; break;
      default: dificultadIA = AIDifficulty.MEDIUM;
    }
  }
  
  console.log(`\n✅ Oponente: ${tipoOponente}${dificultadIA ? ` (${dificultadIA})` : ''}\n`);
  
  // 3. Control de tiempo
  console.log('⏱️  CONTROL DE TIEMPO:');
  console.log('   1. Sin límite');
  console.log('   2. Bullet 1+0');
  console.log('   3. Bullet 2+1');
  console.log('   4. Blitz 3+0');
  console.log('   5. Blitz 5+0');
  console.log('   6. Blitz 5+3');
  console.log('   7. Rápidas 10+0');
  console.log('   8. Rápidas 15+10');
  console.log('   9. Clásicas 30+0');
  console.log('');
  
  let controlTiempo: TimeControlConfig | null = null;
  const opcionTiempo = await pregunta('Selecciona tiempo (1-9) [1]: ');
  switch (opcionTiempo) {
    case '2': controlTiempo = BULLET_1_0; break;
    case '3': controlTiempo = BULLET_2_1; break;
    case '4': controlTiempo = BLITZ_3_0; break;
    case '5': controlTiempo = BLITZ_5_0; break;
    case '6': controlTiempo = BLITZ_5_3; break;
    case '7': controlTiempo = RAPID_10_0; break;
    case '8': controlTiempo = RAPID_15_10; break;
    case '9': controlTiempo = CLASSICAL_30_0; break;
    default: controlTiempo = null;
  }
  
  const nombreTiempo = controlTiempo 
    ? `${controlTiempo.initialTime / 60000}+${(controlTiempo.increment ?? 0) / 1000}`
    : 'Sin límite';
  console.log(`\n✅ Control de tiempo: ${nombreTiempo}\n`);
  
  // 4. Color del jugador (si juega contra IA)
  let colorJugador: Color = Color.WHITE;
  if (tipoOponente === 'ia') {
    console.log('🎨 COLOR:');
    console.log('   1. Blancas');
    console.log('   2. Negras');
    console.log('   3. Aleatorio');
    console.log('');
    
    const opcionColor = await pregunta('Selecciona color (1-3) [1]: ');
    switch (opcionColor) {
      case '2': colorJugador = Color.BLACK; break;
      case '3': colorJugador = Math.random() < 0.5 ? Color.WHITE : Color.BLACK; break;
      default: colorJugador = Color.WHITE;
    }
    
    console.log(`\n✅ Juegas con: ${colorJugador === Color.WHITE ? 'Blancas' : 'Negras'}\n`);
  }
  
  return {
    modoJuego,
    tipoOponente,
    dificultadIA,
    controlTiempo,
    colorJugador
  };
}

// ============================================
// CREAR JUEGO SEGÚN CONFIGURACIÓN
// ============================================

function crearJuego(config: ConfiguracionPartida): QuantumChessEngine {
  switch (config.modoJuego) {
    case 'cuantico-basico':
      return createGame({
        allowSplit: true,
        allowEntangle: false,
        allowMeasure: false,
        maxSuperpositions: 2,
        maxEntanglements: 0
      });
    case 'cuantico-avanzado':
      return createAdvancedGame();
    case 'cuantico-experto':
      return createExpertGame();
    default:
      return createClassicalGame();
  }
}

// ============================================
// BUCLE PRINCIPAL DEL JUEGO
// ============================================

class PartidaInteractiva {
  private game: QuantumChessEngine;
  private config: ConfiguracionPartida;
  private ia: ChessAI | null = null;
  private reloj: ChessClock | null = null;
  private analyzer: GameAnalyzer;
  private historial: string[] = [];
  private numeroMovimiento: number = 1;
  
  constructor(game: QuantumChessEngine, config: ConfiguracionPartida) {
    this.game = game;
    this.config = config;
    this.analyzer = new GameAnalyzer(game.getBoard());
    
    // Configurar IA si aplica
    if (config.tipoOponente === 'ia' && config.dificultadIA) {
      this.ia = createAIWithDifficulty(game, config.dificultadIA);
    }
    
    // Configurar reloj si aplica
    if (config.controlTiempo) {
      this.reloj = new ChessClock(config.controlTiempo);
    }
  }
  
  private getTurnoActual(): Color {
    return this.game.getGameState().currentTurn;
  }
  
  private esJugadorHumano(): boolean {
    if (this.config.tipoOponente === 'humano') return true;
    return this.getTurnoActual() === this.config.colorJugador;
  }
  
  private mostrarTablero(): void {
    limpiarPantalla();
    
    // Información de la partida
    console.log('═══════════════════════════════════════════════════════════');
    console.log(`  Modo: ${this.config.modoJuego} | Oponente: ${this.config.tipoOponente}`);
    
    // Tiempo restante
    if (this.reloj) {
      const tiempoBlancas = this.reloj.getFormattedTime(Color.WHITE);
      const tiempoNegras = this.reloj.getFormattedTime(Color.BLACK);
      console.log(`  ⏱️  Blancas: ${tiempoBlancas} | Negras: ${tiempoNegras}`);
    }
    
    console.log('═══════════════════════════════════════════════════════════\n');
    
    // Tablero
    console.log(this.game.printBoard());
    
    // Evaluación
    const evaluacion = this.analyzer.evaluatePosition();
    console.log(`\n📊 Evaluación: ${formatScore(Math.round(evaluacion.score))} (${evaluacion.favoredSide})`);
    
    // Historial de movimientos
    if (this.historial.length > 0) {
      console.log('\n📜 Movimientos:');
      let linea = '   ';
      for (let i = 0; i < this.historial.length; i += 2) {
        const numMov = Math.floor(i / 2) + 1;
        const blancas = this.historial[i] || '';
        const negras = this.historial[i + 1] || '';
        linea += `${numMov}. ${blancas} ${negras}  `;
        if (linea.length > 55) {
          console.log(linea);
          linea = '   ';
        }
      }
      if (linea.trim().length > 0) console.log(linea);
    }
    
    // Turno actual
    const turno = this.getTurnoActual();
    const colorStr = turno === Color.WHITE ? 'BLANCAS' : 'NEGRAS';
    console.log(`\n🎯 Turno: ${colorStr}`);
    
    // Piezas capturadas
    this.mostrarPiezasCapturadas();
  }
  
  private mostrarPiezasCapturadas(): void {
    const capturadas = this.game.getCapturedPieces();
    
    // Símbolos de piezas
    const simbolos: Record<string, { white: string; black: string }> = {
      [PieceType.PAWN]: { white: '♙', black: '♟' },
      [PieceType.KNIGHT]: { white: '♘', black: '♞' },
      [PieceType.BISHOP]: { white: '♗', black: '♝' },
      [PieceType.ROOK]: { white: '♖', black: '♜' },
      [PieceType.QUEEN]: { white: '♕', black: '♛' },
      [PieceType.KING]: { white: '♔', black: '♚' }
    };
    
    if (capturadas.white.length > 0 || capturadas.black.length > 0) {
      console.log('\n💀 Piezas capturadas:');
      
      if (capturadas.white.length > 0) {
        const piezasBlancas = capturadas.white
          .map(p => simbolos[p.type]?.white || p.type)
          .join(' ');
        console.log(`   Blancas perdidas: ${piezasBlancas}`);
      }
      
      if (capturadas.black.length > 0) {
        const piezasNegras = capturadas.black
          .map(p => simbolos[p.type]?.black || p.type)
          .join(' ');
        console.log(`   Negras perdidas: ${piezasNegras}`);
      }
    }
  }
  
  private mostrarMovimientosLegales(): void {
    const movimientos = this.game.getLegalMoves();
    
    console.log('\n📋 MOVIMIENTOS LEGALES:\n');
    
    // Agrupar por pieza
    const porPieza = new Map<string, GeneratedMove[]>();
    for (const mov of movimientos) {
      const pieza = mov.notation.charAt(0);
      if (!porPieza.has(pieza)) {
        porPieza.set(pieza, []);
      }
      porPieza.get(pieza)!.push(mov);
    }
    
    // Mostrar agrupados
    const simbolos: Record<string, string> = {
      'P': '♟ Peones',
      'N': '♞ Caballos',
      'B': '♝ Alfiles',
      'R': '♜ Torres',
      'Q': '♛ Dama',
      'K': '♚ Rey'
    };
    
    for (const [pieza, movs] of porPieza) {
      const nombre = simbolos[pieza] || pieza;
      const notaciones = movs.map(m => m.notation).join(', ');
      console.log(`   ${nombre}: ${notaciones}`);
    }
    
    console.log(`\n   Total: ${movimientos.length} movimientos`);
  }
  
  private async seleccionarMovimiento(): Promise<GeneratedMove | null> {
    const movimientos = this.game.getLegalMoves();
    
    console.log('\n' + '─'.repeat(60));
    console.log('COMANDOS:');
    console.log('   [movimiento] - Ej: Pe2-e4, Ng1-f3, O-O (enroque)');
    console.log('   "list" o "l" - Ver todos los movimientos legales');
    console.log('   "eval" o "e" - Ver evaluación detallada');
    console.log('   "hint" o "h" - Obtener sugerencia');
    console.log('   "fen"        - Ver posición FEN');
    console.log('   "resign" o "r" - Rendirse');
    console.log('   "quit" o "q" - Salir del juego');
    console.log('─'.repeat(60));
    
    while (true) {
      const entrada = await pregunta('\n➤ Tu movimiento: ');
      const cmd = entrada.toLowerCase();
      
      // Comandos especiales
      if (cmd === 'list' || cmd === 'l') {
        this.mostrarMovimientosLegales();
        continue;
      }
      
      if (cmd === 'eval' || cmd === 'e') {
        const eval_ = this.analyzer.evaluatePosition();
        console.log('\n📊 EVALUACIÓN DETALLADA:');
        console.log(`   Score: ${formatScore(Math.round(eval_.score))}`);
        console.log(`   Evaluación: ${eval_.evaluation}`);
        console.log(`   Favorecido: ${eval_.favoredSide}`);
        console.log(`   Material: ${eval_.breakdown.material}`);
        console.log(`   Posición: ${eval_.breakdown.position}`);
        console.log(`   Movilidad: ${eval_.breakdown.mobility}`);
        console.log(`   Seguridad del Rey: ${eval_.breakdown.kingSafety}`);
        console.log(`   Estructura de peones: ${eval_.breakdown.pawnStructure}`);
        continue;
      }
      
      if (cmd === 'hint' || cmd === 'h') {
        if (this.ia) {
          console.log('\n💡 Calculando sugerencia...');
          const resultado = this.ia.findBestMove();
          if (resultado.bestMove) {
            console.log(`   Sugerencia: ${resultado.bestMove.notation}`);
            console.log(`   Evaluación: ${formatScore(Math.round(resultado.evaluation))}`);
          }
        } else {
          // Crear IA temporal para sugerencia
          const iaTemp = createAIWithDifficulty(this.game, AIDifficulty.MEDIUM);
          console.log('\n💡 Calculando sugerencia...');
          const resultado = iaTemp.findBestMove();
          if (resultado.bestMove) {
            console.log(`   Sugerencia: ${resultado.bestMove.notation}`);
          }
        }
        continue;
      }
      
      if (cmd === 'fen') {
        console.log(`\n📄 FEN: ${this.game.exportToFEN()}`);
        continue;
      }
      
      if (cmd === 'resign' || cmd === 'r') {
        const confirmar = await pregunta('¿Seguro que quieres rendirte? (s/n): ');
        if (confirmar.toLowerCase() === 's') {
          return null; // Indica rendición
        }
        continue;
      }
      
      if (cmd === 'quit' || cmd === 'q') {
        console.log('\n👋 ¡Gracias por jugar!\n');
        process.exit(0);
      }
      
      // Buscar movimiento
      const movimiento = movimientos.find(m => 
        m.notation.toLowerCase() === entrada.toLowerCase() ||
        m.notation.toLowerCase().replace(/-/g, '') === entrada.toLowerCase().replace(/-/g, '') ||
        // Permitir notación simplificada
        m.notation.toLowerCase().endsWith(entrada.toLowerCase())
      );
      
      if (movimiento) {
        return movimiento;
      }
      
      console.log('❌ Movimiento no válido. Escribe "list" para ver los movimientos legales.');
    }
  }
  
  private async turnoIA(): Promise<GeneratedMove | null> {
    if (!this.ia) return null;
    
    console.log('\n🤖 La IA está pensando...');
    
    const inicio = Date.now();
    const resultado = this.ia.findBestMove();
    const tiempo = Date.now() - inicio;
    
    if (resultado.bestMove) {
      console.log(`   Movimiento: ${resultado.bestMove.notation}`);
      console.log(`   Evaluación: ${formatScore(Math.round(resultado.evaluation))}`);
      console.log(`   Nodos evaluados: ${resultado.nodesEvaluated.toLocaleString()}`);
      console.log(`   Tiempo: ${tiempo}ms`);
      
      await new Promise(resolve => setTimeout(resolve, 500)); // Pausa dramática
      return resultado.bestMove;
    }
    
    return null;
  }
  
  async jugar(): Promise<void> {
    // Iniciar reloj si existe
    if (this.reloj) {
      this.reloj.start(Color.WHITE);
    }
    
    // Si la IA juega con blancas, empieza ella
    if (this.config.tipoOponente === 'ia' && this.config.colorJugador === Color.BLACK) {
      this.mostrarTablero();
      const movIA = await this.turnoIA();
      if (movIA) {
        this.game.makeMove(movIA);
        this.historial.push(movIA.notation);
        if (this.reloj) this.reloj.switchTurn();
      }
    }
    
    // Bucle principal
    while (true) {
      this.mostrarTablero();
      
      // Verificar fin de partida
      const gameState = this.game.getGameState();
      const isGameOver = gameState.status !== 'ongoing';
      if (isGameOver) {
        this.mostrarFinPartida(gameState);
        break;
      }
      
      // Verificar tiempo
      if (this.reloj) {
        const estadoReloj = this.reloj.getState();
        if (estadoReloj.gameOverByTime) {
          const ganador = estadoReloj.winnerByTime === Color.WHITE ? 'BLANCAS' : 'NEGRAS';
          console.log(`\n⏱️  ¡TIEMPO AGOTADO! Ganan las ${ganador}`);
          break;
        }
      }
      
      let movimiento: GeneratedMove | null;
      
      if (this.esJugadorHumano()) {
        movimiento = await this.seleccionarMovimiento();
        if (!movimiento) {
          // Rendición
          const ganador = this.getTurnoActual() === Color.WHITE ? 'NEGRAS' : 'BLANCAS';
          console.log(`\n🏳️  Rendición. Ganan las ${ganador}`);
          break;
        }
      } else {
        movimiento = await this.turnoIA();
        if (!movimiento) {
          console.log('\n❌ Error: La IA no pudo encontrar un movimiento');
          break;
        }
      }
      
      // Ejecutar movimiento
      this.game.makeMove(movimiento);
      this.historial.push(movimiento.notation);
      
      // Actualizar analizador
      this.analyzer = new GameAnalyzer(this.game.getBoard());
      
      // Cambiar reloj
      if (this.reloj) {
        this.reloj.switchTurn();
      }
    }
    
    // Detener reloj
    if (this.reloj) {
      this.reloj.stop();
    }
  }
  
  private mostrarFinPartida(gameState: { status: string; currentTurn: Color }): void {
    console.log('\n' + '═'.repeat(60));
    console.log('                      FIN DE LA PARTIDA');
    console.log('═'.repeat(60));
    
    if (gameState.status === 'checkmate') {
      // El ganador es el oponente del turno actual (quien recibió el jaque mate)
      const ganador = gameState.currentTurn === Color.WHITE ? 'NEGRAS' : 'BLANCAS';
      console.log(`\n   🏆 ¡JAQUE MATE! Ganan las ${ganador} 🏆\n`);
    } else if (gameState.status === 'stalemate') {
      console.log('\n   🤝 ¡TABLAS POR AHOGADO! 🤝\n');
    } else if (gameState.status === 'draw') {
      console.log('\n   🤝 ¡TABLAS! 🤝\n');
    } else {
      console.log(`\n   Estado: ${gameState.status}\n`);
    }
    
    console.log(`\n   Movimientos totales: ${this.historial.length}`);
    console.log(`   FEN final: ${this.game.exportToFEN()}`);
    
    // PGN
    console.log('\n📄 PGN:');
    console.log(this.game.export('pgn', {
      event: 'Partida Interactiva',
      site: 'Quantum Chess Console',
      date: new Date().toISOString().split('T')[0],
      white: this.config.tipoOponente === 'ia' && this.config.colorJugador === Color.BLACK ? 'IA' : 'Jugador',
      black: this.config.tipoOponente === 'ia' && this.config.colorJugador === Color.WHITE ? 'IA' : 'Jugador'
    }));
  }
}

// ============================================
// MENÚ PRINCIPAL
// ============================================

async function menuPrincipal(): Promise<void> {
  while (true) {
    limpiarPantalla();
    mostrarTitulo();
    
    console.log('═══════════════════════════════════════════════════════════');
    console.log('                       MENÚ PRINCIPAL');
    console.log('═══════════════════════════════════════════════════════════\n');
    
    console.log('   1. 🎮 Nueva Partida');
    console.log('   2. ⚡ Partida Rápida (Clásico vs IA Media)');
    console.log('   3. 🔮 Partida Cuántica Rápida');
    console.log('   4. 📖 Instrucciones');
    console.log('   5. 🚪 Salir');
    console.log('');
    
    const opcion = await pregunta('Selecciona una opción (1-5): ');
    
    switch (opcion) {
      case '1': {
        const config = await configurarPartida();
        const game = crearJuego(config);
        const partida = new PartidaInteractiva(game, config);
        await partida.jugar();
        await pregunta('\nPresiona Enter para continuar...');
        break;
      }
      
      case '2': {
        // Partida rápida clásica
        const config: ConfiguracionPartida = {
          modoJuego: 'clasico',
          tipoOponente: 'ia',
          dificultadIA: AIDifficulty.MEDIUM,
          controlTiempo: null,
          colorJugador: Color.WHITE
        };
        const game = createClassicalGame();
        const partida = new PartidaInteractiva(game, config);
        await partida.jugar();
        await pregunta('\nPresiona Enter para continuar...');
        break;
      }
      
      case '3': {
        // Partida rápida cuántica
        const config: ConfiguracionPartida = {
          modoJuego: 'cuantico-avanzado',
          tipoOponente: 'ia',
          dificultadIA: AIDifficulty.MEDIUM,
          controlTiempo: null,
          colorJugador: Color.WHITE
        };
        const game = createAdvancedGame();
        const partida = new PartidaInteractiva(game, config);
        await partida.jugar();
        await pregunta('\nPresiona Enter para continuar...');
        break;
      }
      
      case '4': {
        limpiarPantalla();
        console.log(`
╔══════════════════════════════════════════════════════════╗
║                      INSTRUCCIONES                       ║
╚══════════════════════════════════════════════════════════╝

📋 NOTACIÓN DE MOVIMIENTOS:

   Los movimientos se escriben como: [Pieza][origen]-[destino]
   
   Ejemplos:
   • Pe2-e4  → Peón de e2 a e4
   • Ng1-f3  → Caballo de g1 a f3
   • Bf1-c4  → Alfil de f1 a c4
   • O-O     → Enroque corto
   • O-O-O   → Enroque largo

📋 COMANDOS DURANTE LA PARTIDA:

   • list / l  → Ver todos los movimientos legales
   • eval / e  → Ver evaluación de la posición
   • hint / h  → Obtener sugerencia de movimiento
   • fen       → Ver posición en formato FEN
   • resign / r → Rendirse
   • quit / q  → Salir del juego

🔮 MODOS CUÁNTICOS:

   • Clásico: Ajedrez tradicional sin mecánicas cuánticas
   • Cuántico Básico: Permite SPLIT (dividir piezas)
   • Cuántico Avanzado: Añade ENTANGLE (entrelazar piezas)
   • Cuántico Experto: Todas las mecánicas cuánticas

⏱️  CONTROLES DE TIEMPO:

   • Bullet: 1-2 minutos
   • Blitz: 3-5 minutos
   • Rápidas: 10-15 minutos
   • Clásicas: 30+ minutos
        `);
        await pregunta('\nPresiona Enter para volver al menú...');
        break;
      }
      
      case '5':
        console.log('\n👋 ¡Hasta pronto!\n');
        rl.close();
        process.exit(0);
        break;
      
      default:
        console.log('\n❌ Opción no válida');
        await new Promise(resolve => setTimeout(resolve, 1000));
    }
  }
}

// ============================================
// INICIO
// ============================================

menuPrincipal().catch(err => {
  console.error('Error:', err);
  rl.close();
  process.exit(1);
});
