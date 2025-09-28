import express from "express";
import { v4 as uuidv4 } from "uuid";
import { callMode } from "../services/agent.js";
import { runGeminiStream } from "../config/gemini.js";
import { 
  getUserState, 
  setUserState, 
  addXPandMaybeLevelUp, 
  maybeEnd, 
  summarize, 
  topKeywords,
  updateEmotionTimeline,
  updateDailyStats,
  addAchievement,
  addItem,
  generateDailyQuest,
  checkQuestCompletion
} from "../services/stateManager.js";
import { PROMPTS, render, SYSTEM_HEADER } from "../services/prompts.js";

const router = express.Router();

// 온보딩
router.post("/onboard", async (req, res) => {
  try {
    const { userId: rawId, free, profile } = req.body || {};
    const userId = rawId || uuidv4();
    const state = await getUserState(userId);

    state.profile = {
      tone: profile?.tone || state.profile.tone,
      age: profile?.age || "",
      mbti: profile?.mbti || "",
      interests: profile?.interests || []
    };

    const llm = await callMode("ONBOARD", {
      free_intro: free || "",
      answers_json: state.profile
    }, "gemini-2.0-flash");

    state.flags.onboarded = true;
    state.flags.ended = false;
    state.persona = llm.persona || state.persona;
    state.profile.tone = llm.tone || state.profile.tone;
    state.palette = llm.palette?.length ? llm.palette : state.palette;
    if (llm.avatar?.mood) state.avatar.mood = llm.avatar.mood;
    state.stage = "infant";
    state.xp = 0;
    state.level_turns = 0;
    state.grad_turns = 0;
    state.logs.push({ role: "ai", text: llm.first_greeting || "반가워! 오늘 하루 어땠어?", ts: Date.now() });

    // 첫 성취 추가
    addAchievement(state, {
      id: "first_meeting",
      title: "첫 만남",
      description: "나의 i와 첫 만남을 가졌습니다",
      icon: "👋"
    });

    // 첫 퀘스트 생성
    if (!state.current_quest) {
      generateDailyQuest(state);
    }

    await setUserState(userId, state);
    res.json({ 
      userId, 
      greeting: llm.first_greeting, 
      palette: state.palette, 
      stage: state.stage,
      current_quest: state.current_quest,
      achievements: state.achievements
    });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: e.message });
  }
});

// SSE 스트리밍: GET /chat/stream-turn?uid=...&q=...
router.get("/stream-turn", async (req, res) => {
  try {
    const userId = req.query.uid;
    const message = String(req.query.q || "");
    if (!userId) return res.status(400).end();

    const state = await getUserState(userId);
    if (state.flags.ended) {
      res.writeHead(200, { "Content-Type": "text/event-stream", "Cache-Control": "no-store", Connection: "keep-alive" });
      res.write(`data: ${JSON.stringify({ type:"final", payload:{ redirect:`/ending.html?uid=${userId}`, reply:"우리 졸업식을 마쳤어. 엔딩 카드에서 다시 만날래?" } })}\n\n`);
      return res.end();
    }

    res.writeHead(200, { "Content-Type": "text/event-stream", "Cache-Control": "no-store", Connection: "keep-alive" });

    const prompt = `${SYSTEM_HEADER}\n${render(PROMPTS.STREAM_REPLY, {
      message,
      tone: state.profile.tone,
      state_json: { stage: state.stage, level_turns: state.level_turns }
    })}`;

    let replyText = "";
    await runGeminiStream(prompt, (delta) => {
      replyText += delta;
      res.write(`data: ${JSON.stringify({ type:"delta", text: delta })}\n\n`);
    });

    // 기본 메타(스트리밍 성공 시에는 추가 호출을 줄여 쿼터 소모를 방지)
    let meta = { 
      reply: "", 
      analysis: { sentiment: "neutral", intensity: 0, aggressiveness: 0, keywords: [] },
      xp_delta: 1,
      avatar_delta: {},
      tone_after: state.profile.tone,
      persona_delta: {},
      severity: "none"
    };

    // 스트리밍이 실패하여 reply가 비었을 때만 분석용 한 번 호출
    if (!replyText.trim()) {
      meta = await callMode("CHAT_TURN", {
        message,
        tone: state.profile.tone,
        last_k_messages_json: state.logs.slice(-8),
        state_json: { stage: state.stage, persona: state.persona, items: state.items, level_turns: state.level_turns }
      }, "gemini-2.0-flash");
    }

    const reply = replyText.trim() || meta.reply || "고마워. 방금 생각을 정리했어.";

    // 감정 분석 및 업데이트
    if (meta.analysis) {
      updateEmotionTimeline(state, meta.analysis.sentiment, meta.analysis.intensity);
      updateDailyStats(state);
    }

    // 퀘스트 완료 확인
    const questCompleted = checkQuestCompletion(state, message);

    state.logs.push({ role:"user", text: message, ts: Date.now() });
    state.logs.push({ role:"ai", text: reply, ts: Date.now(), analysis: meta.analysis });

    if (meta.tone_after) state.profile.tone = meta.tone_after;
    if (meta.persona_delta) {
      for (const k of Object.keys(meta.persona_delta)) {
        state.persona[k] = Math.max(0, Math.min(5, (state.persona[k] || 0) + Number(meta.persona_delta[k] || 0)));
      }
    }
    if (meta.avatar_delta?.mood) {
      state.avatar.mood = meta.avatar_delta.mood;
      // 이모지 업데이트
      const moodEmojis = {
        smile: "😊", calm: "😌", curious: "🤔", tired: "😴", 
        excited: "🤩", worried: "😟", happy: "😄", sad: "😢"
      };
      state.avatar.expression = moodEmojis[meta.avatar_delta.mood] || "😊";
    }

    const beforeStage = state.stage;
    const stageChanged = addXPandMaybeLevelUp(state, 1);
    const ended = maybeEnd(state);
    await setUserState(userId, state);

    const payload = {
      reply,
      stage: state.stage,
      xp: state.xp,
      level_turns: state.level_turns,
      grad_turns: state.grad_turns,
      avatar: state.avatar,
      palette: state.palette,
      emotions: state.emotions,
      current_quest: state.current_quest,
      quest_completed: questCompleted,
      achievements: state.achievements,
      items: state.items
    };
    
    if (ended) payload.redirect = `/ending.html?uid=${userId}`;
    else if (stageChanged) {
      payload.redirect = `/stage-quiz.html?uid=${userId}&from=${beforeStage}&to=${state.stage}`;
      // 레벨업 성취 추가
      addAchievement(state, {
        id: `levelup_${state.stage}`,
        title: `${state.stage} 단계 달성`,
        description: `${beforeStage}에서 ${state.stage}로 성장했습니다!`,
        icon: "🌟"
      });
    }

    res.write(`data: ${JSON.stringify({ type:"final", payload })}\n\n`);
    res.write("data: [DONE]\n\n");
    res.end();
  } catch (e) {
    try {
      res.write(`data: ${JSON.stringify({ type:"error", message: e?.message || "internal_error" })}\n\n`);
      res.end();
    } catch {}
  }
});

