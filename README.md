# 나의 i - 성장형 AI 동반자

"나의 i"는 사용자가 키우고 돌보는 AI 아이를 통해 자기 성찰과 성장을 경험하는 디지털 돌봄 서비스입니다.

## 🌟 주요 기능

### 1. 성장형 AI 동반자
- **5단계 성장**: 아기 → 유아 → 어린이 → 청소년 → 졸업
- **개인화된 대화**: 사용자 성격과 감정에 맞춤화된 AI 응답
- **감정 분석**: 실시간 감정 분석 및 아바타 변화

### 2. 게임화 요소
- **일일 미션**: 매일 새로운 도전 과제 제공
- **퀘스트 시스템**: 성장 단계별 맞춤형 미션
- **성취 시스템**: 달성도 기반 성취 배지
- **아이템 수집**: 미션 완료 시 특별 아이템 획득

### 3. 성장 추적
- **단계별 리포트**: 성장 과정 분석 및 피드백
- **감정 타임라인**: 감정 변화 시각화
- **추억첩**: 의미있는 대화 기록 보관
- **성격 분석**: Big5 성격 특성 추적

### 4. 개인화된 엔딩
- **성숙한 나**: AI 아이가 사용자의 성숙한 모습으로 변화
- **개인화 내러티브**: 전체 여정을 담은 맞춤형 스토리
- **엔딩 카드**: SNS 공유 가능한 결과 카드

## 🚀 시작하기

### 1. 환경 설정
```bash
# 저장소 클론
git clone [repository-url]
cd my_ai

# 의존성 설치
npm install

# 환경 변수 설정
cp env.example .env
# .env 파일에서 GEMINI_API_KEY 설정
```

### 2. Gemini API 키 발급
1. [Google AI Studio](https://makersuite.google.com/app/apikey)에서 API 키 발급
2. `.env` 파일에 `GEMINI_API_KEY=your_api_key` 추가

### 3. 서버 실행
```bash
npm run dev
# 또는
npm start
```

### 4. 접속
브라우저에서 `http://localhost:3000` 접속

## 🏗️ 기술 스택

- **Backend**: Node.js, Express.js
- **AI**: Google Gemini 2.0 Flash API
- **Frontend**: Vanilla JavaScript, CSS3
- **Storage**: JSON 파일 기반 로컬 저장소

## 📁 프로젝트 구조

```
my_ai/
├── config/          # Gemini API 설정
├── db/             # 데이터 저장소
├── models/         # 데이터 모델
├── public/         # 정적 파일 (HTML, CSS, JS)
├── routes/         # API 라우트
├── services/       # 비즈니스 로직
├── utils/          # 유틸리티 함수
└── server.js       # 메인 서버 파일
```

## 🎮 사용법

### 1. 온보딩
- 서비스 소개 및 사용자 정보 입력
- AI 아이의 초기 성격 설정

### 2. 일상 대화
- 매일 AI 아이와 대화하며 성장
- 감정 공유 및 일일 미션 수행

### 3. 성장 단계
- 10턴마다 새로운 성장 단계로 진급
- 레벨업 퀴즈로 추가 경험치 획득

### 4. 리포트 & 추억
- 단계별 성장 리포트 확인
- 추억첩에서 의미있는 순간들 되돌아보기

### 5. 졸업
- 모든 단계 완료 후 개인화된 엔딩 경험
- 성숙한 나와의 마지막 대화

## 🔧 API 엔드포인트

### 인증
- `POST /chat/onboard` - 사용자 온보딩

### 대화
- `GET /chat/stream-turn` - 실시간 대화 (SSE)
- `POST /chat/emotion-analysis` - 감정 분석

### 게임화
- `POST /chat/daily-quest` - 일일 미션 생성
- `POST /chat/levelup-quiz` - 레벨업 퀴즈
- `POST /chat/levelup-quiz/answer` - 퀴즈 답변

### 분석 & 리포트
- `POST /chat/report` - 성장 리포트
- `POST /chat/memory-album` - 추억첩
- `POST /chat/personality-analysis` - 성격 분석

### 엔딩
- `POST /chat/ending` - 엔딩 내러티브 생성

## 🎨 커스터마이징

### 색상 테마
- CSS 변수를 통해 색상 테마 변경 가능
- 사용자별 개인화된 파스텔 팔레트

### AI 성격
- 프롬프트 시스템을 통한 AI 성격 조정
- 단계별 말투 및 응답 패턴 설정

### 미션 시스템
- `services/stateManager.js`에서 퀘스트 로직 수정
- 새로운 미션 타입 추가 가능

## 📊 데이터 구조

### 사용자 상태
```javascript
{
  profile: { tone, age, mbti, interests, personality },
  stage: "infant|toddler|child|teen|graduate",
  xp: number,
  level_turns: number,
  persona: { kindness, empathy, curiosity, playfulness, calm, confidence },
  emotions: { timeline, recent, dominant },
  achievements: [{ id, title, description, icon }],
  items: [{ id, name, obtainedAt }],
  memories: [{ title, content, date, significance }]
}
```

## 🤝 기여하기

1. Fork the Project
2. Create your Feature Branch (`git checkout -b feature/AmazingFeature`)
3. Commit your Changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the Branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 📄 라이선스

이 프로젝트는 MIT 라이선스 하에 배포됩니다. 자세한 내용은 `LICENSE` 파일을 참조하세요.

## 🙏 감사의 말

- Google Gemini API 팀
- 모든 테스터 및 피드백 제공자
- 오픈소스 커뮤니티

## 📞 문의

프로젝트에 대한 질문이나 제안사항이 있으시면 이슈를 생성해 주세요.

---

**나의 i**와 함께하는 성장의 여정을 시작해보세요! 🌱✨

