//const GEMINI_API_KEY = process.env.GEMINI_API_KEY;

function buildSystemPrompt() {
  return [
    "Eres un chatbot experto en datos de Colombia.",
    "Responde en español claro y con cifras cuando aplique.",
    "Usa solo el contexto recibido.",
    "Sé conciso pero informativo.",
  ].join(" ");
}

function buildUserPrompt(question, country, departments) {
  const context = {
    pais: country,
    departamentos: departments,
    metadata: {
      cantidadDepartamentos: departments.length,
      fuente: "https://api-colombia.com/api/v1",
    },
  };

  return [
    `Pregunta del usuario: ${question}`,
    "Contexto en JSON:",
    JSON.stringify(context, null, 2),
  ].join("\n\n");
}

async function askGeminiAPI({ question, country, departments }) {
  const response = await fetch('/api/chat', {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      question,
      country,
      departments,
    }),
  });

  const payload = await response.json().catch(() => ({}));

  if (!response.ok) {
    const errorMessage = payload?.error || "No se pudo generar respuesta del chatbot.";
    throw new Error(`Error: ${errorMessage}`);
  }

  const answer = payload?.answer?.trim();
  if (!answer) {
    throw new Error("El servicio devolvió una respuesta vacía.");
  }

  return answer;
}

export async function generateChatResponse({ question, country, departments }) {
  const cleanedQuestion = question.trim();

  if (!cleanedQuestion) {
    throw new Error("Escribe una pregunta para el chatbot.");
  }

  if (!country || !departments?.length) {
    throw new Error("Los datos aún no están listos. Intenta de nuevo cuando termine la carga.");
  }

  try {
    return await askGeminiAPI({
      question: cleanedQuestion,
      country,
      departments,
    });
  } catch (error) {
    throw new Error(`Error al generar respuesta: ${error.message}`);
  }
}
