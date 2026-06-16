// =============================================================================
//  Profe Par — lógica del frontend
// =============================================================================

const chatEl = document.getElementById("chat");
const formEl = document.getElementById("form");
const inputEl = document.getElementById("input");
const sendBtn = document.getElementById("send");
const resetBtn = document.getElementById("reset");
const materiaSel = document.getElementById("materia");

// Historial de la conversación que mandamos al servidor.
let messages = [];
let generando = false;

const SUGERENCIAS = [
  "Explicame qué es una derivada, en criollo",
  "No entiendo para qué sirve una integral",
  "Tomame un repaso de límites",
  "¿Cómo funciona el método de Newton-Raphson?",
];

// ---------- Markdown + Matemática ----------
marked.setOptions({ breaks: true, gfm: true });

function renderContenido(el, texto) {
  el.innerHTML = marked.parse(texto);
  if (window.renderMathInElement) {
    window.renderMathInElement(el, {
      delimiters: [
        { left: "$$", right: "$$", display: true },
        { left: "$", right: "$", display: false },
        { left: "\\(", right: "\\)", display: false },
        { left: "\\[", right: "\\]", display: true },
      ],
      throwOnError: false,
    });
  }
}

// ---------- UI ----------
function pantallaBienvenida() {
  chatEl.innerHTML = "";
  const w = document.createElement("div");
  w.className = "welcome";
  w.innerHTML = `
    <h2>¡Hola! Soy Profe Par 👋</h2>
    <p>Estoy para ayudarte a <strong>entender</strong> los temas de la carrera,
    en criollo y con ejemplos de la vida real. Después le metemos teoría,
    práctica y simulacros de examen.</p>
    <p>Elegí una materia arriba y contame qué querés trabajar.</p>
    <div class="suggestions"></div>
  `;
  const cont = w.querySelector(".suggestions");
  for (const s of SUGERENCIAS) {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = s;
    b.addEventListener("click", () => {
      inputEl.value = s;
      enviar();
    });
    cont.appendChild(b);
  }
  chatEl.appendChild(w);
}

function quitarBienvenida() {
  const w = chatEl.querySelector(".welcome");
  if (w) w.remove();
}

function crearMensaje(rol) {
  const msg = document.createElement("div");
  msg.className = `msg ${rol}`;

  const avatar = document.createElement("div");
  avatar.className = "avatar";
  avatar.textContent = rol === "user" ? "Vos" : "∂";

  const bubble = document.createElement("div");
  bubble.className = "bubble";

  msg.appendChild(avatar);
  msg.appendChild(bubble);
  chatEl.appendChild(msg);
  pegarAbajo();
  return bubble;
}

function pegarAbajo() {
  chatEl.scrollTop = chatEl.scrollHeight;
}

function setGenerando(v) {
  generando = v;
  sendBtn.disabled = v;
  inputEl.disabled = v;
}

// ---------- Envío con streaming ----------
async function enviar() {
  const texto = inputEl.value.trim();
  if (!texto || generando) return;

  quitarBienvenida();

  // Mensaje del usuario
  messages.push({ role: "user", content: texto });
  const burbujaUser = crearMensaje("user");
  burbujaUser.textContent = texto;

  inputEl.value = "";
  ajustarAltura();
  setGenerando(true);

  // Burbuja del asistente (se va completando)
  const burbujaBot = crearMensaje("assistant");
  burbujaBot.classList.add("cursor");
  let acumulado = "";

  try {
    const resp = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messages, materia: materiaSel.value }),
    });

    if (!resp.ok || !resp.body) {
      throw new Error("No se pudo conectar con el servidor.");
    }

    const reader = resp.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });

      // Parseo de eventos SSE: bloques separados por línea en blanco.
      const bloques = buffer.split("\n\n");
      buffer = bloques.pop() || "";

      for (const bloque of bloques) {
        const linEvento = bloque.match(/^event: (.+)$/m);
        const linDatos = bloque.match(/^data: (.+)$/m);
        if (!linEvento || !linDatos) continue;

        const evento = linEvento[1].trim();
        const datos = JSON.parse(linDatos[1]);

        if (evento === "delta") {
          acumulado += datos.text;
          renderContenido(burbujaBot, acumulado);
          pegarAbajo();
        } else if (evento === "error") {
          throw new Error(datos.message);
        }
      }
    }

    burbujaBot.classList.remove("cursor");
    renderContenido(burbujaBot, acumulado);
    messages.push({ role: "assistant", content: acumulado });
  } catch (err) {
    burbujaBot.classList.remove("cursor");
    burbujaBot.classList.add("error");
    burbujaBot.textContent =
      (err && err.message) ||
      "Uy, algo falló. Fijate que el servidor esté corriendo y que la API key sea válida.";
    // Sacamos el turno del usuario que quedó sin respuesta del historial,
    // así puede reintentar limpio.
    messages.pop();
  } finally {
    setGenerando(false);
    inputEl.focus();
  }
}

// ---------- Inputs ----------
function ajustarAltura() {
  inputEl.style.height = "auto";
  inputEl.style.height = Math.min(inputEl.scrollHeight, 200) + "px";
}

inputEl.addEventListener("input", ajustarAltura);

inputEl.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && !e.shiftKey) {
    e.preventDefault();
    enviar();
  }
});

formEl.addEventListener("submit", (e) => {
  e.preventDefault();
  enviar();
});

resetBtn.addEventListener("click", () => {
  if (generando) return;
  messages = [];
  pantallaBienvenida();
  inputEl.focus();
});

// ---------- Carga inicial ----------
async function cargarMaterias() {
  try {
    const resp = await fetch("/api/materias");
    const { materias } = await resp.json();
    for (const m of materias) {
      const opt = document.createElement("option");
      opt.value = m.id;
      opt.textContent = m.nombre;
      if (m.id === "analisis") opt.selected = true; // arrancamos acá
      materiaSel.appendChild(opt);
    }
  } catch {
    const opt = document.createElement("option");
    opt.value = "general";
    opt.textContent = "General";
    materiaSel.appendChild(opt);
  }
}

cargarMaterias();
pantallaBienvenida();
inputEl.focus();
