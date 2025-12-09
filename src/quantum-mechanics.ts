/**
 * Mecánicas Cuánticas Avanzadas
 * 
 * Implementa:
 * - Tunelización cuántica
 * - Interferencia cuántica  
 * - Decoherencia temporal
 * - Observador cuántico
 */

import {
  Color,
  PieceType,
  Position,
  QuantumMoveType,
  positionsEqual,
  positionToNotation,
  isValidPosition
} from './types';
import { QuantumBoard } from './quantum-board';
import { QuantumPiece } from './quantum-piece';
import { GeneratedMove } from './move-generator';
import { Complex } from './quantum-state';

// ============================================
// INTERFACES Y TIPOS
// ============================================

export interface TunnelingResult {
  success: boolean;
  pieceId: string;
  from: Position;
  to: Position;
  throughPieces: string[]; // IDs de piezas atravesadas
  probability: number;
  message: string;
}

export interface InterferenceResult {
  pieceId: string;
  position: Position;
  originalProbability: number;
  newProbability: number;
  type: 'constructive' | 'destructive';
}

export interface DecoherenceConfig {
  enabled: boolean;
  maxTurnsInSuperposition: number;
  decayRate: number; // Probabilidad de colapso por turno
  autoCollapse: boolean;
}

export interface ObserverResult {
  position: Position;
  piecesFound: Array<{
    pieceId: string;
    type: PieceType;
    color: Color;
    probability: number;
    collapsed: boolean;
  }>;
  totalProbability: number;
}

export interface QuantumMechanicsConfig {
  tunneling: {
    enabled: boolean;
    maxDistance: number; // Máxima distancia de túnel
    baseProbability: number; // Probabilidad base (decrece con distancia)
    allowedPieces: PieceType[]; // Piezas que pueden tunelizar
  };
  interference: {
    enabled: boolean;
    constructiveThreshold: number; // Umbral para interferencia constructiva
    destructiveThreshold: number; // Umbral para interferencia destructiva
  };
  decoherence: DecoherenceConfig;
  observer: {
    enabled: boolean;
    costMove: boolean; // Si observar cuesta un turno
  };
}

// Configuración por defecto
export const DEFAULT_QUANTUM_MECHANICS_CONFIG: QuantumMechanicsConfig = {
  tunneling: {
    enabled: false,
    maxDistance: 2,
    baseProbability: 0.3,
    allowedPieces: [PieceType.KNIGHT, PieceType.BISHOP, PieceType.QUEEN]
  },
  interference: {
    enabled: true,
    constructiveThreshold: 0.7,
    destructiveThreshold: 0.3
  },
  decoherence: {
    enabled: false,
    maxTurnsInSuperposition: 5,
    decayRate: 0.1,
    autoCollapse: true
  },
  observer: {
    enabled: true,
    costMove: false
  }
};

// ============================================
// CLASE: QuantumMechanics
// ============================================

export class QuantumMechanics {
  private config: QuantumMechanicsConfig;
  private superpositionTurns: Map<string, number>; // pieceId -> turnos en superposición
  private currentTurn: number;

  constructor(config?: Partial<QuantumMechanicsConfig>) {
    this.config = this.mergeConfig(DEFAULT_QUANTUM_MECHANICS_CONFIG, config);
    this.superpositionTurns = new Map();
    this.currentTurn = 0;
  }

  private mergeConfig(
    defaultConfig: QuantumMechanicsConfig, 
    overrides?: Partial<QuantumMechanicsConfig>
  ): QuantumMechanicsConfig {
    if (!overrides) return { ...defaultConfig };
    
    return {
      tunneling: { ...defaultConfig.tunneling, ...overrides.tunneling },
      interference: { ...defaultConfig.interference, ...overrides.interference },
      decoherence: { ...defaultConfig.decoherence, ...overrides.decoherence },
      observer: { ...defaultConfig.observer, ...overrides.observer }
    };
  }

  // ============================================
  // TUNELIZACIÓN CUÁNTICA
  // ============================================

