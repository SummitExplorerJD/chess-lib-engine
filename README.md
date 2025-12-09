# ⚛️ Motor de Ajedrez Cuántico

Un motor de ajedrez completo que combina las reglas clásicas del ajedrez con mecánica cuántica: superposición, entrelazamiento y colapso de función de onda.

[![TypeScript](https://img.shields.io/badge/TypeScript-007ACC?style=flat&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

## 📋 Tabla de Contenidos

- [Características](#-características)
- [Instalación](#-instalación)
- [Inicio Rápido](#-inicio-rápido)
- [Guía de Uso](#-guía-de-uso)
  - [Crear una Partida](#crear-una-partida)
  - [Hacer Movimientos](#hacer-movimientos)
  - [Movimientos Cuánticos](#movimientos-cuánticos)
  - [Usar la IA](#usar-la-ia)
  - [Reloj de Ajedrez](#reloj-de-ajedrez)
  - [Modos de Juego](#modos-de-juego)
  - [Analizar Partidas](#analizar-partidas)
  - [Exportar e Importar](#exportar-e-importar)
- [Bases de Datos](#-bases-de-datos)
  - [Lichess API](#lichess-api)
  - [Opening Books](#opening-books-polyglot)
  - [PGN Database](#pgn-database)
  - [Analizador Mejorado](#analizador-mejorado)
- [API Reference](#-api-reference)
- [Ejemplos](#-ejemplos)
- [Reglas](#-reglas)

---

## ✨ Características

### 🎮 Ajedrez Core
- ♟️ **Ajedrez Clásico Completo**: Todas las reglas FIDE (enroque, en passant, promoción)
- ⚛️ **Mecánica Cuántica**: Superposición, entrelazamiento y colapso
- 🎲 **Variantes**: Chess960, King of the Hill, Three-Check, Horde, Crazyhouse, Atomic, Racing Kings, Antichess, **Chess960 Quantum**

### 🤖 Inteligencia Artificial
- 🧠 **Minimax con Alfa-Beta**: Profundidad configurable 1-10
- 🎯 **MCTS**: Monte Carlo Tree Search con RAVE
- 📊 **Evaluación Posicional**: Material, estructura, actividad, seguridad
- 🔄 **Transposition Tables**: Zobrist hashing, killer moves, history heuristic

### ⏱️ Control de Tiempo y Modos
- ⏱️ **Reloj de Ajedrez**: Bullet, Blitz, Rapid, Classical, Fischer, Bronstein
- 🎮 **32 Modos de Juego**: Clásicos, cuánticos, rápidos, entrenamiento

### 📊 Análisis
- 📈 **Evaluador Posicional**: Material, peones, actividad, seguridad del rey
- 🔍 **Analizador Táctico**: Clavadas, tenedores, descubiertas, rayos-X
- 🗺️ **Heatmaps**: Control, ataque, defensa, movilidad, seguridad
- 📚 **Historial de Partidas**: Estadísticas, análisis post-partida

### 💾 Serialización y Datos
- 💾 **Formatos**: FEN, PGN, QPGN (cuántico), JSON (`.chess.json`)
- ✅ **Validación FEN**: Errores detallados y específicos
- 🧩 **Modo Puzzle**: Tácticas con dificultad adaptativa (EASY/MEDIUM/HARD/EXPERT)

### 🌐 Integración Externa
- 🌐 **Lichess API**: Opening Explorer, Cloud Analysis, Tablebase, **Puzzles**
- 📕 **Opening Books**: Soporte Polyglot (.bin)
- 📁 **Base de Datos PGN**: Cargar, buscar y analizar colecciones
- 🔌 **Protocolo UCI**: Conectar con GUIs de ajedrez (Arena, Cute Chess, etc.)

---

## 📦 Instalación

```bash
# Clonar el repositorio
git clone https://github.com/tu-usuario/chess-engine.git
cd chess-engine

# Instalar dependencias
npm install

# Compilar
npm run build
```

### Usar como Dependencia

```bash
npm install quantum-chess-engine
```

---

## 🚀 Inicio Rápido

```typescript
import { createGame, createAI, Color } from 'quantum-chess-engine';

// Crear una partida clásica
const game = createGame();

// Obtener movimientos legales
const moves = game.getLegalMoves();

// Hacer un movimiento (e4)
const e4 = moves.find(m => m.notation === 'Pe2-e4');
game.makeMove(e4);

// Crear IA y obtener respuesta
const ai = createAI(game, 4); // Profundidad 4
const aiMove = ai.findBestMove();
game.makeMove(aiMove.bestMove);

// Ver el tablero
console.log(game.printBoard());
```

---

## 📖 Guía de Uso

### Crear una Partida

#### Partida Clásica (sin cuántico)

```typescript
import { createClassicalGame } from 'quantum-chess-engine';

const game = createClassicalGame();
```

#### Partida Cuántica

```typescript
import { createGame, DEFAULT_CONFIG, BEGINNER_CONFIG, EXPERT_CONFIG } from 'quantum-chess-engine';

// Configuración por defecto (Intermedio)
const game1 = createGame();

// Configuración para principiantes
const game2 = createGame(BEGINNER_CONFIG);

// Configuración experta
const game3 = createGame(EXPERT_CONFIG);
```

#### Configuración Personalizada

```typescript
import { createGame, QuantumDifficulty, GameMode } from 'quantum-chess-engine';

const customConfig = {
  quantumDifficulty: QuantumDifficulty.ADVANCED,
  allowSplit: true,
  allowEntangle: true,
  allowMeasure: true,
  maxSuperpositions: 3,
  maxEntanglements: 2,
  collapseOnCapture: true,
  collapseOnCheck: true,
  minProbabilityThreshold: 0.05,
  allowCastling: true,
  allowEnPassant: true,
  gameMode: GameMode.STANDARD
};

const game = createGame(customConfig);
```

---

### Hacer Movimientos

#### Obtener Movimientos Legales

```typescript
// Todos los movimientos (clásicos + cuánticos)
const allMoves = game.getLegalMoves(true);

// Solo movimientos clásicos
const classicalMoves = game.getLegalMoves(false);

// Filtrar por tipo
const captures = allMoves.filter(m => m.isCapture);
const checks = allMoves.filter(m => m.isCheck);
const promotions = allMoves.filter(m => m.isPromotion);
const castling = allMoves.filter(m => m.isCastling);
```

#### Ejecutar un Movimiento

```typescript
// Por objeto de movimiento
const move = moves[0];
const result = game.makeMove(move);

if (result.success) {
  console.log(`Movimiento: ${result.move.notation}`);
  console.log(`Captura: ${result.captured ? 'Sí' : 'No'}`);
  console.log(`Jaque: ${result.isCheck}`);
  console.log(`Mate: ${result.isCheckmate}`);
} else {
  console.log(`Error: ${result.error}`);
}
```

#### Buscar Movimiento Específico

```typescript
// Por notación
const e4 = moves.find(m => m.notation === 'Pe2-e4');

// Por coordenadas
const nf3 = moves.find(m => 
  m.from.file === 6 && m.from.rank === 0 &&  // g1
  m.to.file === 5 && m.to.rank === 2         // f3
);

// Enroque corto
const castleShort = moves.find(m => m.isCastling && m.notation.includes('O-O'));

// Promoción a dama
const promoteQueen = moves.find(m => 
  m.isPromotion && m.promoteTo === PieceType.QUEEN
);
```

---

### Movimientos Cuánticos

#### SPLIT (División en Superposición)

```typescript
import { QuantumMoveType } from 'quantum-chess-engine';

// Obtener movimientos de tipo SPLIT
const splitMoves = game.getLegalMoves().filter(
  m => m.type === QuantumMoveType.SPLIT
);

// Ejecutar SPLIT
// El caballo se divide entre dos posiciones
const knightSplit = splitMoves.find(m => 
  m.notation.includes('N') && m.notation.includes('^')
);

if (knightSplit) {
  game.makeMove(knightSplit);
  // Ahora el caballo existe en 2 posiciones con 50% cada una
}
```

#### ENTANGLE (Entrelazamiento)

```typescript
const entangleMoves = game.getLegalMoves().filter(
  m => m.type === QuantumMoveType.ENTANGLE
);

// Entrelazar dos piezas
const entangle = entangleMoves[0];
if (entangle) {
  game.makeMove(entangle);
  // Las piezas ahora están correlacionadas cuánticamente
}
```

#### MEASURE (Medición/Colapso)

```typescript
const measureMoves = game.getLegalMoves().filter(
  m => m.type === QuantumMoveType.MEASURE
);

// Forzar colapso de una pieza
const measure = measureMoves[0];
if (measure) {
  const result = game.makeMove(measure);
  // La pieza colapsa a una posición definida
  console.log(`Pieza colapsó a: ${result.move.to}`);
}
```

#### Verificar Estado Cuántico

```typescript
const board = game.getBoard();

// Obtener una pieza
const piece = board.getPiece({ file: 4, rank: 3 });

if (piece) {
  // ¿Está en superposición?
  console.log(`En superposición: ${piece.isInSuperposition()}`);
  
  // Obtener todas las posiciones posibles
  const positions = piece.getPositions();
  for (const [pos, probability] of positions) {
    console.log(`Posición: ${pos}, Probabilidad: ${probability * 100}%`);
  }
  
  // ¿Está entrelazada?
  console.log(`Entrelazada: ${piece.isEntangled()}`);
}
```

---

### Usar la IA

#### Crear IA con Profundidad

```typescript
import { createAI } from 'quantum-chess-engine';

const game = createGame();

// Profundidad 1-10 (mayor = más fuerte pero más lento)
const ai = createAI(game, 4);

// Cambiar profundidad
ai.setDepth(6);
```

#### Crear IA con Dificultad Predefinida

```typescript
import { createAIWithDifficulty, AIDifficulty } from 'quantum-chess-engine';

// Dificultades disponibles
const easyAI = createAIWithDifficulty(game, AIDifficulty.EASY);      // Prof. 2
const mediumAI = createAIWithDifficulty(game, AIDifficulty.MEDIUM);  // Prof. 4
const hardAI = createAIWithDifficulty(game, AIDifficulty.HARD);      // Prof. 6
const expertAI = createAIWithDifficulty(game, AIDifficulty.EXPERT);  // Prof. 8
const masterAI = createAIWithDifficulty(game, AIDifficulty.MASTER);  // Prof. 10
```

#### Obtener Mejor Movimiento

```typescript
const result = ai.findBestMove();

console.log(`Mejor movimiento: ${result.bestMove.notation}`);
console.log(`Evaluación: ${result.evaluation}`);       // Positivo = ventaja blancas
console.log(`Profundidad: ${result.depthSearched}`);
console.log(`Nodos evaluados: ${result.nodesEvaluated}`);
console.log(`Tiempo: ${result.searchTime}ms`);
```

#### Jugar Automáticamente

```typescript
// La IA hace el movimiento directamente
ai.playBestMove();
```

#### Partida Completa Humano vs IA

```typescript
const game = createGame();
const ai = createAI(game, 5);

// Loop de juego
while (!game.getGameState().isGameOver) {
  const state = game.getGameState();
  
  if (state.currentTurn === Color.WHITE) {
    // Turno del humano
    const moves = game.getLegalMoves();
    const humanMove = selectMove(moves); // Tu función de selección
    game.makeMove(humanMove);
  } else {
    // Turno de la IA
    const aiResult = ai.findBestMove();
    game.makeMove(aiResult.bestMove);
    console.log(`IA juega: ${aiResult.bestMove.notation}`);
  }
}

console.log(`Resultado: ${game.getGameState().result}`);
```

---

### Reloj de Ajedrez

#### Crear Reloj

```typescript
import { 
  createClock, 
  createClockFromString,
  BLITZ_5_3, 
  RAPID_15_10,
  BULLET_2_1 
} from 'quantum-chess-engine';

// Desde configuración predefinida
const clock1 = createClock(BLITZ_5_3);    // 5 min + 3s incremento
const clock2 = createClock(RAPID_15_10);  // 15 min + 10s incremento
const clock3 = createClock(BULLET_2_1);   // 2 min + 1s incremento

// Desde string
const clock4 = createClockFromString('5+3');     // 5 min + 3s
const clock5 = createClockFromString('10:00');   // 10 minutos
const clock6 = createClockFromString('bullet');  // Bullet 1+1
const clock7 = createClockFromString('rapid');   // Rapid 15+10
```

#### Control del Reloj

```typescript
import { Color } from 'quantum-chess-engine';

const clock = createClock(BLITZ_5_3);

// Iniciar con blancas
clock.start(Color.WHITE);

// Cuando el jugador hace un movimiento
clock.switchTurn(); // Cambia a negras y agrega incremento

// Pausar/Resumir
clock.pause();
clock.resume();

// Detener completamente
clock.stop();

// Reiniciar
clock.reset();
```

#### Obtener Tiempo

```typescript
// Tiempo en milisegundos
const whiteTime = clock.getTimeRemaining(Color.WHITE);
const blackTime = clock.getTimeRemaining(Color.BLACK);

// Tiempo formateado
console.log(clock.getFormattedTime(Color.WHITE));        // "04:32"
console.log(clock.getFormattedTime(Color.WHITE, true));  // "00:15.3" (con décimas)

// ¿Bandera caída?
if (clock.hasFlagFallen(Color.WHITE)) {
  console.log('¡Blancas perdieron por tiempo!');
}
```

#### Eventos del Reloj

```typescript
clock.on((event) => {
  switch (event.type) {
    case 'tick':
      // Cada segundo
      updateDisplay(event.timeRemaining);
      break;
    case 'low_time':
      // Menos de 30 segundos
      playWarningSound();
      break;
    case 'critical_time':
      // Menos de 10 segundos
      flashDisplay();
      break;
    case 'flag_fallen':
      // Tiempo agotado
      endGame(event.color === Color.WHITE ? 'Black wins' : 'White wins');
      break;
  }
});
```

#### Estadísticas de Tiempo

```typescript
const stats = clock.getTimeStats(Color.WHITE);

console.log(`Movimientos: ${stats.totalMoves}`);
console.log(`Tiempo promedio: ${stats.averageMoveTime}ms`);
console.log(`Más rápido: ${stats.fastestMove}ms`);
console.log(`Más lento: ${stats.slowestMove}ms`);
console.log(`Tiempo total usado: ${stats.totalTimeUsed}ms`);
```

---

### Modos de Juego

#### Obtener Modos Disponibles

```typescript
import { 
  ALL_GAME_MODES,
  getModesByCategory,
  getGameMode,
  GameModeCategory 
} from 'quantum-chess-engine';

// Todos los modos (32 disponibles)
console.log(`Total: ${ALL_GAME_MODES.length} modos`);

// Por categoría
const classicalModes = getModesByCategory(GameModeCategory.CLASSICAL);
const quantumModes = getModesByCategory(GameModeCategory.QUANTUM);
const speedModes = getModesByCategory(GameModeCategory.SPEED);
const trainingModes = getModesByCategory(GameModeCategory.TRAINING);
const funModes = getModesByCategory(GameModeCategory.FUN);

// Por ID
const blitz = getGameMode('blitz-5-3-classical');
```

#### Usar Modo Predefinido

```typescript
import { 
  BLITZ_5_3_CLASSICAL,
  QUANTUM_VS_HUMAN,
  CLASSICAL_VS_AI_MEDIUM,
  createGame,
  createClock,
  createAIWithDifficulty
} from 'quantum-chess-engine';

// Ejemplo: Iniciar partida con modo Blitz 5+3
const mode = BLITZ_5_3_CLASSICAL;

// Crear juego con la configuración del modo
const game = createGame(mode.gameConfig);

// Crear reloj si el modo tiene control de tiempo
const clock = mode.timeControl ? createClock(mode.timeControl) : null;

// Crear IA si el modo es vs IA
let ai = null;
if (mode.opponent.type === 'ai' && mode.opponent.aiDifficulty) {
  ai = createAIWithDifficulty(game, mode.opponent.aiDifficulty);
}
```

#### Filtrar Modos

```typescript
import { filterGameModes } from 'quantum-chess-engine';

// Modos cuánticos vs IA
const quantumVsAI = filterGameModes({ 
  isQuantum: true, 
  vsAI: true 
});

// Modos con tiempo vs humano
const timedVsHuman = filterGameModes({ 
  hasTimeControl: true, 
  vsHuman: true 
});

// Modos clásicos sin tiempo
const classicalUntimed = filterGameModes({
  category: GameModeCategory.CLASSICAL,
  hasTimeControl: false
});
```

#### Modos Recomendados

```typescript
import { getRecommendedModes, getQuickPlayModes } from 'quantum-chess-engine';

// Por nivel de habilidad
const forBeginners = getRecommendedModes('beginner');
const forIntermediate = getRecommendedModes('intermediate');
const forAdvanced = getRecommendedModes('advanced');

// Para partida rápida
const quickModes = getQuickPlayModes();
```

#### Crear Modo Personalizado

```typescript
import { createCustomMode, GameModeCategory, OpponentType } from 'quantum-chess-engine';

const myMode = createCustomMode({
  name: 'Mi Modo Especial',
  description: 'Configuración personalizada',
  category: GameModeCategory.CUSTOM,
  gameConfig: ADVANCED_CONFIG,
  timeControl: BLITZ_5_3,
  opponent: {
    type: OpponentType.AI,
    aiDifficulty: AIDifficulty.HARD
  },
  options: {
    allowUndo: false,
    showHints: true
  }
});
```

---

### Analizar Partidas

#### Crear Analizador

```typescript
import { createAnalyzer, GameAnalyzer } from 'quantum-chess-engine';

const game = createGame();
// ... hacer algunos movimientos ...

const analyzer = createAnalyzer(game);
```

#### Evaluar Posición

```typescript
const evaluation = analyzer.evaluatePosition(Color.WHITE);

console.log(`Puntuación: ${evaluation.score}`);  // En centipawns
console.log(`Evaluación: ${evaluation.evaluation}`);  // 'winning', 'advantage', 'equal', etc.
console.log(`Favorece a: ${evaluation.favoredSide}`);

// Desglose
console.log('Desglose:');
console.log(`  Material: ${evaluation.breakdown.material}`);
console.log(`  Posición: ${evaluation.breakdown.position}`);
console.log(`  Movilidad: ${evaluation.breakdown.mobility}`);
console.log(`  Seguridad del Rey: ${evaluation.breakdown.kingSafety}`);
console.log(`  Estructura de Peones: ${evaluation.breakdown.pawnStructure}`);
console.log(`  Ventaja Cuántica: ${evaluation.breakdown.quantumAdvantage}`);
```

#### Detectar Fase del Juego

```typescript
const phase = analyzer.detectGamePhase();
// 'opening', 'middlegame', 'endgame'
```

#### Analizar Movimiento

```typescript
const move = game.getLegalMoves()[0];
const analysis = analyzer.analyzeMove(move, Color.WHITE);

console.log(`Clasificación: ${analysis.classification}`);
// 'brilliant', 'best', 'excellent', 'good', 'inaccuracy', 'mistake', 'blunder'

console.log(`Cambio de evaluación: ${analysis.evaluationChange}`);
```

#### Detectar Tácticas

```typescript
const tactics = analyzer.detectTactics(Color.WHITE);

for (const tactic of tactics) {
  console.log(`Táctica: ${tactic.type}`);
  // 'fork', 'pin', 'skewer', 'discovery', 'double_check', 'quantum_trap'
  console.log(`Pieza: ${tactic.piece}`);
  console.log(`Objetivos: ${tactic.targets}`);
}
```

#### Estadísticas de Partida

```typescript
const gameData = game.exportToJSON();
const stats = analyzer.calculateStatistics(gameData);

console.log(`Total movimientos: ${stats.totalMoves}`);
console.log(`Capturas: ${stats.captures}`);
console.log(`Jaques: ${stats.checks}`);
console.log(`Enroques: ${stats.castles}`);
console.log(`SPLITs cuánticos: ${stats.splits}`);
console.log(`Entrelazamientos: ${stats.entanglements}`);
console.log(`Mediciones: ${stats.measurements}`);
console.log(`Colapsos: ${stats.collapses}`);
```

---

### Exportar e Importar

#### Exportar a JSON

```typescript
// Exportar estado completo
const json = game.exportToJSON();

// Guardar a archivo (usa extensión .chess.json)
fs.writeFileSync('partida.chess.json', JSON.stringify(json, null, 2));
```

#### Importar desde JSON

```typescript
const data = JSON.parse(fs.readFileSync('partida.chess.json', 'utf-8'));
const game = importGameFromJSON(data);
```

#### Exportar a FEN

```typescript
// Solo posición (FEN estándar, sin info cuántica)
const fen = game.exportToFEN();
// "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1"
```

#### Importar desde FEN

```typescript
import { importGameFromFEN } from 'quantum-chess-engine';

const fen = 'r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4';
const game = importGameFromFEN(fen);
```

#### Exportar a PGN

```typescript
// PGN estándar
const pgn = game.exportToPGN();
```

#### Exportar a QPGN (Quantum PGN)

```typescript
// PGN extendido con notación cuántica
const qpgn = game.exportToQPGN();
// Incluye movimientos como "Nf3^c6/e4" para SPLIT
```

#### Usar GameSerializer

```typescript
import { GameSerializer } from 'quantum-chess-engine';

const serializer = new GameSerializer();

// Exportar
const json = serializer.toJSON(game);
const fen = serializer.toFEN(game);
const pgn = serializer.toPGN(game);
const qpgn = serializer.toQPGN(game);

// Importar
const game1 = serializer.fromJSON(jsonData);
const game2 = serializer.fromFEN(fenString);
```

---

## 🗄️ Bases de Datos

El motor incluye módulos para conectarse a bases de datos de partidas y mejorar el análisis.

### Lichess API

Conexión a la API gratuita de Lichess para consultar aperturas, análisis y finales.

#### Opening Explorer

```typescript
import { lichess } from 'quantum-chess-engine';

// Consultar base de datos de Masters (2200+ FIDE)
const masterGames = await lichess.getMasterGames(fen, {
  moves: 10,      // Top 10 movimientos
  topGames: 5     // 5 partidas destacadas
});

console.log(`Apertura: ${masterGames.opening?.name}`);
for (const move of masterGames.moves) {
  const total = move.white + move.draws + move.black;
  const winRate = ((move.white / total) * 100).toFixed(1);
  console.log(`${move.san}: ${total} partidas, ${winRate}% blancas`);
}

// Consultar base de datos de Lichess (todas las partidas)
const lichessGames = await lichess.getLichessGames(fen, {
  speeds: ['blitz', 'rapid'],
  ratings: [2000, 2200, 2500]
});

// Consultar partidas de un jugador específico
const playerGames = await lichess.getPlayerGames(fen, 'DrNykterstein', {
  color: 'white',
  speeds: ['bullet', 'blitz']
});
```

#### Cloud Analysis (Stockfish)

```typescript
// Obtener análisis de Stockfish desde la nube
const analysis = await lichess.getCloudAnalysis(fen, 3); // 3 variantes

if (analysis) {
  console.log(`Profundidad: ${analysis.depth}`);
  console.log(`Nodos: ${analysis.knodes}k`);
  
  for (const pv of analysis.pvs) {
    const eval_ = pv.cp ? `${(pv.cp / 100).toFixed(2)}` : `M${pv.mate}`;
    console.log(`${pv.moves.split(' ').slice(0, 5).join(' ')} (${eval_})`);
  }
}
```

#### Tablebase (Finales Perfectos)

```typescript
// Consultar tablebase Syzygy (hasta 7 piezas)
const tablebase = await lichess.getTablebase(fen);

if (tablebase) {
  console.log(`Resultado: ${tablebase.category}`); // 'win', 'loss', 'draw'
  console.log(`Mejor movimiento: ${tablebase.bestmove}`);
  
  if (tablebase.dtm) {
    console.log(`Mate en: ${tablebase.dtm} movimientos`);
  }
  
  // Ver todos los movimientos con su evaluación
  for (const move of tablebase.moves) {
    console.log(`${move.san}: ${move.category}`);
  }
}
```

#### Identificar Aperturas

```typescript
// Identificar apertura por secuencia de movimientos
const opening = await lichess.identifyOpening(['e2e4', 'e7e5', 'g1f3', 'b8c6']);
console.log(`${opening.eco}: ${opening.name}`);
// Output: "C44: King's Pawn Game: Tayler Opening"

// Obtener línea principal de una apertura
const line = await lichess.getOpeningLine(['e2e4', 'c7c5'], 10);
console.log(line); // Siciliana con 10 movimientos más jugados
```

#### Partidas de Jugadores

```typescript
// Descargar partidas de un jugador
const games = await lichess.getPlayerGamesList('DrNykterstein', {
  max: 50,
  perfType: 'blitz',
  rated: true,
  analysed: true,
  opening: true
});

for (const game of games) {
  console.log(`${game.players.white.user?.name} vs ${game.players.black.user?.name}`);
  console.log(`Resultado: ${game.winner || 'tablas'}`);
  console.log(`Apertura: ${game.opening?.name}`);
}
```

#### Puzzles de Lichess

```typescript
import { LichessPuzzleAPI, OnlinePuzzleManager, PuzzleDifficulty } from 'quantum-chess-engine';

// API directa de puzzles
const api = new LichessPuzzleAPI();

// Obtener puzzle del día
const dailyPuzzle = await api.getDailyPuzzle();
console.log(`Puzzle del día: ${dailyPuzzle.puzzle.id}`);
console.log(`Rating: ${dailyPuzzle.puzzle.rating}`);
console.log(`Tema: ${dailyPuzzle.puzzle.themes.join(', ')}`);
console.log(`Solución: ${dailyPuzzle.puzzle.solution.join(' ')}`);

// Obtener puzzle por ID
const puzzle = await api.getPuzzleById('abc123');

// Usando el manager con dificultad
const manager = new OnlinePuzzleManager();

// Cargar puzzle del día
await manager.loadDailyPuzzle();

// Cargar puzzle aleatorio por dificultad
await manager.loadRandomPuzzle(PuzzleDifficulty.HARD);

// Verificar movimiento del usuario
const isCorrect = manager.checkMove('e2e4');
```

---

### Opening Books (Polyglot)

Soporte para libros de aperturas en formato Polyglot (.bin), usado por Stockfish y otros motores.

#### Cargar un Opening Book

```typescript
import { OpeningBook, createBasicOpeningBook } from 'quantum-chess-engine';

// Cargar desde archivo
const book = new OpeningBook();
await book.load('path/to/book.bin');

// O usar el libro básico incluido
const basicBook = createBasicOpeningBook();

// Ver estadísticas
const stats = book.getStats();
console.log(`Entradas: ${stats.totalEntries}`);
console.log(`Posiciones: ${stats.uniquePositions}`);
```

#### Consultar Movimientos

```typescript
const fen = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

// Obtener todos los movimientos del libro
const moves = book.findByFen(fen);

for (const move of moves) {
  console.log(`${move.move}: ${move.probability.toFixed(1)}% probabilidad`);
}

// Verificar si una posición está en el libro
if (book.hasPosition(fen)) {
  console.log('Posición en libro de aperturas');
}
```

#### Selección de Movimiento

```typescript
// Selección probabilística (respeta pesos del libro)
const selected = book.selectMove(fen, {
  useWeights: true,
  temperature: 1.0  // Mayor = más aleatorio
});
console.log(`Movimiento seleccionado: ${selected.move}`);

// Solo considerar los mejores N movimientos
const topMove = book.selectMove(fen, {
  topN: 3,
  minWeight: 50
});

// Selección uniforme (ignora pesos)
const randomMove = book.selectMove(fen, {
  useWeights: false
});
```

#### Crear tu Propio Libro

```typescript
import { OpeningBook } from 'quantum-chess-engine';

const builder = OpeningBook.create();

// Agregar posiciones con movimientos
builder.addEntry(startFen, 'e2e4', 100);  // peso 100
builder.addEntry(startFen, 'd2d4', 95);   // peso 95
builder.addEntry(startFen, 'c2c4', 50);   // peso 50

// Agregar múltiples movimientos
builder.addMoves(afterE4Fen, [
  { move: 'c7c5', weight: 100 },  // Siciliana
  { move: 'e7e5', weight: 95 },   // Abierta
  { move: 'e7e6', weight: 60 }    // Francesa
]);

// Guardar a archivo
await builder.save('my-book.bin');

// O usar en memoria
const book = builder.build();
```

---

### PGN Database

Cargar y buscar en bases de datos de partidas PGN de cualquier tamaño.

#### Cargar Base de Datos

```typescript
import { PGNDatabase, loadPGNDatabase } from 'quantum-chess-engine';

// Cargar archivo pequeño/mediano (en memoria)
const db = new PGNDatabase();
await db.load('games.pgn');

// O usar función de conveniencia
const db2 = await loadPGNDatabase('games.pgn');

// Cargar desde string
db.loadFromString(`
[Event "Tournament"]
[White "Player1"]
[Black "Player2"]
[Result "1-0"]

1. e4 e5 2. Nf3 Nc6 3. Bb5 1-0
`);

// Cargar archivo grande con streaming
await db.loadStreaming('huge-database.pgn', {
  maxGames: 10000,
  filter: (headers) => parseInt(headers.WhiteElo || '0') >= 2200,
  onProgress: (loaded) => console.log(`Cargadas: ${loaded} partidas`)
});
```

#### Estadísticas de la Base de Datos

```typescript
const stats = db.getStats();

console.log(`Total partidas: ${stats.totalGames}`);
console.log(`Jugadores únicos: ${stats.uniquePlayers}`);
console.log(`Aperturas (ECO): ${stats.uniqueEcos}`);
console.log(`ELO promedio: ${stats.averageElo}`);
console.log(`Victorias blancas: ${stats.resultStats.whiteWins}`);
console.log(`Victorias negras: ${stats.resultStats.blackWins}`);
console.log(`Tablas: ${stats.resultStats.draws}`);
console.log(`Fechas: ${stats.dateRange.earliest} - ${stats.dateRange.latest}`);
```

#### Buscar Partidas

```typescript
// Búsqueda por jugador
const carlsenGames = db.search({ player: 'Carlsen' });
const carlsenWhite = db.search({ playerWhite: 'Carlsen' });
const carlsenBlack = db.search({ playerBlack: 'Carlsen' });

// Búsqueda por apertura
const sicilians = db.search({ eco: 'B90' });
const sicilianRange = db.search({ ecoRange: { from: 'B20', to: 'B99' } });
const najdorf = db.search({ opening: 'Najdorf' });

// Búsqueda por ELO
const gmGames = db.search({
  whiteEloMin: 2500,
  blackEloMin: 2500
});
const highLevel = db.search({ averageEloMin: 2600 });

// Búsqueda por resultado
const whiteWins = db.search({ result: '1-0' });
const draws = db.search({ result: '1/2-1/2' });

// Búsqueda por fecha
const recent = db.search({
  dateFrom: '2023.01.01',
  dateTo: '2024.12.31'
});

// Búsqueda por evento
const candidates = db.search({ event: 'Candidates' });

// Búsqueda por longitud
const shortGames = db.search({ maxPlyCount: 40 });
const longGames = db.search({ minPlyCount: 100 });

// Búsqueda por secuencia de movimientos
const italianGames = db.search({
  moveSequence: ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4']
});

// Combinar filtros
const filtered = db.search({
  player: 'Carlsen',
  eco: 'C65',
  averageEloMin: 2700,
  result: '1-0',
  limit: 10
});
```

#### Estadísticas de Jugador

```typescript
const stats = db.getPlayerStats('Carlsen');

console.log(`Partidas totales: ${stats.totalGames}`);
console.log(`Win rate: ${stats.winRate.toFixed(1)}%`);
console.log(`ELO oponentes promedio: ${stats.averageOpponentElo}`);

console.log('Como blancas:');
console.log(`  Victorias: ${stats.asWhite.wins}`);
console.log(`  Derrotas: ${stats.asWhite.losses}`);
console.log(`  Tablas: ${stats.asWhite.draws}`);

console.log('Aperturas más jugadas:');
for (const op of stats.mostPlayedOpenings) {
  console.log(`  ${op.eco}: ${op.count} partidas`);
}
```

#### Estadísticas de Apertura

```typescript
const stats = db.getOpeningStats('B90');

console.log(`${stats.eco}: ${stats.name}`);
console.log(`Total partidas: ${stats.totalGames}`);
console.log(`Win rate blancas: ${stats.whiteWinRate.toFixed(1)}%`);
console.log(`% Tablas: ${stats.drawRate.toFixed(1)}%`);
console.log(`Longitud promedio: ${stats.averageLength} jugadas`);

console.log('Jugadores top:');
for (const player of stats.topPlayers) {
  console.log(`  ${player.name}: ${player.games} partidas`);
}
```

#### Exportar Partidas

```typescript
// Exportar todas las partidas
const pgn = db.toPGN();

// Exportar partidas filtradas
const sicilianPGN = db.toPGN(db.search({ eco: 'B90' }));

// Guardar a archivo
await db.save('filtered-games.pgn', db.search({ player: 'Carlsen' }));
```

---

### Analizador Mejorado

Combina todas las fuentes de datos para análisis completo.

#### Crear Analizador

```typescript
import { 
  createEnhancedAnalyzer, 
  createLichessAnalyzer,
  createOfflineAnalyzer 
} from 'quantum-chess-engine';

// Analizador completo con cache
const analyzer = createEnhancedAnalyzer({
  useCache: true,
  cacheExpiry: 5 * 60 * 1000  // 5 minutos
});

// Solo con Lichess API (con token opcional para más rate limit)
const lichessAnalyzer = createLichessAnalyzer('tu-token-lichess');

// Analizador offline con bases de datos locales
const offlineAnalyzer = await createOfflineAnalyzer(
  'path/to/opening-book.bin',
  ['games1.pgn', 'games2.pgn']
);
```

#### Análisis Completo de Posición

```typescript
const analysis = await analyzer.analyzePosition(fen, {
  useCloud: true,        // Cloud Analysis de Lichess
  useTablebase: true,    // Tablebase Syzygy
  useOpeningBook: true,  // Opening Book local
  useMastersDB: true,    // Base de Masters de Lichess
  useLichessDB: true,    // Base de Lichess
  usePGNDatabase: true,  // Bases PGN locales
  moveSequence: ['e4', 'e5', 'Nf3']  // Para contexto
});

console.log(`Fuentes utilizadas: ${analysis.sources.join(', ')}`);
console.log(`Tiempo de análisis: ${analysis.analysisTime}ms`);

if (analysis.opening) {
  console.log(`Apertura: ${analysis.opening.eco} - ${analysis.opening.name}`);
}

// Recomendaciones ordenadas por puntuación
console.log('Recomendaciones:');
for (const rec of analysis.recommendations) {
  console.log(`  ${rec.san}: ${rec.score.toFixed(1)} pts`);
  console.log(`    ${rec.reason}`);
  console.log(`    Confianza: ${rec.confidence}`);
  console.log(`    Fuentes: ${rec.supportingSources.join(', ')}`);
}
```

#### Obtener Mejor Movimiento

```typescript
const bestMove = await analyzer.getBestMove(fen);

if (bestMove) {
  console.log(`Mejor movimiento: ${bestMove.san}`);
  console.log(`Razón: ${bestMove.reason}`);
  console.log(`Confianza: ${bestMove.confidence}`);
  console.log(`Fuentes: ${bestMove.supportingSources.join(', ')}`);
  
  if (bestMove.details.evaluation) {
    console.log(`Evaluación: ${bestMove.details.evaluation}`);
  }
  if (bestMove.details.winRate) {
    console.log(`Win rate: ${bestMove.details.winRate.toFixed(1)}%`);
  }
}
```

#### Acceso Directo a Componentes

```typescript
// Verificar si posición está en libro
if (analyzer.isInBook(fen)) {
  const bookMove = analyzer.selectBookMove(fen);
  console.log(`Movimiento del libro: ${bookMove.move}`);
}

// Identificar apertura
const opening = await analyzer.identifyOpening(['e4', 'c5', 'Nf3']);
console.log(`${opening.eco}: ${opening.name}`);

// Acceso a APIs subyacentes
const lichess = analyzer.lichessAPI;
const book = analyzer.book;
const databases = analyzer.databases;
```

---

## 📚 API Reference

### Clases Principales

| Clase | Descripción |
|-------|-------------|
| `QuantumChessEngine` | Motor principal del juego |
| `QuantumBoard` | Tablero con soporte cuántico |
| `QuantumPiece` | Pieza con estado cuántico |
| `ChessAI` | Motor de inteligencia artificial |
| `ChessClock` | Reloj de ajedrez |
| `GameAnalyzer` | Analizador de partidas |
| `TacticalAnalyzer` | Detección de tácticas (clavadas, tenedores, etc.) |
| `PositionalEvaluator` | Evaluación posicional avanzada |
| `GameSerializer` | Serialización de partidas |
| `MoveGenerator` | Generador de movimientos legales |
| `LichessAPI` | Conexión a API de Lichess |
| `OpeningBook` | Lector de libros de aperturas Polyglot |
| `PGNDatabase` | Base de datos de partidas PGN |
| `EnhancedAnalyzer` | Analizador mejorado con bases de datos |
| `MonteCarloTreeSearch` | Monte Carlo Tree Search |
| `HeatmapGenerator` | Generador de heatmaps |
| `HeatmapRenderer` | Renderizado ASCII/SVG de heatmaps |
| `PuzzleManager` | Gestión de puzzles tácticos |
| `VariantManager` | Gestión de variantes de ajedrez |
| `Chess960` | Generador de posiciones Chess960 |
| `UCIProtocol` | Protocolo UCI para GUIs |
| `FENValidator` | Validación avanzada de FEN |
| `GameHistoryManager` | Gestión de historial de partidas |
| `PostGameAnalyzer` | Análisis post-partida |
| `TacticalAnalyzer` | Análisis táctico (clavadas, tenedores, etc.) |
| `PositionalEvaluator` | Evaluación posicional avanzada |

### Funciones de Conveniencia

| Función | Descripción |
|---------|-------------|
| `createGame(config?)` | Crear nueva partida |
| `createClassicalGame()` | Crear partida clásica |
| `createAI(game, depth)` | Crear IA con profundidad |
| `createAIWithDifficulty(game, difficulty)` | Crear IA con dificultad |
| `createClock(config)` | Crear reloj |
| `createClockFromString(str)` | Crear reloj desde string |
| `createAnalyzer(game)` | Crear analizador |
| `exportGame(game, format)` | Exportar partida |
| `importGameFromFEN(fen)` | Importar desde FEN |
| `importGameFromJSON(json)` | Importar desde JSON |
| `createEnhancedAnalyzer(config?)` | Crear analizador mejorado |
| `createLichessAnalyzer(token?)` | Crear analizador con Lichess |
| `createOfflineAnalyzer(book, pgns)` | Crear analizador offline |
| `createBasicOpeningBook()` | Crear libro de aperturas básico |
| `loadPGNDatabase(path)` | Cargar base de datos PGN |

### Nuevas Funciones Avanzadas

| Función | Descripción |
|---------|-------------|
| `HeatmapGenerator` | Generar heatmaps de tablero |
| `HeatmapRenderer` | Renderizar heatmaps a ASCII/SVG |
| `TacticalAnalyzer` | Analizar tácticas (clavadas, tenedores) |
| `PositionalEvaluator` | Evaluación posicional completa |
| `PuzzleManager` | Gestión de puzzles tácticos |
| `VariantManager` | Crear juegos de variantes |
| `Chess960` | Generar posiciones Chess960 |
| `MonteCarloTreeSearch` | Motor MCTS para búsqueda |
| `UCIProtocol` | Protocolo UCI para GUIs |
| `FENValidator` | Validación FEN con errores detallados |
| `GameHistoryManager` | Gestionar historial de partidas |
| `PostGameAnalyzer` | Análisis post-partida |

### Enums

| Enum | Valores |
|------|---------|
| `Color` | WHITE, BLACK |
| `PieceType` | PAWN, KNIGHT, BISHOP, ROOK, QUEEN, KING |
| `QuantumMoveType` | CLASSICAL, SPLIT, ENTANGLE, MEASURE, QUANTUM_CAPTURE |
| `QuantumDifficulty` | CLASSICAL, BEGINNER, INTERMEDIATE, ADVANCED, EXPERT |
| `AIDifficulty` | BEGINNER, EASY, MEDIUM, HARD, EXPERT, MASTER |
| `GameModeCategory` | CLASSICAL, QUANTUM, SPEED, TRAINING, FUN, CUSTOM |
| `TimeControlMode` | UNLIMITED, SUDDEN_DEATH, FISCHER, BRONSTEIN, MOVE_TIME |

---

## 💡 Ejemplos

### Partida Rápida Humano vs IA

```typescript
import { 
  createGame, 
  createAI, 
  createClock, 
  BLITZ_5_3,
  Color 
} from 'quantum-chess-engine';

const game = createGame();
const ai = createAI(game, 5);
const clock = createClock(BLITZ_5_3);

// Iniciar reloj
clock.start(Color.WHITE);

// Hacer movimiento humano
const humanMove = game.getLegalMoves().find(m => m.notation === 'Pe2-e4');
game.makeMove(humanMove);
clock.switchTurn();

// Respuesta de IA
const aiResult = ai.findBestMove();
game.makeMove(aiResult.bestMove);
clock.switchTurn();

console.log(game.printBoard());
console.log(`Tiempo blancas: ${clock.getFormattedTime(Color.WHITE)}`);
console.log(`Tiempo negras: ${clock.getFormattedTime(Color.BLACK)}`);
```

### Partida Cuántica

```typescript
import { createGame, ADVANCED_CONFIG, QuantumMoveType } from 'quantum-chess-engine';

const game = createGame(ADVANCED_CONFIG);

// Movimiento clásico
game.makeMove(game.getLegalMoves().find(m => m.notation === 'Pe2-e4'));

// Movimiento SPLIT cuántico
const splits = game.getLegalMoves().filter(m => m.type === QuantumMoveType.SPLIT);
if (splits.length > 0) {
  game.makeMove(splits[0]);
  console.log('¡Pieza en superposición!');
}

console.log(game.printBoard());
// Las piezas en superposición se muestran con ~
```

### Análisis de Posición

```typescript
import { importGameFromFEN, createAnalyzer, formatScore } from 'quantum-chess-engine';

// Posición del mate pastor
const fen = 'r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4';
const game = importGameFromFEN(fen);

const analyzer = createAnalyzer(game);
const eval = analyzer.evaluatePosition(Color.WHITE);

console.log(`Evaluación: ${formatScore(eval.score)}`);
console.log(`Fase: ${analyzer.detectGamePhase()}`);

// Detectar amenazas
const threats = analyzer.detectThreats(Color.WHITE);
console.log(`Amenazas: ${threats.length}`);
```

### Análisis con Bases de Datos

```typescript
import { 
  createEnhancedAnalyzer, 
  lichess,
  PGNDatabase,
  createBasicOpeningBook 
} from 'quantum-chess-engine';

// Análisis completo usando todas las fuentes
const analyzer = createEnhancedAnalyzer({ useCache: true });

const fen = 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1';
const analysis = await analyzer.analyzePosition(fen);

console.log(`Apertura: ${analysis.opening?.name}`);
console.log(`Fuentes: ${analysis.sources.join(', ')}`);

for (const rec of analysis.recommendations.slice(0, 3)) {
  console.log(`${rec.san}: ${rec.reason}`);
}

// Consultar directamente Lichess
const masters = await lichess.getMasterGames(fen);
console.log(`Partidas de Masters: ${masters.white + masters.draws + masters.black}`);

// Usar opening book
const book = createBasicOpeningBook();
const bookMove = book.selectMove(fen);
console.log(`Libro recomienda: ${bookMove?.move}`);

// Cargar y buscar en base de datos PGN
const db = new PGNDatabase();
await db.load('my-games.pgn');
const games = db.search({ 
  player: 'Magnus Carlsen',
  eco: 'B90',
  limit: 10 
});
console.log(`Encontradas: ${games.length} partidas`);
```

---

## 📜 Reglas

Consulta [RULES.md](./RULES.md) para una explicación detallada de:

- Reglas completas del ajedrez clásico
- Mecánica cuántica (superposición, entrelazamiento, colapso)
- Todos los tipos de movimientos
- Niveles de dificultad cuántica
- Descripción de todos los modos de juego
- Estrategias cuánticas

---

## 🛠️ Scripts Disponibles

```bash
# Compilar
npm run build

# Ejecutar ejemplo
npx ts-node src/example.ts

# Desarrollo con watch
npm run dev
```

---

## 📄 Licencia

MIT License - ver [LICENSE](./LICENSE) para más detalles.

---

## 🤝 Contribuir

¡Las contribuciones son bienvenidas! Por favor abre un issue o pull request.

---

## 📊 Recursos de Bases de Datos

### Bases de Datos PGN Gratuitas

- [Lichess Elite Database](https://database.lichess.org/) - Partidas de jugadores 2400+
- [TWIC (The Week in Chess)](https://theweekinchess.com/) - Actualizaciones semanales
- [Caissabase](http://caissabase.co.uk/) - 4+ millones de partidas
- [PGN Mentor](https://www.pgnmentor.com/) - Colecciones por jugador/apertura

### Opening Books Polyglot

- [Stockfish Book](https://github.com/official-stockfish/books) - Libro oficial
- [Cerebellum](https://zipproth.de/Brainfish/download/) - Libro de alta calidad
- [ProDeo Book](http://www.dvk.co/prodeo) - Libro gratuito

---

*Motor de Ajedrez Cuántico v1.1 - Desarrollado con ❤️ y TypeScript*
