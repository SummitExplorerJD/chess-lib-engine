/**
 * ============================================
 * EJEMPLO 13: JUEGO INTERACTIVO POR CONSOLA
 * ============================================
 * 
 * Un juego completo de ajedrez cuántico interactivo
 * donde puedes configurar todos los parámetros y
 * jugar contra la IA o contra otro jugador.
 * 
 * NUEVAS FUNCIONALIDADES:
 * - Análisis táctico (clavadas, tenedores, etc.)
 * - Evaluación posicional avanzada
 * - Heatmaps del tablero
 * - Sugerencias con MCTS
 * - Variantes de ajedrez (Chess960, etc.)
 * - Modo puzzle
 * 
 * Ejecutar: npx ts-node ejemplos/13-juego-interactivo.ts
 */

import * as readline from 'readline';
import * as fs from 'fs';
import * as path from 'path';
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
  formatScore,
  
  // Serialización
  GameSerializer,
  importGameFromFEN,
  importGameFromJSON,
  PGNSerializer,
  
  // Nuevas funcionalidades
  TacticalAnalyzer,
  PositionalEvaluator,
  HeatmapGenerator,
  HeatmapRenderer,
  MonteCarloTreeSearch,
  Chess960,
  VariantType,
  VariantManager,
  PuzzleManager,
  PuzzleTheme,
  PuzzleDifficulty,
  DIFFICULTY_RANGES,
  OnlinePuzzleManager,
  LichessPuzzleAPI,
  QuantumBoard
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
  modoJuego: 'clasico' | 'cuantico-basico' | 'cuantico-avanzado' | 'cuantico-experto' | 'chess960' | 'chess960-cuantico-basico' | 'chess960-cuantico-avanzado' | 'chess960-cuantico-experto';
  tipoOponente: 'humano' | 'ia';
  dificultadIA?: AIDifficulty;
  controlTiempo: TimeControlConfig | null;
  colorJugador: Color;
  chess960Position?: number;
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
  console.log('   5. Chess960 (Fischer Random)');
  console.log('   6. Chess960 + Cuántico Básico');
  console.log('   7. Chess960 + Cuántico Avanzado');
  console.log('   8. Chess960 + Cuántico Experto');
  console.log('');
  
  let modoJuego: ConfiguracionPartida['modoJuego'] = 'clasico';
  let chess960Position: number | undefined;
  const opcionModo = await pregunta('Selecciona modo (1-8) [1]: ');
  
  // Función auxiliar para configurar posición Chess960
  const configurarChess960 = async () => {
    const posInput = await pregunta('Número de posición (0-959) o Enter para aleatorio: ');
    chess960Position = posInput ? parseInt(posInput) : undefined;
    if (chess960Position !== undefined && (chess960Position < 0 || chess960Position > 959)) {
      chess960Position = undefined;
    }
  };
  
  switch (opcionModo) {
    case '2': modoJuego = 'cuantico-basico'; break;
    case '3': modoJuego = 'cuantico-avanzado'; break;
    case '4': modoJuego = 'cuantico-experto'; break;
    case '5': 
      modoJuego = 'chess960';
      await configurarChess960();
      break;
    case '6':
      modoJuego = 'chess960-cuantico-basico';
      await configurarChess960();
      break;
    case '7':
      modoJuego = 'chess960-cuantico-avanzado';
      await configurarChess960();
      break;
    case '8':
      modoJuego = 'chess960-cuantico-experto';
      await configurarChess960();
      break;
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
    colorJugador,
    chess960Position
  };
}

// ============================================
// CREAR JUEGO SEGÚN CONFIGURACIÓN
// ============================================

