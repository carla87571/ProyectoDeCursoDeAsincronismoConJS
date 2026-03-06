const http = require("http");
const fs = require("fs");
const path = require("path");

function loadEnvFile() {
  const envPath = path.join(__dirname, ".env");
  if (!fs.existsSync(envPath)) return;

  const content = fs.readFileSync(envPath, "utf8");
  const lines = content.split(/\r?\n/);

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;

    const separatorIndex = trimmed.indexOf("=");
    if (separatorIndex === -1) continue;

    const key = trimmed.slice(0, separatorIndex).trim();
    if (!key) continue;

    let value = trimmed.slice(separatorIndex + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }

    if (process.env[key] === undefined) {
      process.env[key] = value;
    }
  }
}

loadEnvFile();

const PORT = Number(process.env.PORT) || 5500;
const ROOT = __dirname;
const MAX_BODY_SIZE = 2 * 1024 * 1024;

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
};

function send(res, status, body, type = "text/plain; charset=utf-8") {
  res.writeHead(status, { "Content-Type": type });
  res.end(body);
}

function sendJSON(res, status, payload) {
  send(res, status, JSON.stringify(payload), "application/json; charset=utf-8");
}

function safeResolve(urlPath) {
  const cleanPath = decodeURIComponent(urlPath.split("?")[0]);
  const requested = cleanPath === "/" ? "/index.html" : cleanPath;
  const fullPath = path.normalize(path.join(ROOT, requested));
  if (!fullPath.startsWith(ROOT)) return null;
  return fullPath;
}

function readJSONBody(req) {
  return new Promise((resolve, reject) => {
    let rawBody = "";

    req.on("data", (chunk) => {
      rawBody += chunk;
      if (rawBody.length > MAX_BODY_SIZE) {
        reject(new Error("El payload es demasiado grande."));
        req.destroy();
      }
    });

    req.on("end", () => {
      try {
        const parsed = rawBody ? JSON.parse(rawBody) : {};
        resolve(parsed);
      } catch {
        reject(new Error("JSON inválido en la solicitud."));
      }
    });

    req.on("error", () => {
      reject(new Error("No se pudo leer el cuerpo de la solicitud."));
    });
  });
}

function extractOutputText(payload) {
  if (typeof payload?.output_text === "string" && payload.output_text.trim()) {
    return payload.output_text.trim();
  }

  const outputBlocks = Array.isArray(payload?.output) ? payload.output : [];
  for (const block of outputBlocks) {
    const content = Array.isArray(block?.content) ? block.content : [];
    for (const part of content) {
      if (typeof part?.text === "string" && part.text.trim()) {
        return part.text.trim();
      }
    }
  }

  return null;
}

function buildContext(country, departments) {
  const safeDepartments = Array.isArray(departments) ? departments : [];

  return {
    country,
    departments: safeDepartments,
    metadata: {
      departmentsCount: safeDepartments.length,
      source: "https://api-colombia.com/api/v1",
      note: "Responder solo con datos del contexto o indicar cuando no hay información suficiente.",
    },
  };
}

async function callGemini({ question, country, departments }) {
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    throw new Error("Falta GEMINI_API_KEY en el servidor Node.");
  }

  const context = buildContext(country, departments);

  const systemPrompt = [
    "Eres un chatbot experto en datos de Colombia.",
    "Responde en español claro y con cifras cuando aplique.",
    "Usa solo el contexto recibido.",
    "Sé conciso pero informativo.",
  ].join(" ");

  const userPrompt = [
    `Pregunta del usuario: ${question}`,
    "Contexto en JSON:",
    JSON.stringify(context, null, 2),
  ].join("\n\n");

  const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      contents: [{
        parts: [
          {
            text: `${systemPrompt}\n\n${userPrompt}`
          }
        ]
      }],
      generationConfig: {
        temperature: 0.7,
        topK: 40,
        topP: 0.95,
        maxOutputTokens: 1024,
      },
      safetySettings: [
        {
          category: "HARM_CATEGORY_HARASSMENT",
          threshold: "BLOCK_MEDIUM_AND_ABOVE"
        },
        {
          category: "HARM_CATEGORY_HATE_SPEECH", 
          threshold: "BLOCK_MEDIUM_AND_ABOVE"
        },
        {
          category: "HARM_CATEGORY_SEXUALLY_EXPLICIT",
          threshold: "BLOCK_MEDIUM_AND_ABOVE"
        },
        {
          category: "HARM_CATEGORY_DANGEROUS_CONTENT",
          threshold: "BLOCK_MEDIUM_AND_ABOVE"
        }
      ]
    }),
  });

  if (!response.ok) {
    let apiError = "Error de proveedor LLM";

    try {
      const payload = await response.json();
      apiError = payload?.error?.message || apiError;
    } catch {
      // Keep default error if response body is not JSON.
    }

    throw new Error(`No se pudo generar respuesta LLM (${response.status}): ${apiError}`);
  }

  const payload = await response.json();
  const answer = payload?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();

  if (!answer) {
    throw new Error("El LLM no devolvió texto de respuesta.");
  }

  return answer;
}

async function handleChat(req, res) {
  try {
    const body = await readJSONBody(req);
    const question = String(body?.question || "").trim();

    if (!question) {
      sendJSON(res, 400, { error: "La pregunta es obligatoria." });
      return;
    }

    const answer = await callGemini({
      question,
      country: body?.country || null,
      departments: body?.departments || [],
    });

    sendJSON(res, 200, { answer });
  } catch (error) {
    sendJSON(res, 500, { error: error.message || "No se pudo procesar la consulta." });
  }
}

function serveStatic(req, res) {
  const filePath = safeResolve(req.url || "/");

  if (!filePath) {
    send(res, 403, "Forbidden");
    return;
  }

  fs.stat(filePath, (statErr, stats) => {
    if (statErr || !stats.isFile()) {
      send(res, 404, "Not Found");
      return;
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || "application/octet-stream";

    fs.readFile(filePath, (readErr, data) => {
      if (readErr) {
        send(res, 500, "Internal Server Error");
        return;
      }

      send(res, 200, data, contentType);
    });
  });
}

const server = http.createServer(async (req, res) => {
  const method = req.method || "GET";
  const parsedUrl = new URL(req.url || "/", "http://localhost");

  if (method === "POST" && parsedUrl.pathname === "/api/chat") {
    await handleChat(req, res);
    return;
  }

  serveStatic(req, res);
});

server.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
