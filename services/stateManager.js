import fs from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DB_PATH = path.join(__dirname, "..", "db", "memory.json");

async function readDB() {
  try { return JSON.parse(await fs.readFile(DB_PATH, "utf-8") || "{}"); }
  catch { return {}; }
}
async function writeDB(db) { await fs.writeFile(DB_PATH, JSON.stringify(db, null, 2), "utf-8"); }

export async function getUserState(userId) {
  const db = await readDB();
  if (!db[userId]) {
    db[userId] = {
      profile: { tone: "다정", age: "", mbti: "", interests: [] },
      flags: { onboarded: false, ended: false, has_quest: false, quest_completed: false },
      stage: "infant",
      xp: 0,
      level_turns: 0,
      grad_turns: 0, // ★ graduate 전용 카운터
      persona: { kindness:2, empathy:2, curiosity:2, playfulness:2, calm:2, confidence:2 },
      palette: ["#CFE8FF","#CFF7E3","#F6E8FF"],
      avatar: { mood: "smile", expression: "😊" },
      items: [],
      achievements: [],
      current_quest: null,
      logs: [],
      emotions: { timeline: [], recent: [], dominant: "neutral" }
    };
    await writeDB(db);
  }
  return db[userId];
}

export async function setUserState(userId, state) {
  const db = await readDB();
  db[userId] = state;
  await writeDB(db);
  return state;
}

export function addXPandMaybeLevelUp(state, n = 1) {
  const before = state.stage;
  state.xp += n;
  state.level_turns += n;

  const order = ["infant","toddler","child","teen","graduate"];
  if (state.level_turns >= 10) {
    state.level_turns = 0;
    const idx = order.indexOf(state.stage);
    state.stage = order[Math.min(idx + 1, order.length - 1)];
    if (state.stage === "graduate" && before !== "graduate") state.grad_turns = 0;
  }
  if (state.stage === "graduate") state.grad_turns += n;
  return state.stage !== before;
}

export function maybeEnd(state) {
  if (state.stage === "graduate" && state.grad_turns >= 10) {
    state.flags.ended = true;
  }
  return state.flags.ended;
}

export function summarize(state, n = 40) {
  const seq = state.logs.slice(-n);
  return seq.map(l => (l.role === "user" ? "U: " : "I: ") + (l.text || "")).join(" / ").slice(0, 800);
}

export function topKeywords(state, n = 80) {
  const text = state.logs.slice(-n).map(l => l.text || "").join(" ");
  const freq = {};
  text.split(/\s+/).forEach(t => { if(!t) return; freq[t] = (freq[t] || 0) + 1; });
  return Object.entries(freq).sort((a,b)=>b[1]-a[1]).slice(0,5).map(([k])=>k);
}

// ---- 추가 유틸 (퀘스트/감정/아이템/성취) ----
export function updateEmotionTimeline(state, emotion, intensity) {
  const now = Date.now();
  const entry = { emotion, intensity, timestamp: now };
  state.emotions.timeline.push(entry);
  state.emotions.recent.push(entry);
  if (state.emotions.recent.length > 20) state.emotions.recent = state.emotions.recent.slice(-20);
  const counts = {};
  for (const e of state.emotions.recent) counts[e.emotion] = (counts[e.emotion]||0)+1;
  state.emotions.dominant = Object.entries(counts).sort((a,b)=>b[1]-a[1])[0]?.[0] || "neutral";
}

export function updateDailyStats(_state) { /* no-op placeholder for future expansion */ }

export function addAchievement(state, achievement) {
  if (state.achievements.find(a => a.id === achievement.id)) return false;
  state.achievements.push({ ...achievement, unlockedAt: Date.now() });
  return true;
}

export function addItem(state, item) {
  if (state.items.find(i => i.id === item.id)) return false;
  state.items.push({ ...item, obtainedAt: Date.now() });
  return true;
}

export function generateDailyQuest(state) {
  const candidates = [
    { id: "share_feeling", title: "오늘의 감정 한마디", description: "지금 기분을 한 단어로 말해줘요", reward: { xp: 2, item: { id: "감정의 꽃", name: "감정의 꽃" } } },
    { id: "gratitude", title: "감사의 3가지", description: "오늘 고마웠던 일 3가지를 적어봐요", reward: { xp: 3, item: { id: "감사의 별", name: "감사의 별" } } },
    { id: "goal_share", title: "이번 주 작은 목표", description: "이번 주 이루고 싶은 작은 목표를 말해줘요", reward: { xp: 4, item: { id: "목표의 깃발", name: "목표의 깃발" } } }
  ];
  const q = candidates[Math.floor(Math.random()*candidates.length)];
  state.current_quest = { ...q, completed: false, startedAt: Date.now() };
  state.flags.has_quest = true;
  return state.current_quest;
}

export function checkQuestCompletion(state, message) {
  const quest = state.current_quest;
  if (!quest || quest.completed) return false;
  let done = false;
  if (quest.id === "share_feeling") {
    const words = ["기쁘", "슬프", "화나", "무서", "편안", "우울", "설레", "행복"];
    done = words.some(w => message.includes(w));
  } else if (quest.id === "gratitude") {
    done = (message.match(/,|\n|\s+/g)?.length || 0) >= 2; // 대략 3개 항목
  } else if (quest.id === "goal_share") {
    const words = ["목표", "계획", "하고 싶", "도전", "이루"];
    done = words.some(w => message.includes(w));
  }
  if (done) {
    quest.completed = true;
    state.flags.quest_completed = true;
    state.xp += quest.reward?.xp || 0;
    if (quest.reward?.item) addItem(state, quest.reward.item);
  }
  return done;
}