function crearJuego(config: ConfiguracionPartida): QuantumChessEngine {
  // Función auxiliar para configurar Chess960
  const setupChess960 = (game: QuantumChessEngine): QuantumChessEngine => {
    const board = game.getBoard();
    const position = config.chess960Position !== undefined 
      ? Chess960.generatePosition(config.chess960Position)
      : Chess960.generateRandomPosition();
    Chess960.setupBoard(board, position);
    console.log(`\n🎲 Chess960 Posición #${position.positionNumber}`);
    console.log(`   Piezas: ${position.pieces.join(' ')}\n`);
    return game;
  };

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
    case 'chess960': {
      // Crear partida clásica y configurar Chess960
      return setupChess960(createClassicalGame());
    }
    case 'chess960-cuantico-basico': {
      // Chess960 con mecánicas cuánticas básicas (solo SPLIT)
      const game = createGame({
        allowSplit: true,
        allowEntangle: false,
        allowMeasure: false,
        maxSuperpositions: 2,
        maxEntanglements: 0
      });
      console.log('🌀 Modo: Chess960 + Cuántico Básico (SPLIT habilitado)\n');
      return setupChess960(game);
    }
    case 'chess960-cuantico-avanzado': {
      // Chess960 con mecánicas cuánticas avanzadas (SPLIT + ENTANGLE)
      const game = createAdvancedGame();
      console.log('🌀 Modo: Chess960 + Cuántico Avanzado (SPLIT + ENTANGLE)\n');
      return setupChess960(game);
    }
    case 'chess960-cuantico-experto': {
      // Chess960 con todas las mecánicas cuánticas
      const game = createExpertGame();
      console.log('🌀 Modo: Chess960 + Cuántico Experto (Todas las mecánicas)\n');
      return setupChess960(game);
    }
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
  private tacticalAnalyzer: TacticalAnalyzer;
  private positionalEvaluator: PositionalEvaluator;
  private heatmapGenerator: HeatmapGenerator;
  private heatmapRenderer: HeatmapRenderer;
  private mcts: MonteCarloTreeSearch;
  private historial: string[] = [];
  private numeroMovimiento: number = 1;
  
  constructor(game: QuantumChessEngine, config: ConfiguracionPartida) {
    this.game = game;
    this.config = config;
    this.analyzer = new GameAnalyzer(game.getBoard());
    this.tacticalAnalyzer = new TacticalAnalyzer(game.getBoard());
    this.positionalEvaluator = new PositionalEvaluator(game.getBoard());
    this.heatmapGenerator = new HeatmapGenerator();
    this.heatmapRenderer = new HeatmapRenderer({ showValues: true });
    this.mcts = new MonteCarloTreeSearch({ maxIterations: 500, maxTime: 2000 });
    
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
    console.log('   "tactics" o "t" - Ver análisis táctico');
    console.log('   "positional" o "p" - Ver evaluación posicional');
    console.log('   "heatmap" o "hm" - Ver heatmap de control');
    console.log('   "mcts" o "m" - Sugerencia con MCTS');
    console.log('   "fen"        - Ver posición FEN');
    console.log('   "save" o "s" - Guardar partida');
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
      
      if (cmd === 'tactics' || cmd === 't') {
        console.log('\n🔍 ANÁLISIS TÁCTICO:');
        const analysis = this.tacticalAnalyzer.analyze(this.getTurnoActual());
        console.log(`   Score táctico: ${analysis.score.toFixed(2)}`);
        
        if (analysis.tactics.length > 0) {
          console.log('\n   Tácticas encontradas:');
          for (const tactic of analysis.tactics.slice(0, 5)) {
            console.log(`   • ${tactic.type}: ${tactic.description}`);
            console.log(`     Valor: ${tactic.value}, Atacante: ${tactic.attacker}`);
          }
        } else {
          console.log('   No se encontraron tácticas activas');
        }
        
        if (analysis.threats.length > 0) {
          console.log('\n   Amenazas:');
          for (const threat of analysis.threats.slice(0, 3)) {
            console.log(`   ⚠️ ${threat}`);
          }
        }
        
        if (analysis.hangingPieces.length > 0) {
          console.log('\n   Piezas colgadas:');
          for (const piece of analysis.hangingPieces) {
            console.log(`   🎯 ${piece}`);
          }
        }
        continue;
      }
      
      if (cmd === 'positional' || cmd === 'p') {
        console.log('\n📊 EVALUACIÓN POSICIONAL:');
        const posEval = this.positionalEvaluator.evaluate(this.getTurnoActual());
        console.log(`   Score total: ${posEval.total.toFixed(2)}`);
        console.log(`   Material: ${posEval.material.toFixed(2)}`);
        console.log(`   Control del centro: ${posEval.centerControl.toFixed(2)}`);
        console.log(`   Coordinación: ${posEval.coordination.toFixed(2)}`);
        console.log(`   Seguridad del rey: ${posEval.kingSafety.toFixed(2)}`);
        console.log(`   Estructura de peones: ${posEval.pawnStructure.toFixed(2)}`);
        console.log(`   Actividad de piezas: ${posEval.pieceActivity.toFixed(2)}`);
        console.log(`   Espacio: ${posEval.space.toFixed(2)}`);
        continue;
      }
      
      if (cmd === 'heatmap' || cmd === 'hm') {
        console.log('\n🗺️ HEATMAP DE CONTROL:');
        const heatmap = this.heatmapGenerator.generateControlHeatmap(this.game, 'both');
        const ascii = this.heatmapRenderer.renderToASCII(heatmap);
        console.log(ascii);
        console.log('   (Valores positivos = control blancas, negativos = control negras)');
        continue;
      }
      
      if (cmd === 'mcts' || cmd === 'm') {
        console.log('\n🎲 Calculando con MCTS...');
        const resultado = this.mcts.findBestMove(this.game);
        if (resultado.bestMove) {
          console.log(`   Mejor movimiento: ${resultado.bestMove.notation}`);
          console.log(`   Win rate: ${(resultado.winRate * 100).toFixed(1)}%`);
          console.log(`   Simulaciones: ${resultado.totalSimulations}`);
          console.log(`   Confianza: ${(resultado.confidence * 100).toFixed(1)}%`);
          if (resultado.principalVariation.length > 0) {
            const pv = resultado.principalVariation.slice(0, 5).map(m => m.notation).join(' ');
            console.log(`   Variación principal: ${pv}`);
          }
        }
        continue;
      }
      
      if (cmd === 'fen') {
        console.log(`\n📄 FEN: ${this.game.exportToFEN()}`);
        continue;
      }
      
      if (cmd === 'save' || cmd === 's') {
        console.log('\n💾 GUARDAR PARTIDA:');
        console.log('   1. PGN');
        console.log('   2. FEN');
        console.log('   3. JSON');
        console.log('   4. Cancelar');
        const opGuardar = await pregunta('Formato (1-4): ');
        
        if (opGuardar === '4') continue;
        
        const nombreArchivo = await pregunta('Nombre del archivo (sin extensión) [partida]: ') || 'partida';
        const metadata = {
          event: 'Partida Interactiva',
          site: 'Quantum Chess Console',
          date: new Date().toISOString().split('T')[0],
          white: this.config.tipoOponente === 'ia' && this.config.colorJugador === Color.BLACK ? 'IA' : 'Jugador',
          black: this.config.tipoOponente === 'ia' && this.config.colorJugador === Color.WHITE ? 'IA' : 'Jugador'
        };
        
        try {
          let contenido: string;
          let extension: string;
          
          switch (opGuardar) {
            case '1':
              contenido = this.game.export('pgn', metadata);
              extension = 'pgn';
              break;
            case '2':
              contenido = this.game.exportToFEN();
              extension = 'fen';
              break;
            case '3':
              contenido = this.game.export('json', metadata);
              extension = 'chess.json';
              break;
            default:
              continue;
          }
          
          // Crear carpeta exports si no existe
          const exportDir = path.join(process.cwd(), 'exports');
          if (!fs.existsSync(exportDir)) {
            fs.mkdirSync(exportDir, { recursive: true });
          }
          const rutaArchivo = path.join(exportDir, `${nombreArchivo}.${extension}`);
          fs.writeFileSync(rutaArchivo, contenido, 'utf-8');
          console.log(`✅ Guardado en: ${rutaArchivo}`);
        } catch (err) {
          console.log(`❌ Error al guardar: ${err}`);
        }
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
      
      // Verificar fin de partida (solo checkmate, stalemate o draw - no check)
      const gameState = this.game.getGameState();
      const isGameOver = gameState.status === 'checkmate' || 
                         gameState.status === 'stalemate' || 
                         gameState.status === 'draw';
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
      
      // Actualizar analizadores
      this.analyzer = new GameAnalyzer(this.game.getBoard());
      this.tacticalAnalyzer = new TacticalAnalyzer(this.game.getBoard());
      this.positionalEvaluator = new PositionalEvaluator(this.game.getBoard());
      
      // Cambiar reloj
      if (this.reloj) {
        this.reloj.switchTurn();
      }
    }
    
    // Detener reloj
    if (this.reloj) {
      this.reloj.stop();
    }
    
    // Guardar referencia a la última partida
    ultimaPartida = this.game;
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
    console.log('   4. 🎲 Partida Chess960');
    console.log('   5. 🧩 Modo Puzzle');
    console.log('   6. 📥 Importar Partida');
    console.log('   7. 📤 Exportar Última Partida');
    console.log('   8. 📖 Instrucciones');
    console.log('   9. 🚪 Salir');
    console.log('');
    
    const opcion = await pregunta('Selecciona una opción (1-9): ');
    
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
        // Partida Chess960
        const position = Chess960.generateRandomPosition();
        console.log(`\n🎲 Chess960 Posición #${position.positionNumber}`);
        console.log(`   Piezas: ${position.pieces.join(' ')}`);
        const config: ConfiguracionPartida = {
          modoJuego: 'chess960',
          tipoOponente: 'ia',
          dificultadIA: AIDifficulty.MEDIUM,
          controlTiempo: null,
          colorJugador: Color.WHITE,
          chess960Position: position.positionNumber
        };
        const game = crearJuego(config);
        const partida = new PartidaInteractiva(game, config);
        await partida.jugar();
        await pregunta('\nPresiona Enter para continuar...');
        break;
      }
      
      case '5': {
        // Modo Puzzle
        await modoPuzzle();
        break;
      }
      
      case '6': {
        // Importar Partida
        await importarPartida();
        break;
      }
      
      case '7': {
        // Exportar Última Partida
        await exportarPartida();
        break;
      }
      
      case '8': {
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
   • tactics / t → Ver análisis táctico
   • positional / p → Ver evaluación posicional
   • heatmap / hm → Ver heatmap de control
   • mcts / m → Sugerencia con Monte Carlo
   • fen       → Ver posición en formato FEN
   • save      → Guardar partida actual
   • resign / r → Rendirse
   • quit / q  → Salir del juego

🔮 MODOS DE JUEGO:

   • Clásico: Ajedrez tradicional sin mecánicas cuánticas
   • Cuántico Básico: Permite SPLIT (dividir piezas)
   • Cuántico Avanzado: Añade ENTANGLE (entrelazar piezas)
   • Cuántico Experto: Todas las mecánicas cuánticas
   • Chess960: Fischer Random con posición aleatoria

📁 IMPORTAR/EXPORTAR:

   Formatos soportados:
   • FEN - Posición del tablero
   • PGN - Partida estándar
   • QPGN - Partida cuántica
   • JSON - Estado completo

🧩 MODO PUZZLE:

   Resuelve problemas tácticos de diferentes temas:
   • Jaque Mate, Tenedor, Clavada, Ataque doble
   • Descubierta, Rayos-X, Deflexión, Atracción

⏱️  CONTROLES DE TIEMPO:

   • Bullet: 1-2 minutos
   • Blitz: 3-5 minutos
   • Rápidas: 10-15 minutos
   • Clásicas: 30+ minutos
        `);
        await pregunta('\nPresiona Enter para volver al menú...');
        break;
      }
      
      case '9':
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
// VARIABLE GLOBAL PARA ÚLTIMA PARTIDA
// ============================================

let ultimaPartida: QuantumChessEngine | null = null;

// ============================================
// IMPORTAR PARTIDA
// ============================================

async function importarPartida(): Promise<void> {
  limpiarPantalla();
  console.log(`
╔══════════════════════════════════════════════════════════╗
║                  📥 IMPORTAR PARTIDA                     ║
╚══════════════════════════════════════════════════════════╝
  `);

  console.log('Opciones de importación:');
  console.log('   1. Desde archivo');
  console.log('   2. Pegar FEN');
  console.log('   3. Pegar PGN');
  console.log('   4. Volver');
  console.log('');
  
  const opcion = await pregunta('Selecciona opción (1-4): ');
  
  switch (opcion) {
    case '1': {
      // Importar desde archivo
      const rutaArchivo = await pregunta('\nRuta del archivo: ');
      
      if (!rutaArchivo) {
        console.log('❌ Ruta vacía');
        break;
      }
      
      try {
        const rutaAbsoluta = path.resolve(rutaArchivo);
        
        if (!fs.existsSync(rutaAbsoluta)) {
          console.log(`❌ El archivo no existe: ${rutaAbsoluta}`);
          break;
        }
        
        const contenido = fs.readFileSync(rutaAbsoluta, 'utf-8');
        const formato = GameSerializer.detectFormat(contenido);
        
        if (!formato) {
          console.log('❌ No se pudo detectar el formato del archivo');
          break;
        }
        
        console.log(`\n📄 Formato detectado: ${formato.toUpperCase()}`);
        
        let game: QuantumChessEngine;
        
        if (formato === 'fen') {
          game = importGameFromFEN(contenido.trim());
          console.log('\n✅ Posición FEN importada:');
        } else if (formato === 'json') {
          game = createClassicalGame();
          game.importFromJSON(contenido);
          console.log('\n✅ Partida JSON importada:');
        } else if (formato === 'pgn' || formato === 'qpgn') {
          // Parsear PGN y recrear movimientos
          const pgnData = PGNSerializer.parse(contenido);
          game = createClassicalGame();
          
          console.log(`\n📝 Metadatos:`);
          console.log(`   Evento: ${pgnData.metadata.event || 'N/A'}`);
          console.log(`   Blancas: ${pgnData.metadata.white || 'N/A'}`);
          console.log(`   Negras: ${pgnData.metadata.black || 'N/A'}`);
          console.log(`   Resultado: ${pgnData.result}`);
          console.log(`   Movimientos: ${pgnData.moves.length}`);
          
          // Intentar reproducir movimientos
          let movimientosReproducidos = 0;
          for (const movPGN of pgnData.moves) {
            const movimientos = game.getLegalMoves();
            // Buscar movimiento que coincida
            const mov = movimientos.find(m => 
              m.notation === movPGN || 
              m.notation.replace(/-/g, '') === movPGN.replace(/-/g, '')
            );
            if (mov) {
              game.makeMove(mov);
              movimientosReproducidos++;
            } else {
              console.log(`   ⚠️ No se pudo reproducir: ${movPGN}`);
              break;
            }
          }
          console.log(`\n✅ Reproducidos ${movimientosReproducidos}/${pgnData.moves.length} movimientos:`);
        } else {
          console.log('❌ Formato no soportado');
          break;
        }
        
        console.log(game.printBoard());
        console.log(`\nFEN actual: ${game.exportToFEN()}`);
        
        // Preguntar si continuar jugando
        const continuar = await pregunta('\n¿Continuar jugando desde esta posición? (s/n): ');
        if (continuar.toLowerCase() === 's') {
          ultimaPartida = game;
          const config: ConfiguracionPartida = {
            modoJuego: 'clasico',
            tipoOponente: 'humano',
            controlTiempo: null,
            colorJugador: game.getGameState().currentTurn
          };
          const partida = new PartidaInteractiva(game, config);
          await partida.jugar();
        }
      } catch (err) {
        console.log(`❌ Error al importar: ${err}`);
      }
      break;
    }
    
    case '2': {
      // Importar FEN
      console.log('\n📝 Pega el FEN (posición del tablero):');
      const fen = await pregunta('FEN: ');
      
      if (!fen) {
        console.log('❌ FEN vacío');
        break;
      }
      
      try {
        const game = importGameFromFEN(fen.trim());
        console.log('\n✅ Posición importada:');
        console.log(game.printBoard());
        
        const continuar = await pregunta('\n¿Continuar jugando? (s/n): ');
        if (continuar.toLowerCase() === 's') {
          ultimaPartida = game;
          const config: ConfiguracionPartida = {
            modoJuego: 'clasico',
            tipoOponente: 'humano',
            controlTiempo: null,
            colorJugador: game.getGameState().currentTurn
          };
          const partida = new PartidaInteractiva(game, config);
          await partida.jugar();
        }
      } catch (err) {
        console.log(`❌ FEN inválido: ${err}`);
      }
      break;
    }
    
    case '3': {
      // Importar PGN
      console.log('\n📝 Pega el PGN (termina con línea vacía):');
      let pgn = '';
      let linea = await pregunta('');
      while (linea !== '') {
        pgn += linea + '\n';
        linea = await pregunta('');
      }
      
      if (!pgn.trim()) {
        console.log('❌ PGN vacío');
        break;
      }
      
      try {
        const pgnData = PGNSerializer.parse(pgn);
        const game = createClassicalGame();
        
        console.log(`\n📝 Metadatos:`);
        console.log(`   Evento: ${pgnData.metadata.event || 'N/A'}`);
        console.log(`   Blancas: ${pgnData.metadata.white || 'N/A'}`);
        console.log(`   Negras: ${pgnData.metadata.black || 'N/A'}`);
        console.log(`   Movimientos: ${pgnData.moves.length}`);
        
        // Reproducir movimientos
        for (const movPGN of pgnData.moves) {
          const movimientos = game.getLegalMoves();
          const mov = movimientos.find(m => 
            m.notation === movPGN || 
            m.notation.replace(/-/g, '') === movPGN.replace(/-/g, '')
          );
          if (mov) {
            game.makeMove(mov);
          }
        }
        
        console.log('\n✅ Partida importada:');
        console.log(game.printBoard());
        
        const continuar = await pregunta('\n¿Continuar jugando? (s/n): ');
        if (continuar.toLowerCase() === 's') {
          ultimaPartida = game;
          const config: ConfiguracionPartida = {
            modoJuego: 'clasico',
            tipoOponente: 'humano',
            controlTiempo: null,
            colorJugador: game.getGameState().currentTurn
          };
          const partida = new PartidaInteractiva(game, config);
          await partida.jugar();
        }
      } catch (err) {
        console.log(`❌ PGN inválido: ${err}`);
      }
      break;
    }
    
    case '4':
    default:
      return;
  }
  
  await pregunta('\nPresiona Enter para continuar...');
}

// ============================================
// EXPORTAR PARTIDA
// ============================================

async function exportarPartida(): Promise<void> {
  limpiarPantalla();
  console.log(`
╔══════════════════════════════════════════════════════════╗
║                  📤 EXPORTAR PARTIDA                     ║
╚══════════════════════════════════════════════════════════╝
  `);

  if (!ultimaPartida) {
    console.log('❌ No hay ninguna partida para exportar.');
    console.log('   Primero juega una partida desde el menú principal.');
    await pregunta('\nPresiona Enter para continuar...');
    return;
  }

  console.log('Formato de exportación:');
  console.log('   1. FEN (solo posición actual)');
  console.log('   2. PGN (partida estándar)');
  console.log('   3. QPGN (partida cuántica)');
  console.log('   4. JSON (estado completo)');
  console.log('   5. Todos los formatos');
  console.log('   6. Volver');
  console.log('');
  
  const opcion = await pregunta('Selecciona formato (1-6): ');
  
  const metadata = {
    event: 'Partida Interactiva',
    site: 'Quantum Chess Console',
    date: new Date().toISOString().split('T')[0],
    white: 'Jugador',
    black: 'Oponente'
  };

  const exportarFormato = async (formato: 'fen' | 'pgn' | 'qpgn' | 'json', extension: string) => {
    const contenido = ultimaPartida!.export(formato, metadata);
    
    console.log(`\n📄 ${formato.toUpperCase()}:`);
    console.log('─'.repeat(50));
    console.log(contenido);
    console.log('─'.repeat(50));
    
    const guardar = await pregunta(`\n¿Guardar en archivo? (s/n): `);
    if (guardar.toLowerCase() === 's') {
      const nombreArchivo = await pregunta(`Nombre del archivo (sin extensión) [partida]: `) || 'partida';
      // Usar .chess.json para el formato JSON
      const ext = formato === 'json' ? 'chess.json' : extension;
      
      // Crear carpeta exports si no existe
      const exportDir = path.join(process.cwd(), 'exports');
      if (!fs.existsSync(exportDir)) {
        fs.mkdirSync(exportDir, { recursive: true });
      }
      const rutaArchivo = path.join(exportDir, `${nombreArchivo}.${ext}`);
      
      try {
        fs.writeFileSync(rutaArchivo, contenido, 'utf-8');
        console.log(`✅ Guardado en: ${rutaArchivo}`);
      } catch (err) {
        console.log(`❌ Error al guardar: ${err}`);
      }
    }
  };

  switch (opcion) {
    case '1':
      await exportarFormato('fen', 'fen');
      break;
    
    case '2':
      await exportarFormato('pgn', 'pgn');
      break;
    
    case '3':
      await exportarFormato('qpgn', 'qpgn');
      break;
    
    case '4':
      await exportarFormato('json', 'json');
      break;
    
    case '5': {
      // Exportar todos
      const nombreBase = await pregunta('Nombre base para archivos [partida]: ') || 'partida';
      
      const formatos: Array<{ formato: 'fen' | 'pgn' | 'qpgn' | 'json'; ext: string }> = [
        { formato: 'fen', ext: 'fen' },
        { formato: 'pgn', ext: 'pgn' },
        { formato: 'qpgn', ext: 'qpgn' },
        { formato: 'json', ext: 'chess.json' }
      ];
      
      console.log('\n📁 Exportando todos los formatos...\n');
      
      // Crear carpeta exports si no existe
      const exportDir = path.join(process.cwd(), 'exports');
      if (!fs.existsSync(exportDir)) {
        fs.mkdirSync(exportDir, { recursive: true });
      }
      
      for (const { formato, ext } of formatos) {
        const contenido = ultimaPartida!.export(formato, metadata);
        const rutaArchivo = path.join(exportDir, `${nombreBase}.${ext}`);
        
        try {
          fs.writeFileSync(rutaArchivo, contenido, 'utf-8');
          console.log(`   ✅ ${formato.toUpperCase()}: ${rutaArchivo}`);
        } catch (err) {
          console.log(`   ❌ ${formato.toUpperCase()}: Error - ${err}`);
        }
      }
      break;
    }
    
    case '6':
    default:
      return;
  }
  
  await pregunta('\nPresiona Enter para continuar...');
}

// ============================================
// MODO PUZZLE
// ============================================

async function modoPuzzle(): Promise<void> {
  limpiarPantalla();
  console.log(`
╔══════════════════════════════════════════════════════════╗
║                    🧩 MODO PUZZLE                        ║
╚══════════════════════════════════════════════════════════╝
  `);

  // 0. Seleccionar fuente de puzzles
  console.log('🌐 FUENTE DE PUZZLES:');
  console.log('   1. Puzzles locales (incluidos en el motor)');
  console.log('   2. Puzzle diario de Lichess (requiere internet)');
  console.log('   3. Puzzle por ID de Lichess');
  console.log('');
  
  const opcionFuente = await pregunta('Fuente (1-3) [1]: ');
  
  // Si es puzzle de Lichess
  if (opcionFuente === '2' || opcionFuente === '3') {
    await modoPuzzleLichess(opcionFuente === '3');
    return;
  }

  // 1. Seleccionar dificultad
  console.log('\n📊 NIVEL DE DIFICULTAD:');
  console.log(`   1. ${DIFFICULTY_RANGES[PuzzleDifficulty.EASY].label} (Rating < 1200) - ${DIFFICULTY_RANGES[PuzzleDifficulty.EASY].description}`);
  console.log(`   2. ${DIFFICULTY_RANGES[PuzzleDifficulty.MEDIUM].label} (Rating 1200-1600) - ${DIFFICULTY_RANGES[PuzzleDifficulty.MEDIUM].description}`);
  console.log(`   3. ${DIFFICULTY_RANGES[PuzzleDifficulty.HARD].label} (Rating 1600-2000) - ${DIFFICULTY_RANGES[PuzzleDifficulty.HARD].description}`);
  console.log(`   4. ${DIFFICULTY_RANGES[PuzzleDifficulty.EXPERT].label} (Rating > 2000) - ${DIFFICULTY_RANGES[PuzzleDifficulty.EXPERT].description}`);
  console.log('   5. Adaptativo (basado en tu rating)');
  console.log('');
  
  const opcionDificultad = await pregunta('Dificultad (1-5) [5]: ');
  
  let difficulty: PuzzleDifficulty | null = null;
  switch (opcionDificultad) {
    case '1': difficulty = PuzzleDifficulty.EASY; break;
    case '2': difficulty = PuzzleDifficulty.MEDIUM; break;
    case '3': difficulty = PuzzleDifficulty.HARD; break;
    case '4': difficulty = PuzzleDifficulty.EXPERT; break;
    default: difficulty = null; // Adaptativo
  }
  
  if (difficulty) {
    console.log(`\n✅ Dificultad: ${DIFFICULTY_RANGES[difficulty].label}\n`);
  } else {
    console.log('\n✅ Dificultad: Adaptativa (basada en tu nivel)\n');
  }

  // 2. Seleccionar tema
  console.log('🎯 TEMA DEL PUZZLE:');
  console.log('   1. Mate en 1');
  console.log('   2. Mate en 2');
  console.log('   3. Tenedor');
  console.log('   4. Clavada');
  console.log('   5. Cualquiera');
  console.log('');
  
  const opcionTema = await pregunta('Tema (1-5) [5]: ');
  
  let theme: PuzzleTheme | null = null;
  switch (opcionTema) {
    case '1': theme = PuzzleTheme.MATE_IN_ONE; break;
    case '2': theme = PuzzleTheme.MATE_IN_TWO; break;
    case '3': theme = PuzzleTheme.FORK; break;
    case '4': theme = PuzzleTheme.PIN; break;
    default: theme = null; // Cualquiera
  }
  
  const puzzleManager = new PuzzleManager();
  
  console.log('\n🧩 Buscando puzzle...\n');
  
  try {
    // Obtener puzzle según criterios seleccionados
    let puzzle = null;
    
    if (theme && difficulty) {
      // Filtrar por tema y dificultad
      const puzzles = puzzleManager.getPuzzlesByThemeAndDifficulty(theme, difficulty);
      if (puzzles.length > 0) {
        puzzle = puzzles[Math.floor(Math.random() * puzzles.length)];
      }
    } else if (difficulty) {
      // Solo por dificultad
      puzzle = puzzleManager.getRandomPuzzleByDifficulty(difficulty);
    } else if (theme) {
      // Solo por tema
      const puzzles = puzzleManager.getPuzzlesByTheme(theme);
      if (puzzles.length > 0) {
        puzzle = puzzles[Math.floor(Math.random() * puzzles.length)];
      }
    } else {
      // Adaptativo (basado en rating del jugador)
      puzzle = puzzleManager.getRandomPuzzle();
    }
    
    // Si no encontramos puzzle con los criterios, buscar aleatorio
    if (!puzzle) {
      console.log('⚠️ No se encontró puzzle con esos criterios, buscando uno aleatorio...\n');
      puzzle = puzzleManager.getRandomPuzzle();
    }
    
    if (!puzzle) {
      console.log('No se pudo encontrar un puzzle. Intenta de nuevo.');
      await pregunta('\nPresiona Enter para continuar...');
      return;
    }
    
    await jugarPuzzle(puzzleManager, puzzle, difficulty);
    
  } catch (e) {
    console.log('Error al cargar puzzle:', e);
  }
  
  await pregunta('\nPresiona Enter para continuar...');
}

// ============================================
// MODO PUZZLE LICHESS
// ============================================

async function modoPuzzleLichess(porId: boolean): Promise<void> {
  const onlineManager = new OnlinePuzzleManager();
  const lichessApi = onlineManager.getLichessApi();
  
  console.log('\n🌐 Conectando con Lichess...\n');
  
  try {
    let puzzle = null;
    
    if (porId) {
      const puzzleId = await pregunta('Ingresa el ID del puzzle de Lichess: ');
      if (!puzzleId) {
        console.log('ID no válido.');
        await pregunta('\nPresiona Enter para continuar...');
        return;
      }
      
      console.log(`\n🔍 Buscando puzzle ${puzzleId}...\n`);
      puzzle = await lichessApi.getPuzzleById(puzzleId);
    } else {
      console.log('📅 Obteniendo puzzle diario...\n');
      puzzle = await lichessApi.getDailyPuzzle();
    }
    
    if (!puzzle) {
      console.log('❌ No se pudo obtener el puzzle de Lichess.');
      console.log('   Verifica tu conexión a internet e intenta de nuevo.');
      await pregunta('\nPresiona Enter para continuar...');
      return;
    }
    
    // Agregar puzzle al manager y jugarlo
    onlineManager.addPuzzles([puzzle]);
    await jugarPuzzle(onlineManager, puzzle, null);
    
  } catch (e) {
    console.log('Error al conectar con Lichess:', e);
  }
  
  await pregunta('\nPresiona Enter para continuar...');
}

// ============================================
// JUGAR PUZZLE (función común)
// ============================================

async function jugarPuzzle(
  puzzleManager: PuzzleManager, 
  puzzle: { 
    id: string; 
    fen: string; 
    solution: string[]; 
    themes: PuzzleTheme[]; 
    rating: number; 
    description?: string; 
    toMove: Color; 
    movesToWin: number; 
  },
  difficulty: PuzzleDifficulty | null
): Promise<void> {
  // Mostrar información del puzzle
  const puzzleDifficulty = PuzzleManager.getPuzzleDifficulty(puzzle.rating);
  const diffInfo = DIFFICULTY_RANGES[puzzleDifficulty];
  
  // Detectar si es puzzle de Lichess
  const isLichess = puzzle.id.startsWith('lichess_');
  
  // Iniciar puzzle
  puzzleManager.startPuzzle(puzzle);
  
  console.log('═══════════════════════════════════════════════════════════');
  if (isLichess) {
    console.log(`🌐 Puzzle de Lichess: ${puzzle.id.replace('lichess_', '')}`);
  }
  console.log(`📝 Tema: ${puzzle.themes.join(', ')}`);
  console.log(`⭐ Rating: ${puzzle.rating} (${diffInfo.label})`);
  console.log(`📖 Descripción: ${puzzle.description || 'Sin descripción'}`);
  console.log(`♔ Turno: ${puzzle.toMove === Color.WHITE ? 'Blancas' : 'Negras'}`);
  console.log('═══════════════════════════════════════════════════════════');
  console.log('\n🎯 ¡Encuentra el mejor movimiento!\n');
  
  // Mostrar tablero
  const game = createClassicalGame();
  game.importFromFEN(puzzle.fen);
  console.log(game.printBoard());
  
  // Comandos disponibles
  console.log('Comandos: "hint" = pista, "quit" = rendirse, "stats" = estadísticas\n');
  
  // Intentar resolver
  let intentos = 0;
  const maxIntentos = difficulty === PuzzleDifficulty.EASY ? 5 : 
                      difficulty === PuzzleDifficulty.MEDIUM ? 4 :
                      difficulty === PuzzleDifficulty.HARD ? 3 : 
                      difficulty === PuzzleDifficulty.EXPERT ? 2 : 3;
  
  while (intentos < maxIntentos) {
    const respuesta = await pregunta('\n➤ Tu movimiento: ');
    
    if (respuesta.toLowerCase() === 'hint') {
      const hint = puzzleManager.getHint();
      if (hint) {
        console.log(`💡 Pista (nivel ${hint.level}): ${hint.hint}`);
      } else {
        console.log('No hay pistas disponibles');
      }
      continue;
    }
    
    if (respuesta.toLowerCase() === 'quit' || respuesta.toLowerCase() === 'q') {
      console.log(`\n📝 La solución era: ${puzzle.solution.join(' → ')}`);
      break;
    }
    
    if (respuesta.toLowerCase() === 'stats') {
      console.log('\n' + puzzleManager.getDetailedStats());
      continue;
    }
    
    const resultado = puzzleManager.tryMove(respuesta);
    
    if (resultado.correct) {
      console.log('✅ ¡Correcto!');
      
      if (resultado.completed) {
        console.log('\n🎉 ¡Puzzle completado! 🎉');
        console.log(`\n📊 Tu nuevo rating: ${puzzleManager.getProgress().currentRating}`);
        break;
      } else {
        console.log('Continúa con el siguiente movimiento...');
        // Actualizar tablero
        const moves = game.getLegalMoves();
        const move = moves.find(m => m.notation.toLowerCase() === respuesta.toLowerCase());
        if (move) {
          game.makeMove(move);
          console.log('\n' + game.printBoard());
        }
      }
    } else {
      intentos++;
      console.log(`❌ Incorrecto. ${resultado.message}`);
      console.log(`   Intentos restantes: ${maxIntentos - intentos}`);
      
      if (intentos >= maxIntentos) {
        console.log(`\n📝 La solución era: ${puzzle.solution.join(' → ')}`);
        console.log(`\n📊 Tu rating: ${puzzleManager.getProgress().currentRating}`);
      }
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
