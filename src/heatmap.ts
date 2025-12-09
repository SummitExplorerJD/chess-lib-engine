/**
 * Sistema de Heatmaps - Visualización de Control del Tablero
 * 
 * Genera mapas de calor para diferentes métricas del juego
 */

import {
  Color,
  PieceType,
  Position,
  positionToNotation
} from './types';
import { QuantumChessEngine } from './quantum-engine';
import { QuantumBoard } from './quantum-board';

// ============================================
// INTERFACES
// ============================================

export interface HeatmapData {
  type: HeatmapType;
  data: number[][];  // 8x8 array, valores normalizados 0-1
  maxValue: number;
  minValue: number;
  color: Color | 'both';
}

export enum HeatmapType {
  CONTROL = 'control',
  ATTACK = 'attack',
  DEFENSE = 'defense',
  MOBILITY = 'mobility',
  PRESSURE = 'pressure',
  KING_SAFETY = 'king_safety',
  PAWN_STRUCTURE = 'pawn_structure',
  PIECE_ACTIVITY = 'piece_activity',
  QUANTUM_PROBABILITY = 'quantum_probability',
  BEST_MOVES = 'best_moves'
}

export interface SquareControl {
  white: number;
  black: number;
  dominant: Color | null;
  contested: boolean;
}

export interface HeatmapConfig {
  includeQuantumProbabilities: boolean;
  smoothing: boolean;
  normalization: 'global' | 'per_color' | 'none';
}

// ============================================
// CLASE: HeatmapGenerator
// ============================================

export class HeatmapGenerator {
  private config: HeatmapConfig;

  constructor(config?: Partial<HeatmapConfig>) {
    this.config = {
      includeQuantumProbabilities: true,
      smoothing: false,
      normalization: 'global',
      ...config
    };
  }

  /**
   * Genera heatmap de control del tablero
   */
  generateControlHeatmap(engine: QuantumChessEngine, color: Color | 'both'): HeatmapData {
    const board = engine.getBoard();
    const data = this.createEmptyGrid();
    let maxValue = 0;
    let minValue = 0;

    for (let rank = 0; rank < 8; rank++) {
      for (let file = 0; file < 8; file++) {
        const pos: Position = { file, rank };
        const control = this.calculateSquareControl(board, pos);
        
        let value: number;
        if (color === 'both') {
          value = control.white - control.black;
          minValue = Math.min(minValue, value);
        } else if (color === Color.WHITE) {
          value = control.white;
        } else {
          value = control.black;
        }
        
        data[rank][file] = value;
        maxValue = Math.max(maxValue, value);
      }
    }

    // Normalizar
    this.normalizeGrid(data, minValue, maxValue);

    return {
      type: HeatmapType.CONTROL,
      data,
      maxValue,
      minValue,
      color
    };
  }

  /**
   * Genera heatmap de ataques
   */
  generateAttackHeatmap(engine: QuantumChessEngine, color: Color): HeatmapData {
    const board = engine.getBoard();
    const data = this.createEmptyGrid();
    let maxValue = 0;

    const pieces = board.getAllActivePieces().filter(p => p.color === color);

    for (const piece of pieces) {
      for (const pos of piece.positions) {
        const attacks = this.getAttackedSquares(board, pos, piece.type, piece.color);
        const weight = this.config.includeQuantumProbabilities 
          ? piece.getProbability(pos) 
          : 1;
        
        for (const attackedPos of attacks) {
          data[attackedPos.rank][attackedPos.file] += weight;
          maxValue = Math.max(maxValue, data[attackedPos.rank][attackedPos.file]);
        }
      }
    }

    this.normalizeGrid(data, 0, maxValue);

    return {
      type: HeatmapType.ATTACK,
      data,
      maxValue,
      minValue: 0,
      color
    };
  }

  /**
   * Genera heatmap de defensa
   */
  generateDefenseHeatmap(engine: QuantumChessEngine, color: Color): HeatmapData {
    const board = engine.getBoard();
    const data = this.createEmptyGrid();
    let maxValue = 0;

    const pieces = board.getAllActivePieces().filter(p => p.color === color);

    for (const piece of pieces) {
      for (const pos of piece.positions) {
        // Calcular cuántas piezas propias defiende
        const attacks = this.getAttackedSquares(board, pos, piece.type, piece.color);
        const weight = this.config.includeQuantumProbabilities 
          ? piece.getProbability(pos) 
          : 1;
        
        for (const attackedPos of attacks) {
          const targetPiece = board.getPieceAt(attackedPos);
          if (targetPiece && targetPiece.color === color) {
            data[attackedPos.rank][attackedPos.file] += weight;
            maxValue = Math.max(maxValue, data[attackedPos.rank][attackedPos.file]);
          }
        }
      }
    }

    this.normalizeGrid(data, 0, maxValue);

    return {
      type: HeatmapType.DEFENSE,
      data,
      maxValue,
      minValue: 0,
      color
    };
  }

