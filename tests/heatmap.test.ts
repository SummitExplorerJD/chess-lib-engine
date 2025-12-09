/**
 * Tests para Heatmap
 */

import { HeatmapGenerator, HeatmapRenderer, HeatmapType } from '../src/heatmap';
import { QuantumChessEngine } from '../src/quantum-engine';
import { Color } from '../src/types';

describe('HeatmapGenerator - Creación', () => {
  test('crear generador con configuración por defecto', () => {
    const generator = new HeatmapGenerator();
    
    expect(generator).toBeDefined();
  });

  test('crear generador con configuración personalizada', () => {
    const generator = new HeatmapGenerator({
      includeQuantumProbabilities: false,
      smoothing: true
    });
    
    expect(generator).toBeDefined();
  });
});

describe('HeatmapGenerator - Control', () => {
  test('genera heatmap de control', () => {
    const engine = new QuantumChessEngine();
    engine.newGame();
    const generator = new HeatmapGenerator();
    
    const heatmap = generator.generateControlHeatmap(engine, Color.WHITE);
    
    expect(heatmap).toBeDefined();
    expect(heatmap.type).toBe(HeatmapType.CONTROL);
    expect(heatmap.data).toBeDefined();
    expect(heatmap.data.length).toBe(8);
    expect(heatmap.data[0].length).toBe(8);
  });

  test('genera heatmap de control para ambos colores', () => {
    const engine = new QuantumChessEngine();
    engine.newGame();
    const generator = new HeatmapGenerator();
    
    const heatmap = generator.generateControlHeatmap(engine, 'both');
    
    expect(heatmap.color).toBe('both');
  });
});

describe('HeatmapGenerator - Ataques', () => {
  test('genera heatmap de ataques', () => {
    const engine = new QuantumChessEngine();
    engine.newGame();
    const generator = new HeatmapGenerator();
    
    const heatmap = generator.generateAttackHeatmap(engine, Color.WHITE);
    
    expect(heatmap).toBeDefined();
    expect(heatmap.type).toBe(HeatmapType.ATTACK);
  });

  test('genera heatmap de ataques para negro', () => {
    const engine = new QuantumChessEngine();
    engine.newGame();
    const generator = new HeatmapGenerator();
    
    const heatmap = generator.generateAttackHeatmap(engine, Color.BLACK);
    
    expect(heatmap).toBeDefined();
  });
});

describe('HeatmapGenerator - Movilidad', () => {
  test('genera heatmap de movilidad', () => {
    const engine = new QuantumChessEngine();
    engine.newGame();
    const generator = new HeatmapGenerator();
    
    const heatmap = generator.generateMobilityHeatmap(engine, Color.WHITE);
    
    expect(heatmap).toBeDefined();
    expect(heatmap.type).toBe(HeatmapType.MOBILITY);
  });
});

describe('HeatmapGenerator - Defensa', () => {
  test('genera heatmap de defensa', () => {
    const engine = new QuantumChessEngine();
    engine.newGame();
    const generator = new HeatmapGenerator();
    
    const heatmap = generator.generateDefenseHeatmap(engine, Color.WHITE);
    
    expect(heatmap).toBeDefined();
    expect(heatmap.type).toBe(HeatmapType.DEFENSE);
  });
});

describe('HeatmapGenerator - Cuántico', () => {
  test('genera heatmap de probabilidad cuántica', () => {
    const engine = new QuantumChessEngine();
    engine.newGame();
    const generator = new HeatmapGenerator();
    
    const heatmap = generator.generateQuantumHeatmap(engine);
    
    expect(heatmap).toBeDefined();
    expect(heatmap.type).toBe(HeatmapType.QUANTUM_PROBABILITY);
  });
});

describe('HeatmapGenerator - Estructura de datos', () => {
  test('heatmap tiene valores numéricos', () => {
    const engine = new QuantumChessEngine();
    engine.newGame();
    const generator = new HeatmapGenerator();
    
    const heatmap = generator.generateControlHeatmap(engine, Color.WHITE);
    
    for (const row of heatmap.data) {
      for (const value of row) {
        expect(typeof value).toBe('number');
      }
    }
  });

  test('heatmap tiene maxValue y minValue', () => {
    const engine = new QuantumChessEngine();
    engine.newGame();
    const generator = new HeatmapGenerator();
    
    const heatmap = generator.generateControlHeatmap(engine, Color.WHITE);
    
    expect(typeof heatmap.maxValue).toBe('number');
    expect(typeof heatmap.minValue).toBe('number');
  });
});

describe('HeatmapRenderer - Creación', () => {
  test('crear renderer con configuración por defecto', () => {
    const renderer = new HeatmapRenderer();
    
    expect(renderer).toBeDefined();
  });
});

describe('HeatmapRenderer - Renderizado', () => {
  test('renderiza heatmap a SVG', () => {
    const engine = new QuantumChessEngine();
    engine.newGame();
    const generator = new HeatmapGenerator();
    const renderer = new HeatmapRenderer();
    
    const heatmap = generator.generateControlHeatmap(engine, Color.WHITE);
    const output = renderer.renderToSVG(heatmap);
    
    expect(output).toBeDefined();
    expect(typeof output).toBe('string');
  });

  test('renderiza heatmap a texto ASCII', () => {
    const engine = new QuantumChessEngine();
    engine.newGame();
    const generator = new HeatmapGenerator();
    const renderer = new HeatmapRenderer();
    
    const heatmap = generator.generateControlHeatmap(engine, Color.WHITE);
    const output = renderer.renderToASCII(heatmap);
    
    expect(output).toBeDefined();
    expect(output).toContain('a'); // Debería tener coordenadas
  });
});
