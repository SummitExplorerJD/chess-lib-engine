/**
 * Analizador Táctico de Ajedrez
 * 
 * Detecta patrones tácticos:
 * - Clavadas (pins)
 * - Horquillas (forks)
 * - Ataques descubiertos
 * - Ataques dobles
 * - Jaques descubiertos
 * - Rayos X
 * - Desviaciones
 * - Atracciones
 */

import {
  Color,
  PieceType,
  Position,
  positionsEqual,
  positionToNotation,
  isValidPosition
} from './types';
import { QuantumBoard } from './quantum-board';
import { QuantumPiece } from './quantum-piece';
import { MoveGenerator, GeneratedMove } from './move-generator';

// ============================================
// INTERFACES
// ============================================

export interface TacticalMotif {
  type: TacticType;
  attacker: string; // pieceId
  target: string | string[]; // pieceId(s)
  square?: Position;
  value: number; // Valor táctico estimado
  description: string;
  moves?: GeneratedMove[]; // Movimientos que ejecutan la táctica
}

export enum TacticType {
  PIN_ABSOLUTE = 'pin_absolute',       // Clavada absoluta (al rey)
  PIN_RELATIVE = 'pin_relative',       // Clavada relativa
  FORK = 'fork',                       // Horquilla
  DISCOVERED_ATTACK = 'discovered_attack', // Ataque descubierto
  DISCOVERED_CHECK = 'discovered_check',   // Jaque descubierto
  DOUBLE_CHECK = 'double_check',       // Jaque doble
  SKEWER = 'skewer',                   // Rayo X (inverso de clavada)
  DEFLECTION = 'deflection',           // Desviación
  ATTRACTION = 'attraction',           // Atracción
  OVERLOADING = 'overloading',         // Sobrecarga
  REMOVING_DEFENDER = 'removing_defender', // Eliminación del defensor
  BACK_RANK = 'back_rank',             // Mate de pasillo
  TRAPPED_PIECE = 'trapped_piece',     // Pieza atrapada
  ZUGZWANG = 'zugzwang'                // Zugzwang potencial
}

export interface TacticalAnalysis {
  tactics: TacticalMotif[];
  threats: TacticalMotif[];
  hangingPieces: Array<{ piece: QuantumPiece; attackers: string[] }>;
  undefendedPieces: Array<{ piece: QuantumPiece; position: Position }>;
  overloadedPieces: Array<{ piece: QuantumPiece; defending: string[] }>;
  score: number;
}

// ============================================
// VALORES DE PIEZAS
// ============================================

const PIECE_VALUES: Record<PieceType, number> = {
  [PieceType.PAWN]: 100,
  [PieceType.KNIGHT]: 320,
  [PieceType.BISHOP]: 330,
  [PieceType.ROOK]: 500,
  [PieceType.QUEEN]: 900,
  [PieceType.KING]: 20000
};

// ============================================
// CLASE: TacticalAnalyzer
// ============================================

export class TacticalAnalyzer {
  private board: QuantumBoard;
  private moveGenerator: MoveGenerator;

  constructor(board: QuantumBoard) {
    this.board = board;
    this.moveGenerator = new MoveGenerator(board);
  }

  setBoard(board: QuantumBoard): void {
    this.board = board;
    this.moveGenerator.setBoard(board);
  }

  // ============================================
  // ANÁLISIS COMPLETO
  // ============================================

  /**
   * Realiza un análisis táctico completo de la posición
   */
  analyze(color: Color): TacticalAnalysis {
    const enemyColor = color === Color.WHITE ? Color.BLACK : Color.WHITE;

    const analysis: TacticalAnalysis = {
      tactics: [],
      threats: [],
      hangingPieces: [],
      undefendedPieces: [],
      overloadedPieces: [],
      score: 0
    };

    // Detectar tácticas para el color que juega
    analysis.tactics.push(...this.detectPins(color));
    analysis.tactics.push(...this.detectForks(color));
    analysis.tactics.push(...this.detectDiscoveredAttacks(color));
    analysis.tactics.push(...this.detectSkewers(color));
    analysis.tactics.push(...this.detectTrappedPieces(color));

    // Detectar amenazas del oponente
    analysis.threats.push(...this.detectPins(enemyColor));
    analysis.threats.push(...this.detectForks(enemyColor));
    analysis.threats.push(...this.detectDiscoveredAttacks(enemyColor));

    // Detectar piezas colgando
    analysis.hangingPieces = this.findHangingPieces(color);
    
    // Detectar piezas sin defender
    analysis.undefendedPieces = this.findUndefendedPieces(color);

    // Detectar piezas sobrecargadas
    analysis.overloadedPieces = this.findOverloadedPieces(color);

    // Calcular score táctico
    analysis.score = this.calculateTacticalScore(analysis);

    return analysis;
  }

