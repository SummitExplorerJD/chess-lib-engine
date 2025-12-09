/**
 * Protocolo UCI (Universal Chess Interface)
 * 
 * Permite conectar el motor con GUIs de ajedrez externas
 * como Arena, Fritz, Scid, etc.
 */

import {
  Color,
  PieceType,
  Position,
  positionToNotation,
  notationToPosition
} from './types';
import { QuantumChessEngine, GameStatus } from './quantum-engine';
import { ChessAI, AIDifficulty } from './ai';
import { GeneratedMove } from './move-generator';

// ============================================
// INTERFACES
// ============================================

export interface UCIOption {
  name: string;
  type: 'check' | 'spin' | 'combo' | 'button' | 'string';
  default?: string | number | boolean;
  min?: number;
  max?: number;
  values?: string[];
  value?: string | number | boolean;
}

export interface UCIInfo {
  depth?: number;
  seldepth?: number;
  time?: number;
  nodes?: number;
  pv?: string[];
  score?: { cp?: number; mate?: number };
  currmove?: string;
  currmovenumber?: number;
  hashfull?: number;
  nps?: number;
  tbhits?: number;
  string?: string;
}

export interface UCIGoParams {
  searchmoves?: string[];
  ponder?: boolean;
  wtime?: number;
  btime?: number;
  winc?: number;
  binc?: number;
  movestogo?: number;
  depth?: number;
  nodes?: number;
  mate?: number;
  movetime?: number;
  infinite?: boolean;
}

// ============================================
// CLASE: UCIProtocol
// ============================================

export class UCIProtocol {
  private engine: QuantumChessEngine;
  private ai: ChessAI;
  private options: Map<string, UCIOption>;
  private isSearching: boolean = false;
  private stopRequested: boolean = false;
  private debug: boolean = false;

  // Callbacks para comunicación
  private sendOutput: (message: string) => void;

  constructor(sendOutput?: (message: string) => void) {
    this.engine = new QuantumChessEngine();
    this.ai = new ChessAI(this.engine);
    this.options = new Map();
    this.sendOutput = sendOutput || console.log;
    
    this.initOptions();
  }

  /**
   * Inicializa opciones del motor
   */
  private initOptions(): void {
    this.options.set('Hash', {
      name: 'Hash',
      type: 'spin',
      default: 64,
      min: 1,
      max: 1024,
      value: 64
    });

    this.options.set('Threads', {
      name: 'Threads',
      type: 'spin',
      default: 1,
      min: 1,
      max: 8,
      value: 1
    });

    this.options.set('MultiPV', {
      name: 'MultiPV',
      type: 'spin',
      default: 1,
      min: 1,
      max: 10,
      value: 1
    });

    this.options.set('Skill Level', {
      name: 'Skill Level',
      type: 'spin',
      default: 20,
      min: 0,
      max: 20,
      value: 20
    });

    this.options.set('UCI_Chess960', {
      name: 'UCI_Chess960',
      type: 'check',
      default: false,
      value: false
    });

    this.options.set('Quantum Mode', {
      name: 'Quantum Mode',
      type: 'check',
      default: false,
      value: false
    });

    this.options.set('Ponder', {
      name: 'Ponder',
      type: 'check',
      default: false,
      value: false
    });
  }

  /**
   * Procesa un comando UCI
   */
  processCommand(command: string): void {
    const parts = command.trim().split(/\s+/);
    const cmd = parts[0]?.toLowerCase();

    switch (cmd) {
      case 'uci':
        this.handleUCI();
        break;

      case 'debug':
        this.debug = parts[1] === 'on';
        break;

      case 'isready':
        this.send('readyok');
        break;

      case 'setoption':
        this.handleSetOption(parts);
        break;

      case 'register':
        // Motor gratuito, no necesita registro
        break;

      case 'ucinewgame':
        this.handleNewGame();
        break;

      case 'position':
        this.handlePosition(parts);
        break;

      case 'go':
        this.handleGo(parts);
        break;

      case 'stop':
        this.handleStop();
        break;

      case 'ponderhit':
        // Continuar búsqueda en ponder
        break;

      case 'quit':
        this.handleQuit();
        break;

      // Comandos extendidos para modo cuántico
      case 'quantum':
        this.handleQuantumCommand(parts);
        break;

      case 'd':
      case 'display':
        this.displayBoard();
        break;

      default:
        if (this.debug) {
          this.send(`info string Unknown command: ${command}`);
        }
    }
  }

  /**
   * Envía mensaje al GUI
   */
  private send(message: string): void {
    this.sendOutput(message);
  }

