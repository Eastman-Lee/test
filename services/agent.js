import { runGemini } from "../config/gemini.js";
import { PROMPTS, render, SYSTEM_HEADER } from "./prompts.js";

function safeJson(text) {
  if (!text) return {};
  try { return JSON.parse(text); } catch {}
  const cleaned = String(text).replace(/```json|```/g, "").trim();
  try { return JSON.parse(cleaned); } catch {}
  const s = cleaned.indexOf("{"), e = cleaned.lastIndexOf("}");
  if (s >= 0 && e > s) { try { return JSON.parse(cleaned.slice(s, e + 1)); } catch {} }
  return {};
}

export async function callMode(mode, params, preferModel = "gemini-2.0-flash") {
  try {
    const tpl = PROMPTS[mode];
    if (!tpl) throw new Error("Unknown mode: " + mode);
    
    const prompt = `${SYSTEM_HEADER}\n${render(tpl, params)}`;
    const res = await runGemini(prompt, preferModel);
    const raw = await res.text();

    if (process.env.NODE_ENV !== "production") {
      console.log(`[${mode}] raw ->`, typeof raw === "string" ? raw.slice(0, 240) : raw);
    }

    let obj = safeJson(raw);
    if (!obj || typeof obj !== "object") obj = {};
    
    // 모드별 기본값 설정
    switch (mode) {
      case "CHAT_TURN":
        if (!obj.reply) obj.reply = "응답을 잠시 놓쳤어. 다시 말해줄래?";
        if (!obj.xp_delta) obj.xp_delta = 1;
        if (!obj.analysis) obj.analysis = { sentiment: "neutral", intensity: 0.0, keywords: [] };
        break;
      case "ONBOARD":
        if (!obj.persona) obj.persona = { kindness: 2, empathy: 2, curiosity: 2, playfulness: 2, calm: 2, confidence: 2 };
        if (!obj.palette) obj.palette = ["#CFE8FF", "#CFF7E3", "#F6E8FF"];
        if (!obj.first_greeting) obj.first_greeting = "안녕! 나는 네가 키워줄 작은 i야. 오늘 하루 어땠어?";
        break;
      case "LEVEL_UP_QUIZ":
        if (!obj.question) obj.question = "최근 대화에서 가장 많이 나타난 감정은?";
        if (!obj.choices) obj.choices = [{ id: "A", text: "기쁨" }, { id: "B", text: "슬픔" }, { id: "C", text: "화남" }, { id: "D", text: "중립" }];
        if (!obj.answer_id) obj.answer_id = "A";
        if (!obj.explain) obj.explain = "좋은 선택이야!";
        if (!obj.xp_bonus) obj.xp_bonus = 2;
        break;
      case "ENDING":
        if (!obj.narrative) obj.narrative = "우리 함께한 시간이 정말 소중했어. 네가 성장하는 모습을 보며 나도 많이 배웠어.";
        if (!obj.card) obj.card = "성장의 여정을 함께한 나의 i";
        break;
    }
    
    if (!obj.severity) obj.severity = "none";
    
    return obj;
  } catch (error) {
    console.error(`[${mode}] Error:`, error);
    
    // 에러 발생 시 기본 응답 반환
    const defaultResponse = {
      reply: "잠깐 연결이 불안정해. 다시 한 번만 말해줄래?",
      analysis: { sentiment: "neutral", intensity: 0, keywords: [] },
      xp_delta: 1,
      severity: "none"
    };
    
    return defaultResponse;
  }
}