  // ============================================
  // DETECCIÓN DE CLAVADAS
  // ============================================

  /**
   * Detecta clavadas (pins)
   */
  detectPins(attackerColor: Color): TacticalMotif[] {
    const pins: TacticalMotif[] = [];
    const defenderColor = attackerColor === Color.WHITE ? Color.BLACK : Color.WHITE;

    // Buscar piezas deslizantes (alfil, torre, dama)
    const slidingPieces = this.board.getPiecesByColor(attackerColor)
      .filter(p => [PieceType.BISHOP, PieceType.ROOK, PieceType.QUEEN].includes(p.type));

    for (const attacker of slidingPieces) {
      for (const attackerPos of attacker.positions) {
        const directions = this.getSlidingDirections(attacker.type);
        
        for (const dir of directions) {
          const pinResult = this.checkPinInDirection(attacker, attackerPos, dir, defenderColor);
          if (pinResult) {
            pins.push(pinResult);
          }
        }
      }
    }

    return pins;
  }

  private getSlidingDirections(type: PieceType): Array<{ dx: number; dy: number }> {
    const diagonal = [
      { dx: 1, dy: 1 }, { dx: 1, dy: -1 },
      { dx: -1, dy: 1 }, { dx: -1, dy: -1 }
    ];
    const orthogonal = [
      { dx: 0, dy: 1 }, { dx: 0, dy: -1 },
      { dx: 1, dy: 0 }, { dx: -1, dy: 0 }
    ];

    switch (type) {
      case PieceType.BISHOP: return diagonal;
      case PieceType.ROOK: return orthogonal;
      case PieceType.QUEEN: return [...diagonal, ...orthogonal];
      default: return [];
    }
  }

  private checkPinInDirection(
    attacker: QuantumPiece,
    from: Position,
    dir: { dx: number; dy: number },
    defenderColor: Color
  ): TacticalMotif | null {
    let firstPiece: QuantumPiece | null = null;
    let firstPos: Position | null = null;
    let secondPiece: QuantumPiece | null = null;

    let current = { file: from.file + dir.dx, rank: from.rank + dir.dy };

    while (isValidPosition(current)) {
      const pieces = this.board.getPiecesAt(current);
      const targetPiece = pieces.find(p => p.color === defenderColor && p.getProbability(current) > 0.3);

      if (targetPiece) {
        if (!firstPiece) {
          firstPiece = targetPiece;
          firstPos = { ...current };
        } else {
          secondPiece = targetPiece;
          break;
        }
      } else if (pieces.find(p => p.color === attacker.color && p.getProbability(current) > 0.3)) {
        // Pieza amiga bloquea
        break;
      }

      current = { file: current.file + dir.dx, rank: current.rank + dir.dy };
    }

    // Verificar si hay clavada
    if (firstPiece && secondPiece && firstPos) {
      const isAbsolute = secondPiece.type === PieceType.KING;
      const value = PIECE_VALUES[firstPiece.type];

      return {
        type: isAbsolute ? TacticType.PIN_ABSOLUTE : TacticType.PIN_RELATIVE,
        attacker: attacker.id,
        target: [firstPiece.id, secondPiece.id],
        square: firstPos,
        value: isAbsolute ? value * 2 : value,
        description: isAbsolute 
          ? `Clavada absoluta: ${attacker.getSymbol()} clava ${firstPiece.getSymbol()} al rey`
          : `Clavada relativa: ${attacker.getSymbol()} clava ${firstPiece.getSymbol()} a ${secondPiece.getSymbol()}`
      };
    }

    return null;
  }