// 레벨업 퀴즈
router.post("/levelup-quiz", async (req, res) => {
  try {
    const { userId } = req.body || {};
    const state = await getUserState(userId);
    const quiz = await callMode("LEVEL_UP_QUIZ", {
      stage: state.stage,
      summary: summarize(state, 60),
      top_keywords_json: topKeywords(state, 80)
    }, "gemini-2.0-flash");
    res.json({ quiz });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: e.message || "internal_error" });
  }
});

router.post("/levelup-quiz/answer", async (req, res) => {
  try {
    const { userId, quiz, choiceId } = req.body || {};
    const state = await getUserState(userId);
    const correct = quiz?.answer_id === choiceId;
    if (correct) addXPandMaybeLevelUp(state, quiz?.xp_bonus || 2);
    await setUserState(userId, state);
    res.json({ correct, explain: quiz?.explain || "", xp: state.xp, stage: state.stage, level_turns: state.level_turns });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: e.message || "internal_error" });
  }
});

// 리포트
router.post("/report", async (req, res) => {
  try {
    const { userId } = req.body || {};
    const state = await getUserState(userId);
    const report = await callMode("STAGE_REPORT", {
      stage: state.stage,
      turns: 10,
      turn_logs_json: state.logs.slice(-20)
    }, "gemini-2.0-flash");
    res.json({ report });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: e.message || "internal_error" });
  }
});

// 엔딩 내러티브
router.post("/ending", async (req, res) => {
  try {
    const { userId } = req.body || {};
    const state = await getUserState(userId);
    const payload = await callMode("ENDING", {
      logs_json: state.logs.slice(-120),
      persona_json: state.persona,
      items_json: state.items,
      palette_json: state.palette
    }, "gemini-2.0-flash");
    res.json({ narrative: payload.narrative, card: payload.card, palette: state.palette });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: e.message || "internal_error" });
  }
});

// 일일 퀘스트 생성
router.post("/daily-quest", async (req, res) => {
  try {
    const { userId } = req.body || {};
    const state = await getUserState(userId);
    
    if (!state.current_quest || state.current_quest.completed) {
      const quest = generateDailyQuest(state);
      await setUserState(userId, state);
      res.json({ quest });
    } else {
      res.json({ quest: state.current_quest });
    }
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: e.message || "internal_error" });
  }
});

// 감정 분석
router.post("/emotion-analysis", async (req, res) => {
  try {
    const { userId, message } = req.body || {};
    const state = await getUserState(userId);
    
    const analysis = await callMode("EMOTION_ANALYSIS", {
      message,
      current_mood: state.avatar.mood,
      recent_emotions_json: state.emotions.recent.slice(-10)
    }, "gemini-2.0-flash");
    
    // 감정 타임라인 업데이트
    if (analysis.emotion) {
      updateEmotionTimeline(state, analysis.emotion.primary, analysis.emotion.intensity);
    }
    
    await setUserState(userId, state);
    res.json({ analysis });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: e.message || "internal_error" });
  }
});

// 추억첩 기록
router.post("/memory-album", async (req, res) => {
  try {
    const { userId } = req.body || {};
    const state = await getUserState(userId);
    
    const memories = await callMode("MEMORY_ALBUM", {
      stage: state.stage,
      significant_dialogues_json: state.logs.slice(-20),
      user_growth_points_json: state.achievements
    }, "gemini-2.0-flash");
    
    if (memories.memories) {
      state.memories.push(...memories.memories);
    }
    
    await setUserState(userId, state);
    res.json({ memories: state.memories });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: e.message || "internal_error" });
  }
});

// 성격 분석
router.post("/personality-analysis", async (req, res) => {
  try {
    const { userId } = req.body || {};
    const state = await getUserState(userId);
    
    const analysis = await callMode("PERSONALITY_ANALYSIS", {
      dialogue_history_json: state.logs.slice(-50),
      current_persona_json: state.persona
    }, "gemini-2.0-flash");
    
    if (analysis.big5) {
      state.profile.personality = analysis.big5;
    }
    
    await setUserState(userId, state);
    res.json({ personality: analysis.big5, insights: analysis.insights });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: e.message || "internal_error" });
  }
});

// 사용자 상태 조회
router.get("/state/:userId", async (req, res) => {
  try {
    const { userId } = req.params;
    const state = await getUserState(userId);
    res.json(state);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: e.message || "internal_error" });
  }
});

export default router;