  /**
   * Verifica si una pieza puede tunelizar a una posición
   */
  canTunnel(
    board: QuantumBoard, 
    piece: QuantumPiece, 
    from: Position, 
    to: Position
  ): { canTunnel: boolean; probability: number; blockers: string[] } {
    if (!this.config.tunneling.enabled) {
      return { canTunnel: false, probability: 0, blockers: [] };
    }

    // Verificar si la pieza puede tunelizar
    if (!this.config.tunneling.allowedPieces.includes(piece.type)) {
      return { canTunnel: false, probability: 0, blockers: [] };
    }

    // Calcular distancia
    const distance = Math.max(
      Math.abs(to.file - from.file),
      Math.abs(to.rank - from.rank)
    );

    if (distance > this.config.tunneling.maxDistance) {
      return { canTunnel: false, probability: 0, blockers: [] };
    }

    // Encontrar piezas bloqueadoras en el camino
    const blockers = this.findBlockingPieces(board, from, to);
    
    if (blockers.length === 0) {
      // No hay bloqueo, no necesita tunelizar
      return { canTunnel: false, probability: 0, blockers: [] };
    }

    // Calcular probabilidad de túnel
    // Decrece exponencialmente con la distancia y número de bloqueadores
    const probability = this.config.tunneling.baseProbability * 
      Math.pow(0.5, distance - 1) * 
      Math.pow(0.7, blockers.length);

    return {
      canTunnel: probability > 0.05,
      probability,
      blockers
    };
  }

  /**
   * Encuentra piezas en el camino entre dos posiciones
   */
  private findBlockingPieces(board: QuantumBoard, from: Position, to: Position): string[] {
    const blockers: string[] = [];
    
    const dx = Math.sign(to.file - from.file);
    const dy = Math.sign(to.rank - from.rank);
    
    let current = { file: from.file + dx, rank: from.rank + dy };
    
    while (!positionsEqual(current, to)) {
      if (!isValidPosition(current)) break;
      
      const pieces = board.getPiecesAt(current);
      for (const piece of pieces) {
        if (piece.getProbability(current) > 0.1) {
          blockers.push(piece.id);
        }
      }
      
      current = { file: current.file + dx, rank: current.rank + dy };
    }
    
    return blockers;
  }

  /**
   * Ejecuta un movimiento de tunelización
   */
  executeTunneling(
    board: QuantumBoard,
    piece: QuantumPiece,
    from: Position,
    to: Position
  ): TunnelingResult {
    const tunnelCheck = this.canTunnel(board, piece, from, to);
    
    if (!tunnelCheck.canTunnel) {
      return {
        success: false,
        pieceId: piece.id,
        from,
        to,
        throughPieces: [],
        probability: 0,
        message: 'No se puede tunelizar a esa posición'
      };
    }

    // Determinar si el túnel tiene éxito
    const roll = Math.random();
    const success = roll < tunnelCheck.probability;

    if (success) {
      // Mover la pieza
      piece.classicalMove(from, to);
      
      return {
        success: true,
        pieceId: piece.id,
        from,
        to,
        throughPieces: tunnelCheck.blockers,
        probability: tunnelCheck.probability,
        message: `¡Tunelización exitosa! La pieza atravesó ${tunnelCheck.blockers.length} pieza(s)`
      };
    } else {
      // El túnel falla, la pieza se queda donde está
      return {
        success: false,
        pieceId: piece.id,
        from,
        to,
        throughPieces: tunnelCheck.blockers,
        probability: tunnelCheck.probability,
        message: `Tunelización fallida (probabilidad: ${Math.round(tunnelCheck.probability * 100)}%)`
      };
    }
  }

  /**
   * Genera movimientos de tunelización para una pieza
   */
  generateTunnelingMoves(board: QuantumBoard, piece: QuantumPiece, from: Position): GeneratedMove[] {
    const moves: GeneratedMove[] = [];
    
    if (!this.config.tunneling.enabled) return moves;
    if (!this.config.tunneling.allowedPieces.includes(piece.type)) return moves;

    // Buscar posiciones alcanzables por túnel
    for (let file = 0; file < 8; file++) {
      for (let rank = 0; rank < 8; rank++) {
        const to: Position = { file, rank };
        if (positionsEqual(from, to)) continue;
        
        const tunnelCheck = this.canTunnel(board, piece, from, to);
        
        if (tunnelCheck.canTunnel) {
          moves.push({
            type: QuantumMoveType.QUANTUM_CAPTURE, // Reutilizamos para túnel
            pieceId: piece.id,
            from,
            to,
            probability: tunnelCheck.probability,
            notation: `${positionToNotation(from)}⟿${positionToNotation(to)}`,
            isQuantum: true
          });
        }
      }
    }
    
    return moves;
  }

  // ============================================
  // INTERFERENCIA CUÁNTICA
  // ============================================

