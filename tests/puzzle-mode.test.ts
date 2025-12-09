/**
 * Tests para PuzzleMode
 */

import { 
  PuzzleManager,
  PuzzleDifficulty,
  PuzzleTheme,
  PuzzleGenerator
} from '../src/puzzle-mode';

import { Color } from '../src/types';

describe('PuzzleDifficulty enum', () => {
  test('tiene todos los niveles', () => {
    expect(PuzzleDifficulty.EASY).toBeDefined();
    expect(PuzzleDifficulty.MEDIUM).toBeDefined();
    expect(PuzzleDifficulty.HARD).toBeDefined();
    expect(PuzzleDifficulty.EXPERT).toBeDefined();
  });
});

describe('PuzzleTheme enum', () => {
  test('tiene temas tácticos', () => {
    expect(PuzzleTheme.FORK).toBeDefined();
    expect(PuzzleTheme.PIN).toBeDefined();
    expect(PuzzleTheme.SKEWER).toBeDefined();
  });

  test('tiene temas de mate', () => {
    expect(PuzzleTheme.BACK_RANK).toBeDefined();
    expect(PuzzleTheme.SMOTHERED_MATE).toBeDefined();
  });
});

describe('PuzzleManager - Creación', () => {
  test('crear manager', () => {
    const manager = new PuzzleManager();
    
    expect(manager).toBeDefined();
  });
});

describe('PuzzleManager - Obtener puzzles', () => {
  test('obtiene puzzles por dificultad', () => {
    const manager = new PuzzleManager();
    
    const easyPuzzles = manager.getPuzzlesByDifficulty(PuzzleDifficulty.EASY);
    
    expect(easyPuzzles).toBeDefined();
    expect(Array.isArray(easyPuzzles)).toBe(true);
  });

  test('obtiene puzzles por tema', () => {
    const manager = new PuzzleManager();
    
    const forkPuzzles = manager.getPuzzlesByTheme(PuzzleTheme.FORK);
    
    expect(forkPuzzles).toBeDefined();
    expect(Array.isArray(forkPuzzles)).toBe(true);
  });

  test('obtiene puzzles por rating', () => {
    const manager = new PuzzleManager();
    
    const puzzles = manager.getPuzzlesByRating(1000, 1500);
    
    expect(puzzles).toBeDefined();
    expect(Array.isArray(puzzles)).toBe(true);
  });

  test('obtiene puzzle aleatorio por dificultad', () => {
    const manager = new PuzzleManager();
    
    const puzzle = manager.getRandomPuzzleByDifficulty(PuzzleDifficulty.MEDIUM);
    
    // Puede ser null si no hay puzzles de esa dificultad
    expect(puzzle === null || puzzle !== undefined).toBe(true);
  });
});

describe('PuzzleManager - Dificultad', () => {
  test('getPuzzleDifficulty devuelve EASY para rating bajo', () => {
    const difficulty = PuzzleManager.getPuzzleDifficulty(1000);
    
    expect(difficulty).toBe(PuzzleDifficulty.EASY);
  });

  test('getPuzzleDifficulty devuelve EXPERT para rating alto', () => {
    const difficulty = PuzzleManager.getPuzzleDifficulty(2200);
    
    expect(difficulty).toBe(PuzzleDifficulty.EXPERT);
  });

  test('getDifficultyInfo devuelve info del rango', () => {
    const info = PuzzleManager.getDifficultyInfo(PuzzleDifficulty.MEDIUM);
    
    expect(info).toBeDefined();
    expect(info.min).toBeDefined();
    expect(info.max).toBeDefined();
  });
});

describe('PuzzleManager - Añadir puzzles', () => {
  test('addPuzzles añade puzzles personalizados', () => {
    const manager = new PuzzleManager();
    const customPuzzle = {
      id: 'custom-1',
      fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
      moves: ['e4'],
      rating: 1500,
      themes: [PuzzleTheme.FORK],
      solution: ['e4'],
      toMove: Color.WHITE,
      movesToWin: 1
    };
    
    manager.addPuzzles([customPuzzle]);
    
    // Debería añadir sin errores
    expect(manager).toBeDefined();
  });
});

describe('PuzzleManager - Progreso', () => {
  test('getProgress devuelve progreso', () => {
    const manager = new PuzzleManager();
    
    const progress = manager.getProgress();
    
    expect(progress).toBeDefined();
    expect(progress.puzzlesSolved).toBeDefined();
    expect(progress.currentRating).toBeDefined();
  });
});

describe('PuzzleGenerator - Creación', () => {
  test('crear generador', () => {
    const generator = new PuzzleGenerator();
    
    expect(generator).toBeDefined();
  });
});
