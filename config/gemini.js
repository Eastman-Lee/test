import dotenv from "dotenv";
dotenv.config();
import { GoogleGenerativeAI } from "@google/generative-ai";

const apiKey = process.env.GEMINI_API_KEY;
let genAI = apiKey ? new GoogleGenerativeAI(apiKey) : null;

function extractText(resp) {
  try {
    if (!resp) return "";
    if (typeof resp.text === "function") return resp.text();
    const cand = resp.candidates?.[0];
    const parts = cand?.content?.parts;
    if (Array.isArray(parts)) {
      const t = parts.map(p => p?.text || "").join("").trim();
      if (t) return t;
    }
    return JSON.stringify(resp);
  } catch { return ""; }
}

async function callOnce(modelName, prompt, signal) {
  const model = genAI.getGenerativeModel({ model: modelName, generationConfig: { temperature: 0.8 } });
  const result = await model.generateContent({ contents: [{ role: "user", parts: [{ text: prompt }]}] }, { signal });
  const txt = extractText(result.response);
  return { text: () => txt };
}

// 일반 호출 (2.0 flash → 1.5 flash → 1.5 pro)
export async function runGemini(prompt, prefer = "gemini-2.0-flash") {
  if (!genAI) {
    return { text: () => JSON.stringify({
      reply:"데모 모드 응답입니다.",
      analysis:{sentiment:"neutral", intensity:0.2, keywords:[]},
      xp_delta:1, severity:"none"
    })};
  }
  const models =
    prefer === "gemini-1.5-pro" ? ["gemini-1.5-pro","gemini-1.5-flash"]
    : prefer === "gemini-1.5-flash" ? ["gemini-1.5-flash","gemini-1.5-pro"]
    : ["gemini-2.0-flash","gemini-1.5-flash","gemini-1.5-pro"];

  for (const m of models) {
    for (let attempt = 0; attempt < 3; attempt++) {
      const ctrl = new AbortController();
      const to = setTimeout(() => ctrl.abort(), 10000);
      try {
        const res = await callOnce(m, prompt, ctrl.signal);
        clearTimeout(to);
        const txt = await res.text();
        if (txt && String(txt).trim()) return { text: () => txt };
      } catch {
        clearTimeout(to);
        await new Promise(r => setTimeout(r, 300*(attempt+1)));
      }
    }
  }
  return { text: () => JSON.stringify({
    reply:"잠깐 연결이 불안정해. 다시 한 번만 말해줄래?",
    analysis:{sentiment:"neutral", intensity:0, keywords:[]},
    xp_delta:1, severity:"none"
  })};
}

// 스트리밍 (텍스트 델타 콜백)
export async function runGeminiStream(prompt, onDelta, prefer = "gemini-2.0-flash") {
  if (!genAI) { onDelta("데모 모드 응답입니다."); return "데모 모드 응답입니다."; }
  const models = ["gemini-2.0-flash","gemini-1.5-flash","gemini-1.5-pro"];
  let acc = "";
  for (const m of (prefer ? [prefer, ...models.filter(x=>x!==prefer)] : models)) {
    try {
      const model = genAI.getGenerativeModel({ model: m, generationConfig: { temperature: 0.8 } });
      const stream = await model.generateContentStream({ contents: [{ role: "user", parts: [{ text: prompt }]}] });
      for await (const chunk of stream.stream) {
        const ch = chunk?.text() || "";
        if (ch) { acc += ch; onDelta(ch); }
      }
      if (acc) return acc;
    } catch {
      // 다음 모델로 페일오버
    }
  }
  return acc;
}
