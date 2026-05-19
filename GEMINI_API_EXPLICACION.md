# ¿Por qué este proyecto no usa `import { GoogleGenAI } from "@google/genai"`?

La documentación oficial de Gemini muestra este código como punto de partida:

```js
import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({});

async function main() {
  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: "Explain how AI works in a few words",
  });
  console.log(response.text);
}

await main();
```

Este proyecto **no usa ese código** por tres razones fundamentales:

---

## 1. Entorno: Navegador vs Node.js con módulos npm

El código de la documentación está diseñado para **Node.js con npm**, donde puedes instalar paquetes:

```bash
npm install @google/genai
```

Este proyecto es **Vanilla JavaScript en el navegador**. El navegador no puede ejecutar `import` de paquetes npm instalados localmente sin un bundler (Webpack, Vite, etc.).

Fíjate en el `package.json` — **no tiene ninguna dependencia** (`dependencies` está ausente), lo que confirma que este proyecto no instala paquetes externos.

---

## 2. La API Key NO puede ir en el frontend (seguridad)

Si usaras `GoogleGenAI` directamente en el browser, tu `GEMINI_API_KEY` quedaría **expuesta públicamente** en el código fuente. Cualquiera podría verla con DevTools y abusar de ella.

Por eso este proyecto usa una arquitectura de **proxy seguro**:

```
Navegador (js/llm.js)       Servidor Node (server.js)        API Gemini
      │                              │                              │
      │── POST /api/chat ──────────►│                              │
      │                              │── fetch() con API KEY ──────►│
      │                              │◄── respuesta ───────────────│
      │◄── respuesta ────────────────│
```

- El **navegador** llama a `/api/chat` en el servidor propio (sin exponer nada).
- El **servidor** lee la `GEMINI_API_KEY` desde el archivo `.env` y llama a Gemini.
- La clave **nunca llega al browser**.

---

## 3. Llama la REST API directamente en lugar del SDK

En `server.js` el servidor hace un `fetch` directo al endpoint REST de Gemini:

```js
fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    contents: [{ parts: [{ text: `${systemPrompt}\n\n${userPrompt}` }] }]
  }),
});
```

Esto es **equivalente** a lo que hace el SDK `@google/genai` internamente. El SDK es solo una envoltura conveniente sobre esta misma REST API, pero instalar un paquete no es necesario cuando `fetch` nativo lo resuelve.

---

## Resumen comparativo

|                   | Documentación Gemini | Este proyecto |
|---                |---                   |---            |
| Entorno           | Node.js + npm        | VanillaJS                                    (browser + Node sin deps) |
| API Key           | En el código cliente | En `.env` del                                     servidor (seguro)    |
|Llama a Geminidesde| Frontend directamente | Backend como proxy |
| Usa SDK           | `@google/genai`       | `fetch()` directo a la REST API |

---

## Conclusión

El curso te enseña el SDK `@google/genai` para aprender la API de forma simple y directa.  
Este proyecto aplica **buenas prácticas de seguridad** para un entorno de producción real:
la API Key vive solo en el servidor y el browser nunca la ve.