  // ============================================
  // DETECCIÓN DE HORQUILLAS
  // ============================================

  /**
   * Detecta horquillas (forks)
   */
  detectForks(attackerColor: Color): TacticalMotif[] {
    const forks: TacticalMotif[] = [];
    const defenderColor = attackerColor === Color.WHITE ? Color.BLACK : Color.WHITE;

    const attackerPieces = this.board.getPiecesByColor(attackerColor);
    const moves = this.moveGenerator.generateAllMoves(attackerColor, false);

    // Agrupar movimientos por destino
    const movesByDestination = new Map<string, GeneratedMove[]>();

    for (const move of moves) {
      if (Array.isArray(move.to)) continue;
      
      const key = `${move.to.file},${move.to.rank}`;
      if (!movesByDestination.has(key)) {
        movesByDestination.set(key, []);
      }
      movesByDestination.get(key)!.push(move);
    }

    // Verificar cada pieza y posición posible
    for (const piece of attackerPieces) {
      const possibleMoves = moves.filter(m => m.pieceId === piece.id);
      
      for (const move of possibleMoves) {
        if (Array.isArray(move.to)) continue;
        
        const targets = this.getAttacksFromPosition(piece, move.to, defenderColor);
        
        if (targets.length >= 2) {
          // Filtrar por piezas valiosas
          const valuableTargets = targets.filter(t => 
            PIECE_VALUES[t.type] >= PIECE_VALUES[PieceType.KNIGHT] || t.type === PieceType.KING
          );

          if (valuableTargets.length >= 2) {
            const totalValue = valuableTargets.reduce((sum, t) => 
              sum + PIECE_VALUES[t.type], 0
            );

            forks.push({
              type: TacticType.FORK,
              attacker: piece.id,
              target: valuableTargets.map(t => t.id),
              square: move.to,
              value: totalValue,
              description: `Horquilla: ${piece.getSymbol()} ataca ${valuableTargets.map(t => t.getSymbol()).join(' y ')}`,
              moves: [move]
            });
          }
        }
      }
    }

    return forks;
  }

  private getAttacksFromPosition(
    piece: QuantumPiece,
    position: Position,
    targetColor: Color
  ): QuantumPiece[] {
    const attacks: QuantumPiece[] = [];
    
    // Simular pieza en la posición
    const tempPiece = new QuantumPiece(
      'temp',
      piece.type,
      piece.color,
      position
    );

    // Generar ataques desde esa posición
    const attackMoves = this.moveGenerator.generateClassicalMoves(tempPiece, position);
    
    for (const move of attackMoves) {
      if (Array.isArray(move.to)) continue;
      
      const targets = this.board.getPiecesAt(move.to)
        .filter(p => p.color === targetColor && p.getProbability(move.to as Position) > 0.3);
      
      attacks.push(...targets);
    }

    return attacks;
  }

  // ============================================
  // DETECCIÓN DE ATAQUES DESCUBIERTOS
  // ============================================

  /**
   * Detecta ataques descubiertos
   */
  detectDiscoveredAttacks(attackerColor: Color): TacticalMotif[] {
    const discoveries: TacticalMotif[] = [];
    const defenderColor = attackerColor === Color.WHITE ? Color.BLACK : Color.WHITE;

    const slidingPieces = this.board.getPiecesByColor(attackerColor)
      .filter(p => [PieceType.BISHOP, PieceType.ROOK, PieceType.QUEEN].includes(p.type));

    for (const slider of slidingPieces) {
      for (const sliderPos of slider.positions) {
        const directions = this.getSlidingDirections(slider.type);
        
        for (const dir of directions) {
          const discovery = this.checkDiscoveredAttack(slider, sliderPos, dir, attackerColor, defenderColor);
          if (discovery) {
            discoveries.push(discovery);
          }
        }
      }
    }

    return discoveries;
  }

