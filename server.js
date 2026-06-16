import "dotenv/config";
import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import Anthropic from "@anthropic-ai/sdk";

import { construirSystemPrompt, MATERIAS } from "./prompts/profe-par.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const PORT = process.env.PORT || 3000;
const MODELO = "claude-opus-4-8";

if (!process.env.ANTHROPIC_API_KEY) {
  console.error(
    "\n⚠️  Falta ANTHROPIC_API_KEY.\n" +
      "   Copiá .env.example a .env y completá tu clave de la API de Claude.\n",
  );
}

const client = new Anthropic(); // lee ANTHROPIC_API_KEY del entorno

const app = express();
app.use(express.json({ limit: "1mb" }));
app.use(express.static(path.join(__dirname, "public")));

// Lista de materias disponibles (la usa el frontend para armar el selector).
app.get("/api/materias", (_req, res) => {
  const materias = Object.entries(MATERIAS).map(([id, m]) => ({
    id,
    nombre: m.nombre,
    descripcion: m.descripcion,
  }));
  res.json({ materias });
});

// Endpoint de chat con streaming (Server-Sent Events).
app.post("/api/chat", async (req, res) => {
  const { messages, materia } = req.body || {};

  if (!Array.isArray(messages) || messages.length === 0) {
    res.status(400).json({ error: "Faltan los mensajes de la conversación." });
    return;
  }

  // Solo dejamos pasar lo que necesita la API: role + content (texto).
  const historial = messages
    .filter((m) => m && (m.role === "user" || m.role === "assistant"))
    .map((m) => ({ role: m.role, content: String(m.content ?? "") }));

  const system = construirSystemPrompt(materia);

  // Cabeceras para streaming tipo SSE.
  res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders?.();

  const enviar = (evento, datos) => {
    res.write(`event: ${evento}\n`);
    res.write(`data: ${JSON.stringify(datos)}\n\n`);
  };

  try {
    const stream = client.messages.stream({
      model: MODELO,
      max_tokens: 8000,
      thinking: { type: "adaptive" },
      output_config: { effort: "high" },
      system,
      messages: historial,
    });

    stream.on("text", (delta) => enviar("delta", { text: delta }));

    // Si el cliente cierra la pestaña, abortamos la generación.
    res.on("close", () => stream.abort());

    await stream.finalMessage();
    enviar("done", {});
  } catch (err) {
    console.error("Error en /api/chat:", err?.message || err);
    enviar("error", {
      message:
        "Uy, algo falló al generar la respuesta. Revisá que la API key sea válida y volvé a intentar.",
    });
  } finally {
    res.end();
  }
});

app.listen(PORT, () => {
  console.log(`\n  Profe Par andando en  http://localhost:${PORT}\n`);
});
