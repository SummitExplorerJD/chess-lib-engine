# 📚 Ejemplos del Motor de Ajedrez Cuántico

Esta carpeta contiene scripts de ejemplo que demuestran todas las funcionalidades del motor.

## 🚀 Cómo ejecutar los ejemplos

```bash
# Instalar dependencias (si no lo has hecho)
npm install

# Compilar el proyecto
npm run build

# Ejecutar un ejemplo específico
npx ts-node ejemplos/01-partida-basica.ts
```

## 📋 Lista de Ejemplos

### 🎯 Fundamentos

| # | Archivo | Descripción |
|---|---------|-------------|
| 01 | `01-partida-basica.ts` | Crear partidas, hacer movimientos, reglas básicas |
| 02 | `02-movimientos-cuanticos.ts` | SPLIT, ENTANGLE, MEASURE - mecánicas cuánticas |

### 🧠 Inteligencia Artificial

| # | Archivo | Descripción |
|---|---------|-------------|
| 03 | `03-inteligencia-artificial.ts` | IA con Minimax, dificultades, evaluación |
| 21 | `21-mcts.ts` | Monte Carlo Tree Search, RAVE, configuración |

### ⏱️ Control y Modos de Juego

| # | Archivo | Descripción |
|---|---------|-------------|
| 04 | `04-reloj-ajedrez.ts` | Controles de tiempo, incrementos, eventos |
| 05 | `05-modos-juego.ts` | 32 modos predefinidos, filtros, recomendaciones |
| 18 | `18-variantes.ts` | Chess960, King of the Hill, Three-Check, Horde, etc. |

### 💾 Serialización y Datos

| # | Archivo | Descripción |
|---|---------|-------------|
| 06 | `06-serializacion.ts` | FEN, PGN, QPGN, JSON - guardar/cargar |
| 20 | `20-validacion-fen.ts` | Validación FEN avanzada, errores detallados |
| 22 | `22-historial-partidas.ts` | Historial, estadísticas, análisis post-partida |

### 📊 Análisis y Evaluación

| # | Archivo | Descripción |
|---|---------|-------------|
| 07 | `07-analizador.ts` | Evaluación básica, amenazas, estructura de peones |
| 14 | `14-analisis-tactico.ts` | Clavadas, tenedores, ataques descubiertos, etc. |
| 16 | `16-evaluador-posicional.ts` | Evaluación posicional avanzada, factores múltiples |

### 🗺️ Visualización

| # | Archivo | Descripción |
|---|---------|-------------|
| 15 | `15-heatmaps.ts` | Heatmaps de control, ataque, defensa, seguridad |

### 🧩 Entrenamiento

| # | Archivo | Descripción |
|---|---------|-------------|
| 17 | `17-modo-puzzle.ts` | Puzzles tácticos, categorías, dificultad adaptativa |

### 🌐 Bases de Datos e Integración

| # | Archivo | Descripción |
|---|---------|-------------|
| 08 | `08-lichess-api.ts` | Opening Explorer, Cloud Analysis, Tablebases |
| 09 | `09-opening-books.ts` | Libros Polyglot, selección probabilística |
| 10 | `10-pgn-database.ts` | Cargar PGN, búsquedas, estadísticas |
| 11 | `11-analizador-mejorado.ts` | Análisis multi-fuente con confianza |
| 23 | `23-lichess-puzzles.ts` | Puzzles de Lichess, puzzle del día, dificultad |

### 🔌 Protocolos e Integración

| # | Archivo | Descripción |
|---|---------|-------------|
| 19 | `19-uci-protocol.ts` | Protocolo UCI para conectar con GUIs de ajedrez |

### 🎮 Demos Completas

| # | Archivo | Descripción |
|---|---------|-------------|
| 12 | `12-demo-completa.ts` | Demo interactiva de todas las funcionalidades |
| 13 | `13-juego-interactivo.ts` | Juego interactivo por consola (exporta `.chess.json`) |
| - | `web/qwik-app/` | Aplicación web con Qwik - UI completa, puzzles Lichess |

## 🎯 Por dónde empezar

### Principiante
1. **`01-partida-basica.ts`** - Aprende lo básico
2. **`02-movimientos-cuanticos.ts`** - Entiende la mecánica cuántica

### Intermedio
3. **`03-inteligencia-artificial.ts`** - Juega contra la IA
4. **`15-heatmaps.ts`** - Visualiza el tablero
5. **`17-modo-puzzle.ts`** - Entrena tácticas

### Avanzado
6. **`14-analisis-tactico.ts`** - Análisis profundo
7. **`21-mcts.ts`** - Algoritmos de IA avanzados
8. **`18-variantes.ts`** - Variantes de ajedrez
9. **`19-uci-protocol.ts`** - Integración con GUIs

### Full Demo
10. **`12-demo-completa.ts`** - Ver todo en acción

## 📝 Notas

- Todos los ejemplos están en **español** con comentarios detallados
- Los ejemplos `08-lichess-api.ts`, `11-analizador-mejorado.ts` y `23-lichess-puzzles.ts` requieren **conexión a internet**
- Los ejemplos usan `async/await` donde es necesario
- Puedes modificar los ejemplos para experimentar

## 🔧 Requisitos

- Node.js 16+
- TypeScript 4.5+
- ts-node (para ejecución directa)

```bash
# Instalar ts-node globalmente si no lo tienes
npm install -g ts-node
```

## 📖 Documentación

Para documentación completa, consulta el [README.md](../README.md) principal.
