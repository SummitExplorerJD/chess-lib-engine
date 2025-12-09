/**
 * Clase para manejar números complejos y operaciones cuánticas
 */

import { ComplexNumber } from './types';

export class Complex implements ComplexNumber {
  real: number;
  imaginary: number;

  constructor(real: number = 0, imaginary: number = 0) {
    this.real = real;
    this.imaginary = imaginary;
  }

  // Magnitud al cuadrado (probabilidad)
  magnitudeSquared(): number {
    return this.real * this.real + this.imaginary * this.imaginary;
  }

  // Magnitud (módulo)
  magnitude(): number {
    return Math.sqrt(this.magnitudeSquared());
  }

  // Fase del número complejo
  phase(): number {
    return Math.atan2(this.imaginary, this.real);
  }

  // Conjugado complejo
  conjugate(): Complex {
    return new Complex(this.real, -this.imaginary);
  }

  // Suma
  add(other: Complex): Complex {
    return new Complex(
      this.real + other.real,
      this.imaginary + other.imaginary
    );
  }

  // Resta
  subtract(other: Complex): Complex {
    return new Complex(
      this.real - other.real,
      this.imaginary - other.imaginary
    );
  }

  // Multiplicación
  multiply(other: Complex): Complex {
    return new Complex(
      this.real * other.real - this.imaginary * other.imaginary,
      this.real * other.imaginary + this.imaginary * other.real
    );
  }

  // División
  divide(other: Complex): Complex {
    const denominator = other.magnitudeSquared();
    if (denominator === 0) {
      throw new Error('División por cero');
    }
    return new Complex(
      (this.real * other.real + this.imaginary * other.imaginary) / denominator,
      (this.imaginary * other.real - this.real * other.imaginary) / denominator
    );
  }

  // Multiplicar por escalar
  scale(scalar: number): Complex {
    return new Complex(this.real * scalar, this.imaginary * scalar);
  }

  // Normalizar
  normalize(): Complex {
    const mag = this.magnitude();
    if (mag === 0) return new Complex(0, 0);
    return this.scale(1 / mag);
  }

  // Clonar
  clone(): Complex {
    return new Complex(this.real, this.imaginary);
  }

  // Comparar igualdad (con tolerancia)
  equals(other: Complex, tolerance: number = 1e-10): boolean {
    return (
      Math.abs(this.real - other.real) < tolerance &&
      Math.abs(this.imaginary - other.imaginary) < tolerance
    );
  }

  // Representación como string
  toString(): string {
    if (this.imaginary === 0) return `${this.real}`;
    if (this.real === 0) return `${this.imaginary}i`;
    const sign = this.imaginary >= 0 ? '+' : '';
    return `${this.real}${sign}${this.imaginary}i`;
  }

  // Crear desde forma polar
  static fromPolar(magnitude: number, phase: number): Complex {
    return new Complex(
      magnitude * Math.cos(phase),
      magnitude * Math.sin(phase)
    );
  }

  // Constantes útiles
  static readonly ZERO = new Complex(0, 0);
  static readonly ONE = new Complex(1, 0);
  static readonly I = new Complex(0, 1);
  static readonly SQRT_HALF = new Complex(Math.SQRT1_2, 0);
}

/**
 * Clase para manejar el estado cuántico de una pieza
 * Representa una superposición de posiciones con amplitudes complejas
 */
import { Position, QuantumStateComponent, positionsEqual, clonePosition } from './types';

export class QuantumState {
  private components: Map<string, { position: Position; amplitude: Complex }>;

  constructor() {
    this.components = new Map();
  }

  // Clave única para una posición
  private positionKey(pos: Position): string {
    return `${pos.file},${pos.rank}`;
  }

  // Agregar o actualizar un componente del estado
  setComponent(position: Position, amplitude: Complex): void {
    const key = this.positionKey(position);
    if (amplitude.magnitudeSquared() < 1e-10) {
      this.components.delete(key);
    } else {
      this.components.set(key, { position: clonePosition(position), amplitude: amplitude.clone() });
    }
  }

