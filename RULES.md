# ⚛️ Reglas del Ajedrez Cuántico

Este documento explica todas las reglas del ajedrez cuántico, incluyendo las mecánicas cuánticas especiales y todos los modos de juego disponibles.

## 📋 Tabla de Contenidos

1. [Reglas Básicas del Ajedrez](#reglas-básicas-del-ajedrez)
2. [Mecánica Cuántica](#mecánica-cuántica)
3. [Tipos de Movimientos](#tipos-de-movimientos)
4. [Niveles de Dificultad Cuántica](#niveles-de-dificultad-cuántica)
5. [Modos de Juego](#modos-de-juego)
6. [Control de Tiempo](#control-de-tiempo)

---

## ♟️ Reglas Básicas del Ajedrez

El motor soporta todas las reglas estándar del ajedrez FIDE:

### Movimiento de Piezas

| Pieza | Símbolo | Movimiento |
|-------|---------|------------|
| **Rey** | ♔ ♚ | Una casilla en cualquier dirección |
| **Dama** | ♕ ♛ | Cualquier número de casillas en línea recta o diagonal |
| **Torre** | ♖ ♜ | Cualquier número de casillas horizontal o vertical |
| **Alfil** | ♗ ♝ | Cualquier número de casillas en diagonal |
| **Caballo** | ♘ ♞ | En "L": 2 casillas + 1 perpendicular (salta piezas) |
| **Peón** | ♙ ♟ | 1 casilla adelante (2 en primer movimiento), captura en diagonal |

### Reglas Especiales

#### 🏰 Enroque (Castling)
- **Enroque corto (O-O)**: Rey se mueve 2 casillas hacia la torre del lado del rey
- **Enroque largo (O-O-O)**: Rey se mueve 2 casillas hacia la torre del lado de la dama

**Condiciones:**
- Ni el rey ni la torre han movido antes
- No hay piezas entre el rey y la torre
- El rey no está en jaque
- El rey no pasa por casillas atacadas
- El rey no termina en jaque

#### 🎯 Captura al Paso (En Passant)
Cuando un peón avanza 2 casillas desde su posición inicial y queda al lado de un peón enemigo, este puede capturarlo "al paso" en el siguiente turno, moviéndose a la casilla por la que pasó.

#### 👑 Promoción de Peón
Cuando un peón alcanza la última fila, debe ser promovido a:
- Dama (♕)
- Torre (♖)
- Alfil (♗)
- Caballo (♘)

### Fin de Partida

| Resultado | Descripción |
|-----------|-------------|
| **Jaque Mate** | El rey está en jaque y no hay movimientos legales |
| **Tablas por Ahogado** | No hay movimientos legales pero el rey no está en jaque |
| **Tablas por Material** | Material insuficiente para dar mate |
| **Tablas por Repetición** | La misma posición se repite 3 veces |
| **Regla de 50 Movimientos** | 50 movimientos sin captura ni movimiento de peón |
| **Tiempo Agotado** | Se acaba el tiempo de un jugador |

---

## ⚛️ Mecánica Cuántica

El ajedrez cuántico introduce conceptos de la mecánica cuántica al juego tradicional.

### 🌊 Superposición

Una pieza puede existir en **múltiples posiciones simultáneamente** con diferentes probabilidades.

```
Ejemplo: Un caballo en superposición

  a b c d e f g h
8 · · · · · · · · 8
7 · · · · · · · · 7
6 · · ♘~ · · · · · 6    ♘~ = Caballo en superposición
5 · · · · ♘~ · · · 5    (50% en c6, 50% en e5)
4 · · · · · · · · 4
```

**Características:**
- Cada posición tiene una **amplitud de probabilidad** (número complejo)
- La suma de probabilidades siempre es 100%
- La pieza "colapsa" a una sola posición cuando es observada/medida

### 🔗 Entrelazamiento (Entanglement)

Dos piezas pueden quedar **correlacionadas cuánticamente**. Cuando una colapsa, la otra también lo hace de forma relacionada.

```
Ejemplo: Dos alfiles entrelazados

Si Alfil A colapsa en c4 → Alfil B colapsa en f5
Si Alfil A colapsa en d3 → Alfil B colapsa en g6
```

**Reglas del entrelazamiento:**
- Máximo 2-3 entrelazamientos por pieza (según configuración)
- El entrelazamiento se rompe si una pieza es capturada
- Ambas piezas deben estar en superposición para entrelazarse

### 📐 Colapso de Función de Onda

El colapso ocurre cuando una pieza en superposición es "observada", forzándola a adoptar una posición definida.

**Causas de colapso:**

| Evento | Comportamiento |
|--------|----------------|
| **Captura** | La pieza atacante o defensora colapsa |
| **Jaque** | El rey en superposición puede colapsar |
| **Medición** | Movimiento voluntario para forzar colapso |
| **Probabilidad mínima** | Estados con <10% probabilidad desaparecen |

### 🎲 Probabilidades

Las probabilidades determinan el resultado del colapso:

```
Caballo en superposición:
- Posición A: 70% probabilidad
- Posición B: 30% probabilidad

Al colapsar: 70% de que aparezca en A, 30% en B
```

---

## 🎮 Tipos de Movimientos

### Movimientos Clásicos
Movimientos estándar de ajedrez sin componente cuántico.

```typescript
// Notación: Pe2-e4 (Peón de e2 a e4)
{
  type: 'CLASSICAL',
  from: { file: 4, rank: 1 },  // e2
  to: { file: 4, rank: 3 }     // e4
}
```

### ⚛️ SPLIT (División)

Divide una pieza en **superposición** entre dos posiciones.

```
Antes:                    Después:
  a b c d e f g h           a b c d e f g h
8 · · · · · · · · 8       8 · · · · · · · · 8
7 · · · · · · · · 7       7 · · · · · · · · 7
6 · · · · · · · · 6       6 · · ♘~ · · · · · 6
5 · · · · · · · · 5       5 · · · · · · · · 5
4 · · · · · · · · 4       4 · · · · ♘~ · · · 4
3 · · · · · ♘ · · 3       3 · · · · · · · · 3

Notación: Nf3^c6/e4 (Caballo se divide entre c6 y e4)
```

**Reglas del SPLIT:**
- La pieza debe poder moverse legalmente a ambas posiciones
- Cada posición recibe 50% de probabilidad
- Máximo 2-4 posiciones en superposición (según nivel)

### 🔗 ENTANGLE (Entrelazar)

Crea una **correlación cuántica** entre dos piezas.

```
Notación: Nc3~Bf4 (Entrelaza Caballo en c3 con Alfil en f4)
```

**Reglas del ENTANGLE:**
- Ambas piezas deben pertenecer al mismo jugador
- Al menos una debe estar en superposición
- Crea correlación permanente hasta colapso

### 📐 MEASURE (Medir)

Fuerza el **colapso** de una pieza en superposición.

```
Antes (superposición):    Después (colapsado):
  ♘~ en c6 (60%)            ♘ en c6 (100%)
  ♘~ en e4 (40%)            

Notación: M(Nc6) (Medir caballo, colapsa a c6)
```

**Usos estratégicos:**
- Asegurar una posición importante
- Forzar colapso antes de captura
- Eliminar estados no deseados

### ⚔️ QUANTUM_CAPTURE (Captura Cuántica)

Captura de/a piezas en superposición.

```
Escenario: Capturar pieza en superposición

Caballo enemigo:
- 70% en c6
- 30% en e5

Al capturar c6:
- 70% probabilidad de éxito (captura exitosa)
- 30% probabilidad de fallo (caballo estaba en e5)
```

**Resultados posibles:**
1. **Captura exitosa**: La pieza estaba ahí, es eliminada
2. **Fallo**: La pieza no estaba ahí, se revela su posición real
3. **Colapso mutuo**: Ambas piezas colapsan

---

## 🎚️ Niveles de Dificultad Cuántica

### 🎯 CLASSICAL (Clásico)
Ajedrez tradicional sin mecánica cuántica.

| Parámetro | Valor |
|-----------|-------|
| Superposiciones | ❌ Deshabilitado |
| Entrelazamiento | ❌ Deshabilitado |
| Medición | ❌ Deshabilitado |

### 🌱 BEGINNER (Principiante)
Introducción suave a la mecánica cuántica.

| Parámetro | Valor |
|-----------|-------|
| Max Superposiciones | 2 |
| Entrelazamiento | ❌ Deshabilitado |
| Colapso en captura | ✅ Sí |
| Colapso en jaque | ✅ Sí |

### ⚖️ INTERMEDIATE (Intermedio)
Balance entre clásico y cuántico.

| Parámetro | Valor |
|-----------|-------|
| Max Superposiciones | 2 |
| Max Entrelazamientos | 2 |
| Colapso en captura | ✅ Sí |
| Colapso en jaque | ✅ Sí |
| Umbral mínimo | 10% |

### 🔥 ADVANCED (Avanzado)
Mecánica cuántica completa.

| Parámetro | Valor |
|-----------|-------|
| Max Superposiciones | 3 |
| Max Entrelazamientos | 2 |
| Colapso en captura | ✅ Sí |
| Colapso en jaque | ✅ Sí |
| Umbral mínimo | 5% |

### 🌌 EXPERT (Experto)
Máxima complejidad cuántica.

| Parámetro | Valor |
|-----------|-------|
| Max Superposiciones | 4 |
| Max Entrelazamientos | 3 |
| Colapso en captura | Configurable |
| Colapso en jaque | Configurable |
| Umbral mínimo | 1% |

---

## 🎮 Modos de Juego

### ♟️ Modos Clásicos

| Modo | Descripción | Tiempo | Oponente |
|------|-------------|--------|----------|
| **Clásico vs Humano** | Ajedrez tradicional | Sin límite | Humano |
| **Clásico vs IA (Fácil)** | IA principiante | Sin límite | IA Profundidad 2 |
| **Clásico vs IA (Medio)** | IA intermedia | Sin límite | IA Profundidad 4 |
| **Clásico vs IA (Difícil)** | IA avanzada | Sin límite | IA Profundidad 6 |
| **Clásico vs IA (Experto)** | IA de alto nivel | Sin límite | IA Profundidad 8 |

### ⚛️ Modos Cuánticos

| Modo | Descripción | Nivel Cuántico | Oponente |
|------|-------------|----------------|----------|
| **Cuántico Principiante** | Introducción al ajedrez cuántico | Beginner | Humano |
| **Cuántico vs Humano** | Ajedrez cuántico completo | Intermediate | Humano |
| **Cuántico Avanzado** | Todas las características | Advanced | Humano |
| **Cuántico Experto** | Máxima complejidad | Expert | Humano |
| **Cuántico vs IA (Fácil)** | IA que usa superposición | Beginner | IA + Quantum |
| **Cuántico vs IA (Medio)** | IA con estrategia cuántica | Intermediate | IA + Quantum |
| **Cuántico vs IA (Difícil)** | IA experta en cuántico | Advanced | IA + Quantum |

### ⚡ Modos Rápidos (Speed)

| Modo | Tiempo | Incremento | Categoría |
|------|--------|------------|-----------|
| **Bullet 1+0** | 1 min | 0s | 🚀 Bullet |
| **Bullet 1+1** | 1 min | 1s | 🚀 Bullet |
| **Bullet 2+1** | 2 min | 1s | 🚀 Bullet |
| **Blitz 3+0** | 3 min | 0s | ⚡ Blitz |
| **Blitz 3+2** | 3 min | 2s | ⚡ Blitz |
| **Blitz 5+0** | 5 min | 0s | ⚡ Blitz |
| **Blitz 5+3** ⭐ | 5 min | 3s | ⚡ Blitz |
| **Rapid 10+0** | 10 min | 0s | 🏃 Rapid |
| **Rapid 10+5** | 10 min | 5s | 🏃 Rapid |
| **Rapid 15+10** | 15 min | 10s | 🏃 Rapid |
| **Classical 30+0** | 30 min | 0s | 🏆 Classical |
| **Classical 30+30** | 30 min | 30s | 🏆 Classical |
| **Blitz Cuántico 5+3** | 5 min | 3s | ⚛️⚡ Quantum Speed |

### 📚 Modos de Entrenamiento

| Modo | Descripción | Características |
|------|-------------|-----------------|
| **Modo Análisis** | Analiza posiciones | Sin oponente, deshacer ilimitado |
| **Práctica de Aperturas** | Entrena aperturas | Sugerencias habilitadas |
| **Práctica de Finales** | Entrena finales | Evaluación visible |
| **Tutorial Cuántico** | Aprende mecánica cuántica | Guía paso a paso |
| **Entrenamiento Cronometrado** | 30s por movimiento | Presión de tiempo |

### 🎉 Modos Especiales/Divertidos

| Modo | Descripción | Características Especiales |
|------|-------------|---------------------------|
| **¡Caos Cuántico!** 🌀 | Máxima aleatoriedad | 4 superposiciones, NO colapsa en captura |
| **Rey Cuántico** 👑 | Solo el rey es cuántico | Poderes limitados al rey |
| **Hyper Bullet** 💨 | 30 segundos totales | ¡Velocidad extrema! |
| **Desafío Cuántico** 🏆 | IA experta + cuántico | El reto máximo |

---

## ⏱️ Control de Tiempo

### Modos de Tiempo

| Modo | Descripción | Ejemplo |
|------|-------------|---------|
| **Sudden Death** | Tiempo fijo total | 5 minutos |
| **Fischer** | Tiempo + incremento por movimiento | 5+3 (5 min + 3s/mov) |
| **Bronstein** | Delay antes de contar tiempo | 5 min + 3s delay |
| **Move Time** | Tiempo por movimiento | 30s/movimiento |
| **Unlimited** | Sin límite de tiempo | ∞ |

### Categorías de Tiempo (FIDE)

| Categoría | Tiempo Estimado | Descripción |
|-----------|-----------------|-------------|
| 🚀 **Bullet** | < 3 minutos | Ultra rápido |
| ⚡ **Blitz** | 3-10 minutos | Rápido |
| 🏃 **Rapid** | 10-30 minutos | Ritmo moderado |
| 🏆 **Classical** | > 30 minutos | Partida seria |

### Eventos del Reloj

| Evento | Descripción |
|--------|-------------|
| `tick` | Cada segundo |
| `low_time` | Menos de 30 segundos |
| `critical_time` | Menos de 10 segundos |
| `flag_fallen` | Tiempo agotado (pierde) |

---

## 📊 Resumen de Configuraciones

### Tabla de Parámetros por Nivel

| Parámetro | Classical | Beginner | Intermediate | Advanced | Expert |
|-----------|-----------|----------|--------------|----------|--------|
| Split | ❌ | ✅ | ✅ | ✅ | ✅ |
| Entangle | ❌ | ❌ | ✅ | ✅ | ✅ |
| Measure | ❌ | ✅ | ✅ | ✅ | ✅ |
| Max Superposiciones | 1 | 2 | 2 | 3 | 4 |
| Max Entrelazamientos | 0 | 0 | 2 | 2 | 3 |
| Colapso Captura | - | ✅ | ✅ | ✅ | ⚙️ |
| Colapso Jaque | - | ✅ | ✅ | ✅ | ⚙️ |
| Umbral Mínimo | - | 10% | 10% | 5% | 1% |

### Valores de Piezas (Centipawns)

| Pieza | Valor | Símbolo |
|-------|-------|---------|
| Peón | 100 | ♙ |
| Caballo | 320 | ♘ |
| Alfil | 330 | ♗ |
| Torre | 500 | ♖ |
| Dama | 900 | ♕ |
| Rey | ∞ | ♔ |

---

## 🎯 Estrategias Cuánticas

### Consejos para Principiantes

1. **Usa SPLIT defensivamente**: Divide piezas importantes para protegerlas
2. **Mide antes de atacar**: Asegura posiciones antes de capturas importantes
3. **Observa probabilidades**: Ataca posiciones con alta probabilidad

### Consejos Avanzados

1. **Entrelaza piezas estratégicas**: Crea correlaciones que beneficien tu posición
2. **Manipula colapsos**: Fuerza colapsos favorables con capturas calculadas
3. **Superposición ofensiva**: Amenaza múltiples casillas simultáneamente
4. **Bloqueo cuántico**: Coloca piezas en superposición para controlar más espacio

---

*Este documento describe las reglas del Motor de Ajedrez Cuántico v1.0*
