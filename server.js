import express from "express";
import cors from "cors";
import path from "path";
import { fileURLToPath } from "url";
import dotenv from "dotenv";
import chatRouter from "./routes/chat.js";

dotenv.config();
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(cors());
app.use(express.json({ limit: "2mb" }));

app.use(express.static(path.join(__dirname, "public")));
app.use("/chat", chatRouter);

// 헬스체크 엔드포인트
app.get("/health", (_, res) => {
  res.json({ 
    status: "ok", 
    timestamp: new Date().toISOString(),
    version: "1.0.1",
    service: "나의 i - 성장형 AI 동반자"
  });
});

// API 정보 엔드포인트
app.get("/api/info", (_, res) => {
  res.json({
    name: "나의 i",
    description: "성장형 AI 동반자 서비스",
    version: "1.0.1",
    features: [
      "성장형 AI 동반자",
      "감정 분석 및 아바타 변화", 
      "일일 미션 및 퀘스트 시스템",
      "단계별 성장 추적",
      "개인화된 엔딩 내러티브"
    ],
    endpoints: {
      onboarding: "POST /chat/onboard",
      chat: "GET /chat/stream-turn",
      quest: "POST /chat/daily-quest",
      report: "POST /chat/report",
      ending: "POST /chat/ending"
    }
  });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`✅ Server running on http://localhost:${PORT}`));