  // Obtener amplitud en una posición
  getAmplitude(position: Position): Complex {
    const key = this.positionKey(position);
    const component = this.components.get(key);
    return component ? component.amplitude.clone() : Complex.ZERO;
  }

  // Obtener probabilidad en una posición
  getProbability(position: Position): number {
    return this.getAmplitude(position).magnitudeSquared();
  }

  // Obtener todas las posiciones con probabilidad no nula
  getPositions(): Position[] {
    return Array.from(this.components.values()).map(c => clonePosition(c.position));
  }

  // Obtener todos los componentes
  getComponents(): QuantumStateComponent[] {
    return Array.from(this.components.values()).map(c => ({
      position: clonePosition(c.position),
      amplitude: { real: c.amplitude.real, imaginary: c.amplitude.imaginary }
    }));
  }

  // Alias para getComponents (compatibilidad)
  get states(): QuantumStateComponent[] {
    return this.getComponents();
  }

  // Número de posiciones en superposición
  get superpositionCount(): number {
    return this.components.size;
  }

  // Verificar si está en una sola posición (estado clásico)
  isClassical(): boolean {
    return this.components.size === 1;
  }

  // Normalizar el estado (suma de probabilidades = 1)
  normalize(): void {
    const totalProbability = Array.from(this.components.values())
      .reduce((sum, c) => sum + c.amplitude.magnitudeSquared(), 0);
    
    if (totalProbability === 0) return;
    
    const normFactor = 1 / Math.sqrt(totalProbability);
    for (const component of this.components.values()) {
      component.amplitude = component.amplitude.scale(normFactor);
    }
  }

  // Colapsar el estado a una posición específica basándose en probabilidades
  collapse(): Position | null {
    const components = Array.from(this.components.values());
    if (components.length === 0) return null;

    // Calcular probabilidad total
    const totalProb = components.reduce((sum, c) => sum + c.amplitude.magnitudeSquared(), 0);
    
    // Seleccionar basándose en probabilidad
    let random = Math.random() * totalProb;
    
    for (const component of components) {
      random -= component.amplitude.magnitudeSquared();
      if (random <= 0) {
        // Colapsar a esta posición
        const collapsedPos = clonePosition(component.position);
        this.components.clear();
        this.setComponent(collapsedPos, Complex.ONE);
        return collapsedPos;
      }
    }

    // Fallback: colapsar al último
    const lastComponent = components[components.length - 1];
    const collapsedPos = clonePosition(lastComponent.position);
    this.components.clear();
    this.setComponent(collapsedPos, Complex.ONE);
    return collapsedPos;
  }

  // Dividir el estado en superposición (para movimiento cuántico SPLIT)
  split(newPositions: Position[]): void {
    const amplitude = Complex.fromPolar(1 / Math.sqrt(newPositions.length), 0);
    this.components.clear();
    for (const pos of newPositions) {
      this.setComponent(pos, amplitude);
    }
  }

  // Verificar si hay probabilidad en una posición
  hasPosition(position: Position): boolean {
    const key = this.positionKey(position);
    return this.components.has(key);
  }

  // Remover una posición del estado
  removePosition(position: Position): void {
    const key = this.positionKey(position);
    this.components.delete(key);
    this.normalize();
  }

  // Clonar el estado
  clone(): QuantumState {
    const newState = new QuantumState();
    for (const component of this.components.values()) {
      newState.setComponent(component.position, component.amplitude.clone());
    }
    return newState;
  }

  // Crear estado clásico (una sola posición)
  static classical(position: Position): QuantumState {
    const state = new QuantumState();
    state.setComponent(position, Complex.ONE);
    return state;
  }

  // Crear estado en superposición uniforme
  static superposition(positions: Position[]): QuantumState {
    const state = new QuantumState();
    state.split(positions);
    return state;
  }
}