  /**
   * Calcula la interferencia entre estados superpuestos
   */
  calculateInterference(board: QuantumBoard, position: Position): InterferenceResult[] {
    const results: InterferenceResult[] = [];
    
    if (!this.config.interference.enabled) return results;

    const pieces = board.getPiecesAt(position);
    
    for (const piece of pieces) {
      if (!piece.isSuperposed) continue;
      
      const originalProb = piece.getProbability(position);
      
      // Buscar otras posiciones de la misma pieza
      const otherPositions = piece.positions.filter(p => !positionsEqual(p, position));
      
      // Calcular interferencia basada en cercanía de otras posiciones
      let interferenceEffect = 0;
      
      for (const otherPos of otherPositions) {
        const distance = Math.sqrt(
          Math.pow(position.file - otherPos.file, 2) +
          Math.pow(position.rank - otherPos.rank, 2)
        );
        
        // Interferencia más fuerte cuando las posiciones están cerca
        if (distance <= 2) {
          const otherProb = piece.getProbability(otherPos);
          
          // Determinar tipo de interferencia basado en paridad
          const parity = (position.file + position.rank + otherPos.file + otherPos.rank) % 2;
          
          if (parity === 0) {
            // Interferencia constructiva
            interferenceEffect += otherProb * 0.1;
          } else {
            // Interferencia destructiva
            interferenceEffect -= otherProb * 0.1;
          }
        }
      }
      
      // Aplicar límites
      const newProb = Math.max(0.01, Math.min(0.99, originalProb + interferenceEffect));
      
      if (Math.abs(newProb - originalProb) > 0.01) {
        results.push({
          pieceId: piece.id,
          position,
          originalProbability: originalProb,
          newProbability: newProb,
          type: newProb > originalProb ? 'constructive' : 'destructive'
        });
      }
    }
    
    return results;
  }

  /**
   * Aplica efectos de interferencia a todas las piezas superpuestas
   */
  applyInterference(board: QuantumBoard): InterferenceResult[] {
    const allResults: InterferenceResult[] = [];
    
    if (!this.config.interference.enabled) return allResults;

    for (const piece of board.getAllActivePieces()) {
      if (!piece.isSuperposed) continue;
      
      for (const pos of piece.positions) {
        const results = this.calculateInterference(board, pos);
        allResults.push(...results);
      }
    }
    
    // Aplicar cambios de probabilidad
    for (const result of allResults) {
      const piece = board.getPiece(result.pieceId);
      if (piece) {
        // Modificar amplitud para reflejar nueva probabilidad
        // Usamos setComponent para actualizar la probabilidad
        const currentAmplitude = piece.quantumState.getAmplitude(result.position);
        const newAmplitude = new Complex(
          Math.sqrt(result.newProbability) * Math.cos(currentAmplitude.phase()),
          Math.sqrt(result.newProbability) * Math.sin(currentAmplitude.phase())
        );
        piece.quantumState.setComponent(result.position, newAmplitude);
        piece.quantumState.normalize();
      }
    }
    
    return allResults;
  }

  // ============================================
  // DECOHERENCIA TEMPORAL
  // ============================================

  /**
   * Registra que una pieza entra en superposición
   */
  registerSuperposition(pieceId: string): void {
    if (!this.config.decoherence.enabled) return;
    this.superpositionTurns.set(pieceId, this.currentTurn);
  }

  /**
   * Elimina el registro de superposición
   */
  unregisterSuperposition(pieceId: string): void {
    this.superpositionTurns.delete(pieceId);
  }

  /**
   * Avanza el turno y verifica decoherencia
   */
  advanceTurn(board: QuantumBoard): { collapsed: string[]; decayed: string[] } {
    this.currentTurn++;
    
    const collapsed: string[] = [];
    const decayed: string[] = [];
    
    if (!this.config.decoherence.enabled) {
      return { collapsed, decayed };
    }

    for (const [pieceId, startTurn] of this.superpositionTurns) {
      const turnsInSuperposition = this.currentTurn - startTurn;
      const piece = board.getPiece(pieceId);
      
      if (!piece || !piece.isSuperposed) {
        this.superpositionTurns.delete(pieceId);
        continue;
      }

      // Verificar colapso automático por tiempo máximo
      if (turnsInSuperposition >= this.config.decoherence.maxTurnsInSuperposition) {
        if (this.config.decoherence.autoCollapse) {
          board.collapsePiece(pieceId);
          collapsed.push(pieceId);
          this.superpositionTurns.delete(pieceId);
        }
        continue;
      }

      // Verificar decay probabilístico
      const decayProb = this.config.decoherence.decayRate * turnsInSuperposition;
      if (Math.random() < decayProb) {
        // Reducir probabilidades uniformemente (simular decoherencia)
        // Aplicar factor de decay a todas las amplitudes
        const decayFactor = 0.9;
        for (const pos of piece.positions) {
          const currentAmplitude = piece.quantumState.getAmplitude(pos);
          const newAmplitude = currentAmplitude.scale(decayFactor);
          piece.quantumState.setComponent(pos, newAmplitude);
        }
        piece.quantumState.normalize();
        decayed.push(pieceId);
      }
    }
    
    return { collapsed, decayed };
  }