  private checkDiscoveredAttack(
    slider: QuantumPiece,
    sliderPos: Position,
    dir: { dx: number; dy: number },
    attackerColor: Color,
    defenderColor: Color
  ): TacticalMotif | null {
    let blocker: QuantumPiece | null = null;
    let blockerPos: Position | null = null;
    let target: QuantumPiece | null = null;

    let current = { file: sliderPos.file + dir.dx, rank: sliderPos.rank + dir.dy };

    while (isValidPosition(current)) {
      const pieces = this.board.getPiecesAt(current);
      
      // Buscar pieza amiga que bloquea
      const friendlyPiece = pieces.find(p => 
        p.color === attackerColor && 
        p.id !== slider.id && 
        p.getProbability(current) > 0.3
      );

      if (friendlyPiece && !blocker) {
        blocker = friendlyPiece;
        blockerPos = { ...current };
        current = { file: current.file + dir.dx, rank: current.rank + dir.dy };
        continue;
      }

      // Buscar pieza enemiga objetivo
      const enemyPiece = pieces.find(p => 
        p.color === defenderColor && 
        p.getProbability(current) > 0.3
      );

      if (enemyPiece && blocker) {
        target = enemyPiece;
        break;
      }

      if (friendlyPiece || enemyPiece) break;

      current = { file: current.file + dir.dx, rank: current.rank + dir.dy };
    }

    if (blocker && target && blockerPos) {
      // Verificar que el bloqueador puede moverse
      const blockerMoves = this.moveGenerator.generateClassicalMoves(blocker, blockerPos)
        .filter(m => !Array.isArray(m.to) && !positionsEqual(m.to, blockerPos!));

      if (blockerMoves.length > 0) {
        const isCheck = target.type === PieceType.KING;
        
        return {
          type: isCheck ? TacticType.DISCOVERED_CHECK : TacticType.DISCOVERED_ATTACK,
          attacker: slider.id,
          target: target.id,
          square: blockerPos,
          value: PIECE_VALUES[target.type] + (isCheck ? 500 : 0),
          description: isCheck
            ? `Jaque descubierto: ${blocker.getSymbol()} libera ataque de ${slider.getSymbol()} al rey`
            : `Ataque descubierto: ${blocker.getSymbol()} libera ataque de ${slider.getSymbol()} a ${target.getSymbol()}`,
          moves: blockerMoves
        };
      }
    }

    return null;
  }

  // ============================================
  // DETECCIÓN DE RAYOS X (SKEWERS)
  // ============================================

  /**
   * Detecta rayos X (skewers) - inverso de clavadas
   */
  detectSkewers(attackerColor: Color): TacticalMotif[] {
    const skewers: TacticalMotif[] = [];
    const defenderColor = attackerColor === Color.WHITE ? Color.BLACK : Color.WHITE;

    const slidingPieces = this.board.getPiecesByColor(attackerColor)
      .filter(p => [PieceType.BISHOP, PieceType.ROOK, PieceType.QUEEN].includes(p.type));

    for (const attacker of slidingPieces) {
      for (const attackerPos of attacker.positions) {
        const directions = this.getSlidingDirections(attacker.type);
        
        for (const dir of directions) {
          const skewer = this.checkSkewerInDirection(attacker, attackerPos, dir, defenderColor);
          if (skewer) {
            skewers.push(skewer);
          }
        }
      }
    }

    return skewers;
  }

  private checkSkewerInDirection(
    attacker: QuantumPiece,
    from: Position,
    dir: { dx: number; dy: number },
    defenderColor: Color
  ): TacticalMotif | null {
    let firstPiece: QuantumPiece | null = null;
    let firstPos: Position | null = null;
    let secondPiece: QuantumPiece | null = null;

    let current = { file: from.file + dir.dx, rank: from.rank + dir.dy };

    while (isValidPosition(current)) {
      const pieces = this.board.getPiecesAt(current);
      const targetPiece = pieces.find(p => p.color === defenderColor && p.getProbability(current) > 0.3);

      if (targetPiece) {
        if (!firstPiece) {
          firstPiece = targetPiece;
          firstPos = { ...current };
        } else {
          secondPiece = targetPiece;
          break;
        }
      } else if (pieces.find(p => p.color === attacker.color && p.getProbability(current) > 0.3)) {
        break;
      }

      current = { file: current.file + dir.dx, rank: current.rank + dir.dy };
    }

    // Rayo X: primera pieza más valiosa que la segunda
    if (firstPiece && secondPiece && firstPos) {
      const firstValue = PIECE_VALUES[firstPiece.type];
      const secondValue = PIECE_VALUES[secondPiece.type];

      if (firstValue > secondValue || firstPiece.type === PieceType.KING) {
        return {
          type: TacticType.SKEWER,
          attacker: attacker.id,
          target: [firstPiece.id, secondPiece.id],
          square: firstPos,
          value: secondValue,
          description: `Rayo X: ${attacker.getSymbol()} ataca ${firstPiece.getSymbol()}, forzando exponer ${secondPiece.getSymbol()}`
        };
      }
    }

    return null;
  }