  /**
   * Comando UCI
   */
  private handleUCI(): void {
    this.send('id name Quantum Chess Engine 1.0');
    this.send('id author Chess Engine Team');
    
    // Enviar opciones
    for (const option of this.options.values()) {
      let optionStr = `option name ${option.name} type ${option.type}`;
      
      if (option.default !== undefined) {
        optionStr += ` default ${option.default}`;
      }
      if (option.min !== undefined) {
        optionStr += ` min ${option.min}`;
      }
      if (option.max !== undefined) {
        optionStr += ` max ${option.max}`;
      }
      if (option.values) {
        for (const val of option.values) {
          optionStr += ` var ${val}`;
        }
      }
      
      this.send(optionStr);
    }
    
    this.send('uciok');
  }

  /**
   * Comando setoption
   */
  private handleSetOption(parts: string[]): void {
    // Formato: setoption name <name> [value <value>]
    const nameIndex = parts.indexOf('name');
    const valueIndex = parts.indexOf('value');
    
    if (nameIndex === -1) return;
    
    const nameEnd = valueIndex !== -1 ? valueIndex : parts.length;
    const name = parts.slice(nameIndex + 1, nameEnd).join(' ');
    
    const option = this.options.get(name);
    if (!option) {
      if (this.debug) {
        this.send(`info string Unknown option: ${name}`);
      }
      return;
    }
    
    if (valueIndex !== -1) {
      const value = parts.slice(valueIndex + 1).join(' ');
      
      switch (option.type) {
        case 'check':
          option.value = value.toLowerCase() === 'true';
          break;
        case 'spin':
          option.value = parseInt(value, 10);
          break;
        default:
          option.value = value;
      }
      
      this.applyOption(name, option.value);
    }
  }

  /**
   * Aplica una opción
   */
  private applyOption(name: string, value: any): void {
    switch (name) {
      case 'Skill Level':
        const level = value as number;
        if (level <= 3) {
          this.ai.setDifficulty(AIDifficulty.BEGINNER);
        } else if (level <= 7) {
          this.ai.setDifficulty(AIDifficulty.EASY);
        } else if (level <= 11) {
          this.ai.setDifficulty(AIDifficulty.MEDIUM);
        } else if (level <= 15) {
          this.ai.setDifficulty(AIDifficulty.HARD);
        } else if (level <= 18) {
          this.ai.setDifficulty(AIDifficulty.EXPERT);
        } else {
          this.ai.setDifficulty(AIDifficulty.MASTER);
        }
        break;

      case 'Quantum Mode':
        // Activar/desactivar modo cuántico
        if (value) {
          this.engine.setConfig({ allowSplit: true, allowEntangle: true });
        } else {
          this.engine.setConfig({ allowSplit: false, allowEntangle: false });
        }
        break;
    }
  }

  /**
   * Comando ucinewgame
   */
  private handleNewGame(): void {
    this.engine.newGame();
    this.ai.setEngine(this.engine);
    this.stopRequested = false;
  }

  /**
   * Comando position
   */
  private handlePosition(parts: string[]): void {
    // Formato: position [startpos | fen <fen>] [moves <move1> ... <moveN>]
    let fenStartIndex = 1;
    let movesIndex = parts.indexOf('moves');

    if (parts[1] === 'startpos') {
      this.engine.newGame();
      fenStartIndex = 2;
    } else if (parts[1] === 'fen') {
      const fenEnd = movesIndex !== -1 ? movesIndex : parts.length;
      const fen = parts.slice(2, fenEnd).join(' ');
      try {
        this.engine.importFromFEN(fen);
      } catch (e) {
        if (this.debug) {
          this.send(`info string Invalid FEN: ${fen}`);
        }
        return;
      }
    }

    // Aplicar movimientos
    if (movesIndex !== -1) {
      for (let i = movesIndex + 1; i < parts.length; i++) {
        const moveStr = parts[i];
        const move = this.parseMove(moveStr);
        
        if (move) {
          this.engine.makeMove(move);
        } else if (this.debug) {
          this.send(`info string Invalid move: ${moveStr}`);
        }
      }
    }

    this.ai.setEngine(this.engine);
  }

