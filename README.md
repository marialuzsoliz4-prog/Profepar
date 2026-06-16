# Profe Par 🧮

Tu **profesor particular** para la carrera de Actuario (Facultad de Ciencias
Económicas, UBA). Es una app web con chat que explica los temas **en criollo**,
con ejemplos de la vida real, y después refuerza con teoría, práctica y
simulacros de examen.

Arranca enfocado en **Análisis Matemático** y **Análisis Numérico**, pero está
preparado para sumar más materias fácilmente.

## ¿Cómo enseña?

Sigue siempre el mismo flujo (salvo que le pidas otra cosa):

1. **La intuición primero** — la idea en palabras simples, con una analogía o un
   ejemplo concreto.
2. **La formalización después** — recién ahí la definición precisa y el porqué
   riguroso.
3. **La práctica** — un ejemplo resuelto paso a paso, marcando los errores
   típicos.
4. **El cierre activo** — un ejercicio o pregunta para chequear que entendiste.

## Requisitos

- [Node.js](https://nodejs.org/) 20 o superior.
- Una **API key de Claude** (se obtiene en
  [console.anthropic.com](https://console.anthropic.com/) → Settings → API Keys).

## Puesta en marcha

```bash
# 1. Instalar dependencias
npm install

# 2. Configurar la clave de la API
cp .env.example .env
#    Abrí .env y pegá tu ANTHROPIC_API_KEY

# 3. Arrancar el servidor
npm start
```

Después abrí el navegador en **http://localhost:3000**.

Durante el desarrollo podés usar `npm run dev`, que reinicia el servidor solo
cuando cambiás un archivo.

## Cómo está armado

```
Profepar/
├── server.js              # Backend (Express). Proxea la API de Claude y hace streaming.
├── prompts/
│   └── profe-par.js       # El "cerebro": personalidad, forma de enseñar y materias.
├── public/                # Frontend (lo que ve el navegador)
│   ├── index.html
│   ├── styles.css
│   └── app.js             # Chat, streaming y render de Markdown + fórmulas (KaTeX).
├── .env.example
└── package.json
```

La clave de la API **vive solo en el servidor**: el navegador nunca la ve.

## Agregar una materia nueva

Editá `prompts/profe-par.js`:

1. Sumá una entrada en `MATERIAS` (ej. `probabilidad`, `algebra`).
2. Si querés, agregá un bloque de contexto específico en `CONTEXTO_MATERIAS`
   (temario, trampas típicas, para qué le sirve al actuario).

Listo: el selector de materias del frontend la toma automáticamente.

## Detalles técnicos

- Modelo: `claude-opus-4-8` (el más capaz de la familia Opus).
- Respuestas en **streaming** (se ven aparecer palabra por palabra).
- Las fórmulas se escriben en LaTeX (`$…$` y `$$…$$`) y se renderizan con KaTeX.

---

Hecho con cariño para que entender la carrera sea un poco menos cuesta arriba 💚
