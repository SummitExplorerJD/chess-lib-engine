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

### Fundamentos

| # | Archivo | Descripción |
|---|---------|-------------|
| 01 | `01-partida-basica.ts` | Crear partidas, hacer movimientos, reglas básicas |
| 02 | `02-movimientos-cuanticos.ts` | SPLIT, ENTANGLE, MEASURE - mecánicas cuánticas |

### Características Avanzadas

| # | Archivo | Descripción |
|---|---------|-------------|
| 03 | `03-inteligencia-artificial.ts` | IA con Minimax, dificultades, evaluación |
| 04 | `04-reloj-ajedrez.ts` | Controles de tiempo, incrementos, eventos |
| 05 | `05-modos-juego.ts` | 32 modos predefinidos, filtros, recomendaciones |
| 06 | `06-serializacion.ts` | FEN, PGN, QPGN, JSON - guardar/cargar |
| 07 | `07-analizador.ts` | Evaluación, amenazas, estructura de peones |

### Bases de Datos e Integración

| # | Archivo | Descripción |
|---|---------|-------------|
| 08 | `08-lichess-api.ts` | Opening Explorer, Cloud Analysis, Tablebases |
| 09 | `09-opening-books.ts` | Libros Polyglot, selección probabilística |
| 10 | `10-pgn-database.ts` | Cargar PGN, búsquedas, estadísticas |
| 11 | `11-analizador-mejorado.ts` | Análisis multi-fuente con confianza |

### Demo Completa

| # | Archivo | Descripción |
|---|---------|-------------|
| 12 | `12-demo-completa.ts` | Demo interactiva de todas las funcionalidades |

## 🎯 Por dónde empezar

1. **Nuevo en el motor**: Empieza con `01-partida-basica.ts`
2. **Interesado en cuántico**: Ve `02-movimientos-cuanticos.ts`
3. **Quieres IA fuerte**: Revisa `03-inteligencia-artificial.ts`
4. **Bases de datos**: Mira `08-lichess-api.ts` a `11-analizador-mejorado.ts`
5. **Ver todo rápido**: Ejecuta `12-demo-completa.ts`

## 📝 Notas

- Todos los ejemplos están en **español** con comentarios detallados
- Los ejemplos `08-lichess-api.ts` y `11-analizador-mejorado.ts` requieren **conexión a internet**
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
