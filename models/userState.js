export const defaultUserState = {
  profile: { 
    tone: "다정", 
    age: "", 
    mbti: "", 
    interests: [],
    personality: { openness: 0.5, conscientiousness: 0.5, extraversion: 0.5, agreeableness: 0.5, neuroticism: 0.5 }
  },
  flags: { 
    onboarded: false, 
    ended: false,
    has_quest: false,
    quest_completed: false
  },
  stage: "infant",
  stage_progress: {
    infant: { turns: 0, completed: false },
    toddler: { turns: 0, completed: false },
    child: { turns: 0, completed: false },
    teen: { turns: 0, completed: false },
    graduate: { turns: 0, completed: false }
  },
  xp: 0,
  level_turns: 0,
  grad_turns: 0,
  items: [],
  quests: [],
  current_quest: null,
  avatar: { 
    colors: ["#9ADBF7","#98F5E1","#E8D5FF"], 
    mood: "smile",
    expression: "😊",
    color_theme: "warm"
  },
  persona: { 
    kindness: 2, 
    empathy: 2, 
    curiosity: 2, 
    playfulness: 2, 
    calm: 2, 
    confidence: 2 
  },
  logs: [],
  scrapbook: [],
  emotions: {
    timeline: [],
    recent: [],
    dominant: "neutral"
  },
  memories: [],
  achievements: [],
  daily_stats: {
    messages_today: 0,
    emotions_today: [],
    last_active: null
  }
};

export const STAGE_INFO = {
  infant: {
    name: "아기",
    description: "천진난만한 아기 시절",
    emoji: "👶",
    turns_needed: 10,
    color: "#FFB6C1",
    characteristics: ["감탄사 사용", "짧은 문장", "호기심 많음"]
  },
  toddler: {
    name: "유아", 
    description: "걸음마를 떼는 유아 시절",
    emoji: "🧒",
    turns_needed: 10,
    color: "#98FB98",
    characteristics: ["명료한 표현", "간단한 질문", "놀이 선호"]
  },
  child: {
    name: "어린이",
    description: "활발한 어린이 시절", 
    emoji: "👦",
    turns_needed: 10,
    color: "#87CEEB",
    characteristics: ["호기심 폭발", "공감 표현", "제안하기"]
  },
  teen: {
    name: "청소년",
    description: "자아를 찾아가는 청소년 시절",
    emoji: "🧑",
    turns_needed: 10, 
    color: "#DDA0DD",
    characteristics: ["솔직한 표현", "구체적 조언", "독립성 추구"]
  },
  graduate: {
    name: "졸업",
    description: "성숙한 나로 성장",
    emoji: "🎓",
    turns_needed: 10,
    color: "#F0E68C", 
    characteristics: ["성찰적 사고", "통찰력", "미래 제시"]
  }
};