  /**
   * Genera heatmap de movilidad
   */
  generateMobilityHeatmap(engine: QuantumChessEngine, color: Color): HeatmapData {
    const data = this.createEmptyGrid();
    let maxValue = 0;

    // Simular colocar un caballo en cada casilla
    const board = engine.getBoard();
    
    for (let rank = 0; rank < 8; rank++) {
      for (let file = 0; file < 8; file++) {
        const pos: Position = { file, rank };
        const piece = board.getPieceAt(pos);
        
        if (!piece) {
          // Casilla vacía - calcular movilidad potencial
          const mobilityScore = this.calculateMobilityFromSquare(pos);
          data[rank][file] = mobilityScore;
          maxValue = Math.max(maxValue, mobilityScore);
        }
      }
    }

    this.normalizeGrid(data, 0, maxValue);

    return {
      type: HeatmapType.MOBILITY,
      data,
      maxValue,
      minValue: 0,
      color
    };
  }

  /**
   * Genera heatmap de presión sobre el rey
   */
  generateKingSafetyHeatmap(engine: QuantumChessEngine, color: Color): HeatmapData {
    const board = engine.getBoard();
    const data = this.createEmptyGrid();
    let maxValue = 0;

    // Encontrar rey del color
    const king = board.getAllActivePieces().find(
      p => p.type === PieceType.KING && p.color === color
    );
    if (!king) {
      return { type: HeatmapType.KING_SAFETY, data, maxValue: 0, minValue: 0, color };
    }

    const kingPos = king.positions[0];
    const enemyColor = color === Color.WHITE ? Color.BLACK : Color.WHITE;

    // Calcular presión enemiga cerca del rey
    for (let rank = 0; rank < 8; rank++) {
      for (let file = 0; file < 8; file++) {
        const pos: Position = { file, rank };
        const distance = this.kingDistance(pos, kingPos);
        
        if (distance <= 3) {
          // Calcular ataques enemigos a esta casilla
          const attackers = this.countAttackers(board, pos, enemyColor);
          const defenders = this.countAttackers(board, pos, color);
          
          // Mayor peligro = más atacantes y menos defensores cerca del rey
          const danger = (attackers - defenders * 0.5) * (4 - distance) / 3;
          data[rank][file] = Math.max(0, danger);
          maxValue = Math.max(maxValue, data[rank][file]);
        }
      }
    }

    this.normalizeGrid(data, 0, maxValue);

    return {
      type: HeatmapType.KING_SAFETY,
      data,
      maxValue,
      minValue: 0,
      color
    };
  }

  /**
   * Genera heatmap de probabilidades cuánticas
   */
  generateQuantumHeatmap(engine: QuantumChessEngine): HeatmapData {
    const board = engine.getBoard();
    const data = this.createEmptyGrid();
    let maxValue = 0;

    for (const piece of board.getAllActivePieces()) {
      if (piece.isSuperposed) {
        for (const pos of piece.positions) {
          const prob = piece.getProbability(pos);
          data[pos.rank][pos.file] += prob;
          maxValue = Math.max(maxValue, data[pos.rank][pos.file]);
        }
      }
    }

    this.normalizeGrid(data, 0, maxValue);

    return {
      type: HeatmapType.QUANTUM_PROBABILITY,
      data,
      maxValue,
      minValue: 0,
      color: 'both'
    };
  }

  /**
   * Genera heatmap de estructura de peones
   */
  generatePawnStructureHeatmap(engine: QuantumChessEngine, color: Color): HeatmapData {
    const board = engine.getBoard();
    const data = this.createEmptyGrid();
    let maxValue = 0;
    let minValue = 0;

    const pawns = board.getAllActivePieces().filter(
      p => p.type === PieceType.PAWN && p.color === color
    );

    // Marcar peones y evaluar estructura
    for (const pawn of pawns) {
      for (const pos of pawn.positions) {
        const prob = this.config.includeQuantumProbabilities 
          ? pawn.getProbability(pos) 
          : 1;
        
        // Peón presente
        data[pos.rank][pos.file] = prob;
        
        // Evaluar debilidades
        const isIsolated = this.isPawnIsolated(board, pos, color);
        const isDoubled = this.isPawnDoubled(board, pos, color);
        const isPassed = this.isPawnPassed(board, pos, color);
        
        if (isIsolated) data[pos.rank][pos.file] -= 0.3 * prob;
        if (isDoubled) data[pos.rank][pos.file] -= 0.2 * prob;
        if (isPassed) data[pos.rank][pos.file] += 0.5 * prob;
        
        maxValue = Math.max(maxValue, data[pos.rank][pos.file]);
        minValue = Math.min(minValue, data[pos.rank][pos.file]);
      }
    }

    this.normalizeGrid(data, minValue, maxValue);

    return {
      type: HeatmapType.PAWN_STRUCTURE,
      data,
      maxValue,
      minValue,
      color
    };
  }

