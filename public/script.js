let userId = localStorage.getItem("myi_user") || "";
const $ = sel => document.querySelector(sel);
const chat = $("#chat");
const form = $("#form");
const input = $("#msg");
const stageEl = $("#stage");
const xpEl = $("#xp");
const xpbar = $("#xpbar");
const avatar = $("#avatar");
const itemsEl = $("#items");

const intro = $("#intro");
const onboardForm = $("#onboardForm");
const questBox = $("#questBox");
const reportBox = $("#reportBox");
const scrapBox = $("#scrapBox");

const btnQuest = $("#btnQuest");
const btnReport = $("#btnReport");
const btnScrap = $("#btnScrap");
const btnEnding = $("#btnEnding");

const quizModal = $("#quizModal");
const qText = $("#qText");
const qChoices = $("#qChoices");
const qClose = $("#qClose");

let latestQuest = null;
let latestQuiz = null;

function push(role, text){
  const div = document.createElement("div");
  div.className = "msg " + (role === "user" ? "user":"ai");
  div.textContent = text;
  chat.appendChild(div);
  chat.scrollTop = chat.scrollHeight;
}

function setAvatar(state){
  stageEl.textContent = state.stage;
  xpEl.textContent = state.xp;
  const turns = state.level_turns ?? (state.xp % 10);
  xpbar.style.width = (turns * 10) + "%";
  const mood = state.avatar?.mood || "smile";
  avatar.style.background = state.avatar?.colors?.[0] || "#e8f4ff";
  avatar.textContent =
    mood === "smile" ? "🙂" :
    mood === "curious" ? "🤔" :
    mood === "tired" ? "😪" : "😌";
}

function renderItems(list=[]) {
  itemsEl.innerHTML = "";
  list.forEach(it=>{
    const li = document.createElement("li");
    li.textContent = `${it.name || it.id}`;
    itemsEl.appendChild(li);
  });
}

async function call(path, body) {
  const r = await fetch(path, {
    method:"POST",
    headers:{ "Content-Type":"application/json" },
    body: JSON.stringify(body)
  });
  return r.json();
}

// 0) 온보딩 시작하기
onboardForm.addEventListener("submit", async (e)=>{
  e.preventDefault();
  const fd = new FormData(onboardForm);
  const payload = {
    message: (fd.get("free") || "").toString(),
    mode: "ONBOARD",
    onboard: {
      age: fd.get("age") || "",
      mbti: fd.get("mbti") || "",
      interests: fd.get("interests") || "",
      tone: fd.get("tone") || "다정"
    },
    userId
  };
  const data = await call("/chat", payload);
  if (!userId && data.userId) {
    userId = data.userId;
    localStorage.setItem("myi_user", userId);
  }
  push("ai", data.reply || "반가워!");
  setAvatar({
    stage: data.stage || "infant",
    xp: data.xp || 1,
    avatar: data.avatar || { colors:["#e8f4ff"], mood:"smile" },
    level_turns: data.level_turns ?? 1
  });
  intro.classList.add("hidden");
});

// 1) 일반 대화
form.addEventListener("submit", async (e)=>{
  e.preventDefault();
  const text = input.value.trim();
  if (!text) return;
  push("user", text);
  input.value = "";

  const data = await call("/chat", { userId, message: text });
  if (!userId && data.userId) {
    userId = data.userId;
    localStorage.setItem("myi_user", userId);
  }
  push("ai", data.reply || "(응답 없음)");
  setAvatar({
    stage: data.stage || "infant",
    xp: data.xp || 0,
    avatar: data.avatar || { colors:["#e8f4ff"], mood:"smile" },
    level_turns: data.level_turns ?? ((data.xp||0)%10)
  });
});

// 2) 퀘스트 받기
btnQuest.addEventListener("click", async ()=>{
  if (!userId) return alert("먼저 시작하기를 눌러주세요.");
  const { quest } = await call("/chat/quest", { userId });
  latestQuest = quest;
  questBox.classList.remove("hidden");
  questBox.innerHTML = `
    <b>오늘의 미션</b><br/>
    <div>${quest.title}</div>
    <div>${quest.instruction}</div>
    <small>${quest.why}</small><br/>
    <button id="btnComplete">완료(+${quest.reward?.xp_bonus||1}XP)</button>
  `;
  $("#btnComplete").onclick = async ()=>{
    const data = await call("/chat/quest/complete", { userId, reward: quest.reward });
    setAvatar({ stage: data.stage, xp: data.xp, avatar: { colors:["#e8f4ff"], mood:"smile" }, level_turns: data.level_turns });
    renderItems(data.items);
    push("ai", `미션 완료! ${quest.reward?.item?.name || "아이템"}을(를) 얻었어.`);
  };
});