  /**
   * Parsea un movimiento en formato UCI (e2e4, e7e8q)
   */
  private parseMove(moveStr: string): GeneratedMove | null {
    if (moveStr.length < 4) return null;

    const fromNotation = moveStr.substring(0, 2);
    const toNotation = moveStr.substring(2, 4);
    const promotion = moveStr.length > 4 ? moveStr[4] : null;

    const from = notationToPosition(fromNotation);
    const to = notationToPosition(toNotation);

    const moves = this.engine.getLegalMoves(false);

    for (const move of moves) {
      if (Array.isArray(move.to)) continue;
      
      if (move.from.file === from.file && 
          move.from.rank === from.rank &&
          move.to.file === to.file && 
          move.to.rank === to.rank) {
        
        // Verificar promoción
        if (promotion && move.isPromotion) {
          const promotionMap: Record<string, PieceType> = {
            'q': PieceType.QUEEN,
            'r': PieceType.ROOK,
            'b': PieceType.BISHOP,
            'n': PieceType.KNIGHT
          };
          
          if (move.promotionPiece === promotionMap[promotion]) {
            return move;
          }
        } else if (!promotion && !move.isPromotion) {
          return move;
        } else if (move.isPromotion && !promotion) {
          // Asumir coronación a dama
          if (move.promotionPiece === PieceType.QUEEN) {
            return move;
          }
        }
      }
    }

    // Verificar enroque
    if (moveStr === 'e1g1' || moveStr === 'e8g8') {
      return moves.find(m => m.notation === 'O-O') || null;
    }
    if (moveStr === 'e1c1' || moveStr === 'e8c8') {
      return moves.find(m => m.notation === 'O-O-O') || null;
    }

    return null;
  }

  /**
   * Comando go
   */
  private handleGo(parts: string[]): void {
    const params = this.parseGoParams(parts);
    
    this.isSearching = true;
    this.stopRequested = false;

    // Configurar profundidad basada en tiempo
    if (params.depth) {
      this.ai.setDepth(params.depth);
    } else if (params.movetime) {
      this.ai.setConfig({ maxTime: params.movetime });
    } else if (params.wtime || params.btime) {
      // Calcular tiempo apropiado
      const currentTurn = this.engine.getGameState().currentTurn;
      const timeLeft = currentTurn === Color.WHITE ? params.wtime : params.btime;
      const increment = currentTurn === Color.WHITE ? params.winc : params.binc;
      
      if (timeLeft) {
        // Usar aproximadamente 1/30 del tiempo restante + incremento
        const moveTime = Math.min(
          timeLeft / 30 + (increment || 0),
          timeLeft / 2
        );
        this.ai.setConfig({ maxTime: moveTime });
      }
    }

    // Buscar en segundo plano
    setTimeout(() => this.search(params), 0);
  }

  /**
   * Parsea parámetros de go
   */
  private parseGoParams(parts: string[]): UCIGoParams {
    const params: UCIGoParams = {};

    for (let i = 1; i < parts.length; i++) {
      const param = parts[i];
      const value = parts[i + 1];

      switch (param) {
        case 'searchmoves':
          params.searchmoves = [];
          while (i + 1 < parts.length && !this.isGoKeyword(parts[i + 1])) {
            params.searchmoves.push(parts[++i]);
          }
          break;
        case 'ponder':
          params.ponder = true;
          break;
        case 'wtime':
          params.wtime = parseInt(value, 10);
          i++;
          break;
        case 'btime':
          params.btime = parseInt(value, 10);
          i++;
          break;
        case 'winc':
          params.winc = parseInt(value, 10);
          i++;
          break;
        case 'binc':
          params.binc = parseInt(value, 10);
          i++;
          break;
        case 'movestogo':
          params.movestogo = parseInt(value, 10);
          i++;
          break;
        case 'depth':
          params.depth = parseInt(value, 10);
          i++;
          break;
        case 'nodes':
          params.nodes = parseInt(value, 10);
          i++;
          break;
        case 'mate':
          params.mate = parseInt(value, 10);
          i++;
          break;
        case 'movetime':
          params.movetime = parseInt(value, 10);
          i++;
          break;
        case 'infinite':
          params.infinite = true;
          break;
      }
    }

    return params;
  }

  private isGoKeyword(word: string): boolean {
    return ['searchmoves', 'ponder', 'wtime', 'btime', 'winc', 'binc', 
            'movestogo', 'depth', 'nodes', 'mate', 'movetime', 'infinite'].includes(word);
  }