  // ============================================
  // DETECCIÓN DE PIEZAS ATRAPADAS
  // ============================================

  /**
   * Detecta piezas atrapadas
   */
  detectTrappedPieces(observerColor: Color): TacticalMotif[] {
    const trapped: TacticalMotif[] = [];
    const targetColor = observerColor === Color.WHITE ? Color.BLACK : Color.WHITE;

    const targetPieces = this.board.getPiecesByColor(targetColor)
      .filter(p => p.type !== PieceType.PAWN && p.type !== PieceType.KING);

    for (const piece of targetPieces) {
      for (const pos of piece.positions) {
        if (piece.getProbability(pos) < 0.3) continue;

        const moves = this.moveGenerator.generateClassicalMoves(piece, pos);
        const safeMoves = moves.filter(m => {
          if (Array.isArray(m.to)) return false;
          return !this.isSquareAttacked(m.to, observerColor);
        });

        if (safeMoves.length === 0) {
          trapped.push({
            type: TacticType.TRAPPED_PIECE,
            attacker: 'position',
            target: piece.id,
            square: pos,
            value: PIECE_VALUES[piece.type],
            description: `Pieza atrapada: ${piece.getSymbol()} en ${positionToNotation(pos)}`
          });
        }
      }
    }

    return trapped;
  }

  // ============================================
  // PIEZAS COLGANDO Y SIN DEFENDER
  // ============================================

  /**
   * Encuentra piezas colgando (atacadas sin suficiente defensa)
   */
  findHangingPieces(color: Color): Array<{ piece: QuantumPiece; attackers: string[] }> {
    const hanging: Array<{ piece: QuantumPiece; attackers: string[] }> = [];
    const enemyColor = color === Color.WHITE ? Color.BLACK : Color.WHITE;

    for (const piece of this.board.getPiecesByColor(color)) {
      if (piece.type === PieceType.KING) continue;

      for (const pos of piece.positions) {
        if (piece.getProbability(pos) < 0.3) continue;

        const attackers = this.getAttackersOfSquare(pos, enemyColor);
        const defenders = this.getAttackersOfSquare(pos, color);

        if (attackers.length > 0 && defenders.length === 0) {
          hanging.push({
            piece,
            attackers: attackers.map(a => a.id)
          });
        }
      }
    }

    return hanging;
  }

  /**
   * Encuentra piezas sin defender
   */
  findUndefendedPieces(color: Color): Array<{ piece: QuantumPiece; position: Position }> {
    const undefended: Array<{ piece: QuantumPiece; position: Position }> = [];

    for (const piece of this.board.getPiecesByColor(color)) {
      if (piece.type === PieceType.KING) continue;

      for (const pos of piece.positions) {
        if (piece.getProbability(pos) < 0.3) continue;

        const defenders = this.getAttackersOfSquare(pos, color);

        if (defenders.length === 0) {
          undefended.push({ piece, position: pos });
        }
      }
    }

    return undefended;
  }