// 3) 레벨업 퀴즈(모달)
async function openQuiz() {
  const { quiz } = await call("/chat/levelup-quiz", { userId });
  latestQuiz = quiz;
  qText.textContent = quiz.question;
  qChoices.innerHTML = "";
  (quiz.choices||[]).forEach(ch=>{
    const b = document.createElement("button");
    b.textContent = `${ch.id}. ${ch.text}`;
    b.style.marginRight = "6px";
    b.onclick = async ()=>{
      const ans = await call("/chat/levelup-quiz/answer", { userId, quiz, choiceId: ch.id });
      push("ai", ans.correct ? `정답! +${quiz.xp_bonus}XP` : `오답! ${ans.explain}`);
      setAvatar({ stage: ans.stage, xp: ans.xp, avatar: { colors:["#e8f4ff"], mood:"smile" }, level_turns: ans.level_turns });
      quizModal.classList.add("hidden");
    };
    qChoices.appendChild(b);
  });
  quizModal.classList.remove("hidden");
}
qClose.addEventListener("click", ()=> quizModal.classList.add("hidden"));

// 4) 리포트
btnReport.addEventListener("click", async ()=>{
  if (!userId) return alert("먼저 시작하기를 눌러주세요.");
  const { report } = await call("/chat/report", { userId });
  reportBox.classList.remove("hidden");
  reportBox.innerHTML = `
    <b>요약</b><div>${report.summary}</div>
    <b>감정 분포</b><div>😀 ${(report.emotions.joy*100).toFixed(0)}% · 😢 ${(report.emotions.sad*100).toFixed(0)}% · 😠 ${(report.emotions.anger*100).toFixed(0)}% · 😨 ${(report.emotions.fear*100).toFixed(0)}% · 😐 ${(report.emotions.neutral*100).toFixed(0)}%</div>
    <b>대표 문장</b><div>“${report.highlight_quote}”</div>
    <b>언어 습관</b><div>말버릇: ${(report.language_habits.catchphrases||[]).join(", ") || "-"} / 평균문장길이: ${report.language_habits.avg_sent_len} / 어휘다양도: ${report.language_habits.lexical_diversity}</div>
    <b>조언</b><div>${report.advice}</div>
    <button id="btnQuiz">퀴즈 풀기</button>
  `;
  $("#btnQuiz").onclick = openQuiz;
});

// 5) 추억첩
btnScrap.addEventListener("click", async ()=>{
  if (!userId) return alert("먼저 시작하기를 눌러주세요.");
  const { entries, all } = await call("/chat/scrapbook", { userId });
  scrapBox.classList.remove("hidden");
  scrapBox.innerHTML = `<b>이번 추가</b>` + entries.map(e=>`
    <div>📌 [${e.date}] U:“${e.user_excerpt}” / A:“${e.ai_excerpt}” <em>(${e.caption})</em></div>
  `).join("") + `<hr/><b>전체</b>` + (all||[]).map(e=>`<div>• ${e.date} - ${e.caption}</div>`).join("");
});

// 6) 엔딩
btnEnding.addEventListener("click", async ()=>{
  if (!userId) return alert("먼저 시작하기를 눌러주세요.");
  const { canGraduate, ending } = await call("/chat/ending", { userId });
  const title = ending?.share_card?.title || "나의 i - 엔딩";
  push("ai", `[엔딩 미리보기] ${ending.narrative} / ${ending.closing} / 다음걸음: ${ending.next_step}`);
  if (!canGraduate) push("ai", "아직 졸업 단계가 아니야. 조금만 더 함께하자!");
});

// 첫 안내 문구
push("ai", "안녕! 나는 네가 키워줄 작은 i야. 시작하기에서 나를 소개해 줄래?");