  /**
   * Genera heatmap combinado de actividad de piezas
   */
  generatePieceActivityHeatmap(engine: QuantumChessEngine, color: Color): HeatmapData {
    const board = engine.getBoard();
    const data = this.createEmptyGrid();
    let maxValue = 0;

    const pieces = board.getAllActivePieces().filter(
      p => p.color === color && p.type !== PieceType.KING && p.type !== PieceType.PAWN
    );

    for (const piece of pieces) {
      for (const pos of piece.positions) {
        const prob = this.config.includeQuantumProbabilities 
          ? piece.getProbability(pos) 
          : 1;
        
        const attacks = this.getAttackedSquares(board, pos, piece.type, piece.color);
        const activityScore = attacks.length * prob;
        
        // Marcar la casilla de la pieza
        data[pos.rank][pos.file] += activityScore;
        maxValue = Math.max(maxValue, data[pos.rank][pos.file]);
      }
    }

    this.normalizeGrid(data, 0, maxValue);

    return {
      type: HeatmapType.PIECE_ACTIVITY,
      data,
      maxValue,
      minValue: 0,
      color
    };
  }

  // ============================================
  // HELPERS
  // ============================================

  private createEmptyGrid(): number[][] {
    return Array(8).fill(null).map(() => Array(8).fill(0));
  }

  private normalizeGrid(data: number[][], min: number, max: number): void {
    if (this.config.normalization === 'none') return;
    
    const range = max - min;
    if (range === 0) return;

    for (let rank = 0; rank < 8; rank++) {
      for (let file = 0; file < 8; file++) {
        data[rank][file] = (data[rank][file] - min) / range;
      }
    }
  }

  private calculateSquareControl(board: QuantumBoard, pos: Position): SquareControl {
    const white = this.countAttackers(board, pos, Color.WHITE);
    const black = this.countAttackers(board, pos, Color.BLACK);

    return {
      white,
      black,
      dominant: white > black ? Color.WHITE : (black > white ? Color.BLACK : null),
      contested: white > 0 && black > 0
    };
  }

  private countAttackers(board: QuantumBoard, pos: Position, color: Color): number {
    let count = 0;
    
    for (const piece of board.getAllActivePieces()) {
      if (piece.color !== color) continue;
      
      for (const piecePos of piece.positions) {
        if (this.canAttack(board, piecePos, pos, piece.type, piece.color)) {
          const prob = piece.getProbability(piecePos);
          count += this.config.includeQuantumProbabilities ? prob : 1;
        }
      }
    }
    
    return count;
  }

  private canAttack(
    board: QuantumBoard, 
    from: Position, 
    to: Position, 
    pieceType: PieceType, 
    color: Color
  ): boolean {
    const df = to.file - from.file;
    const dr = to.rank - from.rank;
    const absDF = Math.abs(df);
    const absDR = Math.abs(dr);

    switch (pieceType) {
      case PieceType.PAWN:
        const direction = color === Color.WHITE ? 1 : -1;
        return absDF === 1 && dr === direction;
      
      case PieceType.KNIGHT:
        return (absDF === 2 && absDR === 1) || (absDF === 1 && absDR === 2);
      
      case PieceType.BISHOP:
        if (absDF !== absDR || absDF === 0) return false;
        return !this.isPathBlocked(board, from, to);
      
      case PieceType.ROOK:
        if (df !== 0 && dr !== 0) return false;
        return !this.isPathBlocked(board, from, to);
      
      case PieceType.QUEEN:
        if (df !== 0 && dr !== 0 && absDF !== absDR) return false;
        return !this.isPathBlocked(board, from, to);
      
      case PieceType.KING:
        return absDF <= 1 && absDR <= 1;
      
      default:
        return false;
    }
  }

