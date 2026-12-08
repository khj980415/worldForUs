# worldForUs

LLM이 운영자(GM)를 맡는 **2인용 역극 웹 플랫폼**.

트위터 자캐커뮤처럼 타임라인에 공지·역극·조사·전투·아이템·생존 수치가 흐르고,
LLM이 진행과 서술을 맡는다. 모든 상태는 DB에 저장되고, LLM은 상태를 소유하지 않는다.

## 핵심 구조

```text
packages/engine     세계관을 모르는 순수 TS 룰 엔진 (Effect 검증·적용)
packages/functions  Supabase Edge Functions (LLM 호출, 주사위, 룰 처리)
packages/web        Vue 3 + Vite + Pinia 타임라인 UI
worlds/<world-id>   월드팩 = 세계관 데이터 (YAML + 프롬프트 + 선택적 훅)
```

새 세계관은 `worlds/`에 데이터만 추가하면 플레이할 수 있게 하는 것이 목표다.

## 시작하기

```bash
corepack enable
pnpm install
pnpm test
```

## 문서

| 문서 | 내용 |
|---|---|
| [CLAUDE.md](CLAUDE.md) | 절대 원칙과 작업 규칙 (사람도 먼저 읽을 것) |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | 전체 구조와 LLM 흐름 |
| [docs/ENGINE_CONTRACT.md](docs/ENGINE_CONTRACT.md) | 범용 개념, Effect 어휘, validator 규칙 |
| [docs/WORLD_PACK_SPEC.md](docs/WORLD_PACK_SPEC.md) | 월드팩 작성법 |
| [docs/DATA_MODEL.md](docs/DATA_MODEL.md) | Supabase 테이블 |
| [docs/ROADMAP.md](docs/ROADMAP.md) | 마일스톤 |
| [docs/PROGRESS.md](docs/PROGRESS.md) | 현재 진행 상황 |
| [docs/METHODOLOGY.md](docs/METHODOLOGY.md) | 작업 방식 |
| [docs/adr/](docs/adr/) | 설계 결정 기록 |
