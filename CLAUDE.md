# CLAUDE.md

LLM이 GM을 맡는 2인용 역극 웹 플랫폼. **범용 엔진 + 세계관 월드팩** 구조.

## 세션 규칙

1. 세션을 시작하면 **`docs/PROGRESS.md`를 가장 먼저 읽는다.** 이전 세션의 기억은 없다.
2. PR을 올리기 전에 **`docs/PROGRESS.md`를 갱신한다.**
3. 작업 전에 관련 docs를 읽고, 계획을 사용자에게 보여주고 확인받는다.
4. 애매한 설계 결정은 마음대로 정하지 않는다. 질문한다.

## 절대 원칙

1. **LLM은 상태를 소유하지 않는다.**
   상태 변경은 `Effect[]` → validator 검증 → DB 저장 순서로만 일어난다.
   LLM 응답의 서술 텍스트에서 상태를 파싱하지 않는다.
2. **엔진은 세계관을 모른다.**
   `packages/engine`에 "좀비", "HP", "허기", "마나" 같은 세계관 고유 용어를 하드코딩하지 않는다.
   stat/meter/item/location 이름은 전부 월드팩에서 온다.
3. **주사위 굴림과 API 키는 서버(`packages/functions`)에서만 다룬다.**
   `packages/web`에서 난수로 판정하거나 키를 읽지 않는다.
4. **새 Effect 타입 추가는 `docs/ENGINE_CONTRACT.md` 수정과 ADR 작성이 먼저다.**
5. **엔진 로직은 테스트를 먼저 쓴다.** (Vitest)
6. **한 PR에는 한 가지 일만 담는다.**
7. **중요한 설계 결정은 `docs/adr/`에 기록한다.**

## 폴더 구조

```text
packages/engine/     순수 TS 룰 엔진. UI·DB·네트워크 의존 금지
packages/functions/  Supabase Edge Functions. LLM·주사위·DB 쓰기
packages/web/        Vue 3 (Options API) + Vite + Pinia + SCSS
worlds/<world-id>/   월드팩. worlds/_template/ 이 뼈대
schemas/             월드팩 JSON Schema
docs/                설계 문서, adr/
.claude/             훅, 슬래시 커맨드, 리뷰 에이전트
```

## 명령어

```bash
pnpm install            # 의존성 설치 (SessionStart 훅이 자동 실행)
pnpm test               # 전체 테스트
pnpm typecheck          # 타입 검사
pnpm validate:worlds    # 모든 월드팩 스키마 검증 (M2부터)
pnpm test:worlds        # 월드팩 시나리오 테스트 (M2부터)
pnpm dev                # 웹 개발 서버 (M7부터)
```

## 작업 방식

- 이슈 → 계획 확인 → 브랜치 → 테스트 → 구현 → `pnpm test` / `pnpm validate:worlds` → PROGRESS.md → PR
- 브랜치: `feat/…`, `fix/…`, `docs/…`, `world/<world-id>-…`
- 커맨드: `/new-feature <이슈번호>`, `/new-world <컨셉>`, `/balance-check <world-id>`
- 리뷰: PR 전에 `rules-reviewer` 에이전트로 원칙 위반을 점검한다.
- 문서는 한국어. 코드·필드명·파일명은 영어.

## 참고 문서

- [docs/PROGRESS.md](docs/PROGRESS.md) — 지금 어디까지 왔나
- [docs/ENGINE_CONTRACT.md](docs/ENGINE_CONTRACT.md) — Effect 어휘와 validator 규칙 (엔진 작업 전 필독)
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) — 데이터 흐름, 2단계 LLM 호출
- [docs/WORLD_PACK_SPEC.md](docs/WORLD_PACK_SPEC.md) — 월드팩 필드 정의
- [docs/DATA_MODEL.md](docs/DATA_MODEL.md) — 테이블 설계
- [docs/METHODOLOGY.md](docs/METHODOLOGY.md) — 작업 사이클
- [docs/ROADMAP.md](docs/ROADMAP.md) — 마일스톤