  private isPathBlocked(board: QuantumBoard, from: Position, to: Position): boolean {
    const df = Math.sign(to.file - from.file);
    const dr = Math.sign(to.rank - from.rank);
    
    let current = { file: from.file + df, rank: from.rank + dr };
    
    while (current.file !== to.file || current.rank !== to.rank) {
      if (board.getPieceAt(current)) return true;
      current = { file: current.file + df, rank: current.rank + dr };
    }
    
    return false;
  }

  private getAttackedSquares(
    board: QuantumBoard, 
    from: Position, 
    pieceType: PieceType, 
    color: Color
  ): Position[] {
    const attacked: Position[] = [];
    
    for (let rank = 0; rank < 8; rank++) {
      for (let file = 0; file < 8; file++) {
        const pos = { file, rank };
        if (this.canAttack(board, from, pos, pieceType, color)) {
          attacked.push(pos);
        }
      }
    }
    
    return attacked;
  }

  private calculateMobilityFromSquare(pos: Position): number {
    // Calcula cuántas casillas podría atacar un caballo desde aquí
    // (usado como proxy general de movilidad)
    const knightMoves = [
      [2, 1], [2, -1], [-2, 1], [-2, -1],
      [1, 2], [1, -2], [-1, 2], [-1, -2]
    ];
    
    let count = 0;
    for (const [df, dr] of knightMoves) {
      const newFile = pos.file + df;
      const newRank = pos.rank + dr;
      if (newFile >= 0 && newFile < 8 && newRank >= 0 && newRank < 8) {
        count++;
      }
    }
    
    return count;
  }

  private kingDistance(a: Position, b: Position): number {
    return Math.max(Math.abs(a.file - b.file), Math.abs(a.rank - b.rank));
  }

  private isPawnIsolated(board: QuantumBoard, pos: Position, color: Color): boolean {
    const leftFile = pos.file - 1;
    const rightFile = pos.file + 1;
    
    for (const piece of board.getAllActivePieces()) {
      if (piece.type === PieceType.PAWN && piece.color === color) {
        for (const pawnPos of piece.positions) {
          if (pawnPos.file === leftFile || pawnPos.file === rightFile) {
            return false;
          }
        }
      }
    }
    
    return true;
  }

  private isPawnDoubled(board: QuantumBoard, pos: Position, color: Color): boolean {
    let count = 0;
    
    for (const piece of board.getAllActivePieces()) {
      if (piece.type === PieceType.PAWN && piece.color === color) {
        for (const pawnPos of piece.positions) {
          if (pawnPos.file === pos.file) count++;
        }
      }
    }
    
    return count > 1;
  }

  private isPawnPassed(board: QuantumBoard, pos: Position, color: Color): boolean {
    const direction = color === Color.WHITE ? 1 : -1;
    const enemyColor = color === Color.WHITE ? Color.BLACK : Color.WHITE;
    
    for (const piece of board.getAllActivePieces()) {
      if (piece.type === PieceType.PAWN && piece.color === enemyColor) {
        for (const pawnPos of piece.positions) {
          // Peón enemigo delante en la misma columna o adyacente
          if (Math.abs(pawnPos.file - pos.file) <= 1) {
            if (color === Color.WHITE && pawnPos.rank > pos.rank) return false;
            if (color === Color.BLACK && pawnPos.rank < pos.rank) return false;
          }
        }
      }
    }
    
    return true;
  }

  /**
   * Configura el generador
   */
  setConfig(config: Partial<HeatmapConfig>): void {
    this.config = { ...this.config, ...config };
  }

  /**
   * Genera todos los heatmaps disponibles
   */
  generateAllHeatmaps(engine: QuantumChessEngine): Map<HeatmapType, HeatmapData[]> {
    const result = new Map<HeatmapType, HeatmapData[]>();

    // Control
    result.set(HeatmapType.CONTROL, [
      this.generateControlHeatmap(engine, Color.WHITE),
      this.generateControlHeatmap(engine, Color.BLACK),
      this.generateControlHeatmap(engine, 'both')
    ]);

    // Ataques
    result.set(HeatmapType.ATTACK, [
      this.generateAttackHeatmap(engine, Color.WHITE),
      this.generateAttackHeatmap(engine, Color.BLACK)
    ]);

    // Defensa
    result.set(HeatmapType.DEFENSE, [
      this.generateDefenseHeatmap(engine, Color.WHITE),
      this.generateDefenseHeatmap(engine, Color.BLACK)
    ]);

    // Seguridad del rey
    result.set(HeatmapType.KING_SAFETY, [
      this.generateKingSafetyHeatmap(engine, Color.WHITE),
      this.generateKingSafetyHeatmap(engine, Color.BLACK)
    ]);

    // Estructura de peones
    result.set(HeatmapType.PAWN_STRUCTURE, [
      this.generatePawnStructureHeatmap(engine, Color.WHITE),
      this.generatePawnStructureHeatmap(engine, Color.BLACK)
    ]);

    // Actividad de piezas
    result.set(HeatmapType.PIECE_ACTIVITY, [
      this.generatePieceActivityHeatmap(engine, Color.WHITE),
      this.generatePieceActivityHeatmap(engine, Color.BLACK)
    ]);

    // Cuántico
    result.set(HeatmapType.QUANTUM_PROBABILITY, [
      this.generateQuantumHeatmap(engine)
    ]);

    return result;
  }
}