  /**
   * Encuentra piezas sobrecargadas (defendiendo múltiples piezas)
   */
  findOverloadedPieces(color: Color): Array<{ piece: QuantumPiece; defending: string[] }> {
    const overloaded: Array<{ piece: QuantumPiece; defending: string[] }> = [];

    for (const defender of this.board.getPiecesByColor(color)) {
      const defending: string[] = [];

      for (const pos of defender.positions) {
        if (defender.getProbability(pos) < 0.3) continue;

        // Obtener piezas que este defender protege
        const moves = this.moveGenerator.generateClassicalMoves(defender, pos);
        
        for (const move of moves) {
          if (Array.isArray(move.to)) continue;
          
          const piecesAtSquare = this.board.getPiecesAt(move.to)
            .filter(p => p.color === color && p.id !== defender.id);

          for (const protected_ of piecesAtSquare) {
            if (!defending.includes(protected_.id)) {
              defending.push(protected_.id);
            }
          }
        }
      }

      if (defending.length >= 2) {
        // Verificar si las piezas defendidas son importantes
        const valuableDefending = defending.filter(id => {
          const piece = this.board.getPiece(id);
          return piece && PIECE_VALUES[piece.type] >= PIECE_VALUES[PieceType.KNIGHT];
        });

        if (valuableDefending.length >= 2) {
          overloaded.push({ piece: defender, defending: valuableDefending });
        }
      }
    }

    return overloaded;
  }

  // ============================================
  // UTILIDADES
  // ============================================

  /**
   * Verifica si una casilla está atacada
   */
  isSquareAttacked(position: Position, byColor: Color): boolean {
    const attackers = this.getAttackersOfSquare(position, byColor);
    return attackers.length > 0;
  }

  /**
   * Obtiene todas las piezas que atacan una casilla
   */
  getAttackersOfSquare(position: Position, attackerColor: Color): QuantumPiece[] {
    const attackers: QuantumPiece[] = [];
    const moves = this.moveGenerator.generateAllMoves(attackerColor, false);

    for (const move of moves) {
      if (Array.isArray(move.to)) continue;
      
      if (positionsEqual(move.to, position)) {
        const piece = this.board.getPiece(move.pieceId);
        if (piece && !attackers.includes(piece)) {
          attackers.push(piece);
        }
      }
    }

    return attackers;
  }

  /**
   * Calcula puntuación táctica
   */
  private calculateTacticalScore(analysis: TacticalAnalysis): number {
    let score = 0;

    // Sumar valor de tácticas encontradas
    for (const tactic of analysis.tactics) {
      score += tactic.value * 0.5; // 50% del valor porque es potencial
    }

    // Restar amenazas del oponente
    for (const threat of analysis.threats) {
      score -= threat.value * 0.5;
    }

    // Penalizar piezas colgando
    for (const hanging of analysis.hangingPieces) {
      score -= PIECE_VALUES[hanging.piece.type] * 0.8;
    }

    // Penalizar piezas sin defender (menor)
    for (const undefended of analysis.undefendedPieces) {
      score -= PIECE_VALUES[undefended.piece.type] * 0.2;
    }

    return score;
  }

  /**
   * Genera reporte de análisis táctico
   */
  generateReport(analysis: TacticalAnalysis, color: Color): string {
    const lines: string[] = [];
    const colorName = color === Color.WHITE ? 'Blancas' : 'Negras';

    lines.push(`=== Análisis Táctico para ${colorName} ===\n`);

    if (analysis.tactics.length > 0) {
      lines.push('📌 Tácticas disponibles:');
      for (const tactic of analysis.tactics) {
        lines.push(`  • ${tactic.description} (valor: ${tactic.value})`);
      }
      lines.push('');
    }

    if (analysis.threats.length > 0) {
      lines.push('⚠️ Amenazas del oponente:');
      for (const threat of analysis.threats) {
        lines.push(`  • ${threat.description}`);
      }
      lines.push('');
    }

    if (analysis.hangingPieces.length > 0) {
      lines.push('🔴 Piezas colgando:');
      for (const hanging of analysis.hangingPieces) {
        lines.push(`  • ${hanging.piece.getSymbol()} atacada por ${hanging.attackers.length} pieza(s)`);
      }
      lines.push('');
    }

    if (analysis.overloadedPieces.length > 0) {
      lines.push('⚡ Piezas sobrecargadas:');
      for (const overloaded of analysis.overloadedPieces) {
        lines.push(`  • ${overloaded.piece.getSymbol()} defiende ${overloaded.defending.length} piezas`);
      }
      lines.push('');
    }

    lines.push(`📊 Score táctico: ${analysis.score > 0 ? '+' : ''}${analysis.score.toFixed(0)}`);

    return lines.join('\n');
  }
}
