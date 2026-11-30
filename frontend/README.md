# 공사다잡 프론트 연동

프론트 → Next.js `/api/v1` 프록시 → FastAPI → 공통 DB 구조입니다. 브라우저는 DB에 직접 접근하지 않습니다.

## 실행

1. 서버 의존성을 설치하고 `server`에서 `uvicorn app.main:app --reload`를 실행합니다.
2. `frontend/.env.example`을 `.env.local`로 복사합니다.
3. `API_BASE_URL`에 서버 주소를 설정합니다. 기본값은 `http://127.0.0.1:8000`입니다.
4. 로그인에는 `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`가 필요합니다. 공개 publishable/anon 키만 사용합니다. 서버의 SUPABASE_URL도 같은 프로젝트로 설정하고 JWT 설정은 server/README.md를 따릅니다.
5. Supabase Auth의 허용 리다이렉트 URL에 프론트의 `/login` 주소를 등록합니다.
6. `npm install`, `npm run dev`를 실행합니다. 환경변수를 바꾸면 재시작하고 배포 시 다시 빌드합니다.

인증 미설정 상태에서도 공개 공지 API를 조회할 수 있습니다. 실제 계정 인증 및 AI 호출은 각 서비스의 설정이 필요합니다.

## 실행 명령어 (Windows PowerShell)

Node.js와 npm, Python 3.12 이상이 설치된 환경을 기준으로 합니다. 아래 두 터미널은 각각 저장소 최상위 폴더에서 시작합니다. 이미 있는 환경 파일은 덮어쓰지 않습니다.

### 1. 터미널 A — 백엔드 준비 및 실행

```powershell
cd server

# 최초 설치 시 실행
if (!(Test-Path .venv)) { python -m venv .venv }
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
if (!(Test-Path .env)) { Copy-Item .env.example .env }

# DB 및 인증 설정 확인·수정
notepad .env

# 서버 실행 (이 터미널을 켜 둡니다)
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload
```

서버 상태: [http://127.0.0.1:8000/health](http://127.0.0.1:8000/health) · API 문서: [http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs)

### 2. 터미널 B — 프론트엔드 준비 및 실행

```powershell
cd frontend

# 최초 설치 또는 의존성 변경 시 실행
npm ci
if (!(Test-Path .env.local)) { Copy-Item .env.example .env.local }

# API_BASE_URL 및 Supabase 공개 연결 정보 입력 후 저장
notepad .env.local

# 개발 서버 실행 (이 터미널을 켜 둡니다)
npm run dev
```

브라우저에서 [http://localhost:3000](http://localhost:3000)에 접속합니다. Supabase의 허용 리다이렉트 URL에는 로컬 개발 기준 `http://localhost:3000/login`을 등록합니다. PowerShell에서 `npm.ps1` 실행이 제한되면 위 명령의 `npm`을 `npm.cmd`로 바꿉니다.

### 3. 이후 다시 실행할 때

설치와 환경 설정을 완료했다면 각 터미널에서 아래 명령만 실행합니다.

```powershell
# 터미널 A: 저장소 최상위 폴더에서
cd server
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload
```

```powershell
# 터미널 B: 저장소 최상위 폴더에서
cd frontend
npm run dev
```

각 서버는 해당 터미널에서 `Ctrl+C`로 종료합니다.

### 4. 프로덕션 빌드로 실행할 때

개발 서버를 종료한 뒤 `frontend` 폴더에서 실행합니다. 백엔드는 별도로 실행 중이어야 합니다.

```powershell
npm run build
npm run start
```

## 데이터 계약

- 분류: 학사, 장학, 취업, 비교과, 행사, 일반
- 프로필: campus, department, year(1~6 정수), residence(DORM/OFF_CAMPUS/HOME), interests, onboarding_completed
- 복수전공은 MVP에서 제외합니다. 기존 브라우저 예시 데이터는 자동 이관하지 않습니다.
- 공지 UUID, summary_lines, source, requirements, events, attachments를 API 응답 그대로 사용합니다.
- 전체 공지는 검색·분류·페이지 이동을 지원합니다. 맞춤 추천과 자격 판정은 서버에서 수행합니다.
- 프로필, 북마크, To-do는 로그인 계정의 DB에 저장합니다. Supabase 세션은 SDK가 관리하고 서버가 Bearer JWT를 검증합니다.
- 미분석 공지는 전체 목록에서 표시하고 추천에는 포함하지 않습니다. 첨부 미분석·검토 필요 경고를 표시합니다.
- 학점·어학 등 자격 입력 화면은 현재 범위에 없으며, 누락 자격은 서버 판정에 따라 추가 확인으로 표시됩니다.
- 날짜는 한국 시간으로 표시합니다.

## 검증

`frontend` 폴더에서 실행합니다.

```powershell
npm run lint       # 코드 규칙 검사
npm test           # 분류·프로필 등 데이터 계약 검사
npm run build      # 프로덕션 빌드 검사
npm run test:e2e   # 브라우저 → API → 메모리 DB 통합 검사
```

통합 검사는 테스트 서버를 자동 실행하므로 3101·8101 포트가 비어 있어야 합니다.

`npm run test:e2e`는 실제 FastAPI와 별도 메모리 DB, Next 프록시를 사용합니다. 외부 Supabase 인증만 모의 응답입니다. 운영 DB와 외부 AI를 호출하지 않습니다. 서버 .venv 의존성이 필요하며 Windows에서는 Edge를 사용합니다. 다른 환경은 Playwright Chromium을 설치합니다. TEST_PYTHON, TEST_BROWSER_CHANNEL로 실행 환경을 지정할 수 있습니다.

실제 Supabase 로그인과 OpenAI 분석 품질은 별도 실서비스 검증이 필요합니다.