// ============================================
// RENDERIZADOR DE HEATMAPS
// ============================================

export interface HeatmapRenderOptions {
  colorScheme: 'red-blue' | 'green-red' | 'grayscale' | 'viridis';
  showValues: boolean;
  opacity: number;
  cellSize: number;
}

export class HeatmapRenderer {
  private options: HeatmapRenderOptions;

  constructor(options?: Partial<HeatmapRenderOptions>) {
    this.options = {
      colorScheme: 'red-blue',
      showValues: false,
      opacity: 0.6,
      cellSize: 50,
      ...options
    };
  }

  /**
   * Genera HTML/SVG para visualizar el heatmap
   */
  renderToSVG(heatmap: HeatmapData): string {
    const size = this.options.cellSize * 8;
    let svg = `<svg width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg">`;
    
    for (let rank = 0; rank < 8; rank++) {
      for (let file = 0; file < 8; file++) {
        const value = heatmap.data[rank][file];
        const color = this.valueToColor(value, heatmap.minValue, heatmap.maxValue);
        const x = file * this.options.cellSize;
        const y = (7 - rank) * this.options.cellSize;
        
        svg += `<rect x="${x}" y="${y}" width="${this.options.cellSize}" height="${this.options.cellSize}" 
                      fill="${color}" opacity="${this.options.opacity}" />`;
        
        if (this.options.showValues) {
          svg += `<text x="${x + this.options.cellSize/2}" y="${y + this.options.cellSize/2}" 
                        text-anchor="middle" dominant-baseline="middle" font-size="10">
                    ${value.toFixed(2)}
                  </text>`;
        }
      }
    }
    
    svg += '</svg>';
    return svg;
  }

  /**
   * Renderiza a formato ASCII para terminal
   */
  renderToASCII(heatmap: HeatmapData): string {
    const chars = ' ░▒▓█';
    let output = '  a b c d e f g h\n';
    
    for (let rank = 7; rank >= 0; rank--) {
      output += `${rank + 1} `;
      for (let file = 0; file < 8; file++) {
        const value = heatmap.data[rank][file];
        const charIndex = Math.min(chars.length - 1, Math.floor(value * chars.length));
        output += chars[charIndex] + ' ';
      }
      output += `${rank + 1}\n`;
    }
    
    output += '  a b c d e f g h';
    return output;
  }

  /**
   * Convierte valor a color según esquema
   */
  private valueToColor(value: number, min: number, max: number): string {
    // Normalizar valor a 0-1
    const normalized = max > min ? (value - min) / (max - min) : 0;
    
    switch (this.options.colorScheme) {
      case 'red-blue':
        return this.interpolateColor([0, 0, 255], [255, 0, 0], normalized);
      
      case 'green-red':
        return this.interpolateColor([0, 255, 0], [255, 0, 0], normalized);
      
      case 'grayscale':
        const gray = Math.floor(normalized * 255);
        return `rgb(${gray},${gray},${gray})`;
      
      case 'viridis':
        return this.viridisColor(normalized);
      
      default:
        return '#000000';
    }
  }

  private interpolateColor(c1: number[], c2: number[], t: number): string {
    const r = Math.floor(c1[0] + (c2[0] - c1[0]) * t);
    const g = Math.floor(c1[1] + (c2[1] - c1[1]) * t);
    const b = Math.floor(c1[2] + (c2[2] - c1[2]) * t);
    return `rgb(${r},${g},${b})`;
  }

  private viridisColor(t: number): string {
    // Aproximación del colormap viridis
    const r = Math.floor(68 + t * (253 - 68));
    const g = Math.floor(1 + t * (231 - 1));
    const b = Math.floor(84 + (t < 0.5 ? t * 2 * (168 - 84) : (1 - t) * 2 * 84));
    return `rgb(${r},${g},${b})`;
  }

  /**
   * Configura opciones
   */
  setOptions(options: Partial<HeatmapRenderOptions>): void {
    this.options = { ...this.options, ...options };
  }
}