  /**
   * Obtiene el tiempo restante antes de colapso automático
   */
  getTurnsUntilCollapse(pieceId: string): number | null {
    if (!this.config.decoherence.enabled) return null;
    
    const startTurn = this.superpositionTurns.get(pieceId);
    if (startTurn === undefined) return null;
    
    return this.config.decoherence.maxTurnsInSuperposition - (this.currentTurn - startTurn);
  }

  // ============================================
  // OBSERVADOR CUÁNTICO
  // ============================================

  /**
   * Observa una casilla sin mover
   * Puede causar colapso parcial
   */
  observe(board: QuantumBoard, position: Position, forceCollapse: boolean = false): ObserverResult {
    const result: ObserverResult = {
      position,
      piecesFound: [],
      totalProbability: 0
    };
    
    if (!this.config.observer.enabled && !forceCollapse) {
      return result;
    }

    const pieces = board.getPiecesAt(position);
    
    for (const piece of pieces) {
      const probability = piece.getProbability(position);
      
      if (probability > 0) {
        let collapsed = false;
        
        // Si se fuerza colapso o la probabilidad es alta
        if (forceCollapse || probability > 0.8) {
          // Determinar si colapsa aquí
          const roll = Math.random();
          if (roll < probability) {
            // Colapsa en esta posición - limpiar otras posiciones
            for (const pos of piece.positions) {
              if (!positionsEqual(pos, position)) {
                piece.quantumState.removePosition(pos);
              }
            }
            piece.quantumState.setComponent(position, Complex.ONE);
            collapsed = true;
          } else if (forceCollapse) {
            // Colapsa en otra posición
            const otherPos = piece.positions.find(p => !positionsEqual(p, position));
            if (otherPos) {
              for (const pos of piece.positions) {
                if (!positionsEqual(pos, otherPos)) {
                  piece.quantumState.removePosition(pos);
                }
              }
              piece.quantumState.setComponent(otherPos, Complex.ONE);
              collapsed = true;
            }
          }
        }
        
        result.piecesFound.push({
          pieceId: piece.id,
          type: piece.type,
          color: piece.color,
          probability: collapsed ? (piece.canBeAt(position) ? 1 : 0) : probability,
          collapsed
        });
        
        result.totalProbability += probability;
      }
    }
    
    return result;
  }

  /**
   * Genera movimiento de observación
   */
  generateObserveMove(position: Position): GeneratedMove {
    return {
      type: QuantumMoveType.MEASURE,
      pieceId: 'observer',
      from: position,
      to: position,
      notation: `O(${positionToNotation(position)})`,
      isQuantum: true
    };
  }

  // ============================================
  // CONFIGURACIÓN Y UTILIDADES
  // ============================================

  getConfig(): QuantumMechanicsConfig {
    return { ...this.config };
  }

  setConfig(config: Partial<QuantumMechanicsConfig>): void {
    this.config = this.mergeConfig(this.config, config);
  }

  getCurrentTurn(): number {
    return this.currentTurn;
  }

  reset(): void {
    this.superpositionTurns.clear();
    this.currentTurn = 0;
  }

  /**
   * Obtiene estadísticas de mecánicas cuánticas
   */
  getStatistics(board: QuantumBoard): {
    piecesInSuperposition: number;
    averageTurnsInSuperposition: number;
    piecesNearCollapse: number;
  } {
    let totalTurns = 0;
    let count = 0;
    let nearCollapse = 0;

    for (const [pieceId, startTurn] of this.superpositionTurns) {
      const turns = this.currentTurn - startTurn;
      totalTurns += turns;
      count++;
      
      if (this.config.decoherence.enabled && 
          turns >= this.config.decoherence.maxTurnsInSuperposition - 1) {
        nearCollapse++;
      }
    }

    return {
      piecesInSuperposition: count,
      averageTurnsInSuperposition: count > 0 ? totalTurns / count : 0,
      piecesNearCollapse: nearCollapse
    };
  }
}

// ============================================
// EXTENSIÓN: QuantumMoveType adicional
// ============================================

export enum AdvancedQuantumMoveType {
  TUNNEL = 'tunnel',
  OBSERVE = 'observe',
  INTERFERE = 'interfere'
}