  /**
   * Ejecuta la búsqueda
   */
  private search(params: UCIGoParams): void {
    const startTime = Date.now();
    
    // Enviar info durante la búsqueda
    const sendInfo = (depth: number, score: number, nodes: number, pv: string[]) => {
      const elapsed = Date.now() - startTime;
      const nps = elapsed > 0 ? Math.floor(nodes / elapsed * 1000) : 0;
      
      let scoreStr = '';
      if (Math.abs(score) > 10000) {
        // Mate score
        const mateIn = Math.sign(score) * Math.ceil((100000 - Math.abs(score)) / 2);
        scoreStr = `mate ${mateIn}`;
      } else {
        scoreStr = `cp ${score}`;
      }
      
      this.send(`info depth ${depth} score ${scoreStr} nodes ${nodes} nps ${nps} time ${elapsed} pv ${pv.join(' ')}`);
    };

    // Buscar mejor movimiento
    const result = this.ai.findBestMove();
    
    if (!this.stopRequested && result.bestMove) {
      // Enviar info final
      sendInfo(
        result.depthSearched,
        result.evaluation,
        result.nodesEvaluated,
        [this.moveToUCI(result.bestMove)]
      );
      
      // Enviar mejor movimiento
      const bestMoveStr = this.moveToUCI(result.bestMove);
      this.send(`bestmove ${bestMoveStr}`);
    } else {
      // Búsqueda interrumpida o sin movimiento
      const moves = this.engine.getLegalMoves(false);
      if (moves.length > 0) {
        this.send(`bestmove ${this.moveToUCI(moves[0])}`);
      }
    }

    this.isSearching = false;
  }

  /**
   * Convierte movimiento a formato UCI
   */
  private moveToUCI(move: GeneratedMove): string {
    if (move.notation === 'O-O') {
      const rank = this.engine.getGameState().currentTurn === Color.WHITE ? '1' : '8';
      return `e${rank}g${rank}`;
    }
    if (move.notation === 'O-O-O') {
      const rank = this.engine.getGameState().currentTurn === Color.WHITE ? '1' : '8';
      return `e${rank}c${rank}`;
    }

    const from = positionToNotation(move.from);
    const to = Array.isArray(move.to) 
      ? positionToNotation(move.to[0]) 
      : positionToNotation(move.to);
    
    let uci = from + to;
    
    if (move.isPromotion && move.promotionPiece) {
      const promotionMap: Record<PieceType, string> = {
        [PieceType.QUEEN]: 'q',
        [PieceType.ROOK]: 'r',
        [PieceType.BISHOP]: 'b',
        [PieceType.KNIGHT]: 'n',
        [PieceType.PAWN]: '',
        [PieceType.KING]: ''
      };
      uci += promotionMap[move.promotionPiece];
    }
    
    return uci;
  }

  /**
   * Comando stop
   */
  private handleStop(): void {
    this.stopRequested = true;
  }

  /**
   * Comando quit
   */
  private handleQuit(): void {
    this.stopRequested = true;
    // El proceso debería terminar después de esto
  }

  /**
   * Comandos cuánticos extendidos
   */
  private handleQuantumCommand(parts: string[]): void {
    const subCmd = parts[1];
    
    switch (subCmd) {
      case 'split':
        // quantum split <from> <to1> <to2>
        this.send('info string Quantum split not implemented in UCI mode');
        break;
      
      case 'measure':
        // quantum measure <square>
        this.send('info string Quantum measure not implemented in UCI mode');
        break;
      
      case 'state':
        // Mostrar estado cuántico
        this.displayQuantumState();
        break;
    }
  }

  /**
   * Muestra el tablero
   */
  private displayBoard(): void {
    const boardStr = this.engine.printBoard();
    for (const line of boardStr.split('\n')) {
      this.send(`info string ${line}`);
    }
  }

  /**
   * Muestra el estado cuántico
   */
  private displayQuantumState(): void {
    const board = this.engine.getBoard();
    const superposed = board.getAllActivePieces().filter(p => p.isSuperposed);
    
    this.send(`info string Pieces in superposition: ${superposed.length}`);
    for (const piece of superposed) {
      const positions = piece.positions.map(p => 
        `${positionToNotation(p)}(${Math.round(piece.getProbability(p) * 100)}%)`
      ).join(', ');
      this.send(`info string ${piece.getSymbol()}: ${positions}`);
    }
  }

  /**
   * Obtiene si está buscando
   */
  isCurrentlySearching(): boolean {
    return this.isSearching;
  }
}

// ============================================
// SERVIDOR UCI (para stdin/stdout)
// ============================================

export class UCIServer {
  private protocol: UCIProtocol;
  private running: boolean = false;

  constructor() {
    this.protocol = new UCIProtocol((msg) => console.log(msg));
  }

  /**
   * Inicia el servidor UCI
   */
  start(): void {
    this.running = true;
    
    // En Node.js, usar readline para stdin
    if (typeof process !== 'undefined' && process.stdin) {
      const readline = require('readline');
      const rl = readline.createInterface({
        input: process.stdin,
        output: process.stdout,
        terminal: false
      });

      rl.on('line', (line: string) => {
        if (line.trim() === 'quit') {
          this.running = false;
          rl.close();
          process.exit(0);
        }
        this.protocol.processCommand(line);
      });
    }
  }

  /**
   * Procesa un comando manualmente (para testing)
   */
  processCommand(command: string): void {
    this.protocol.processCommand(command);
  }
}
