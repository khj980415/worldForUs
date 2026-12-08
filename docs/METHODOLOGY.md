# METHODOLOGY — 작업 방식

## 1. 원칙

[CLAUDE.md](../CLAUDE.md)의 절대 원칙 7개가 모든 작업에 우선한다. 요약하면:

```text
1. LLM은 상태를 소유하지 않는다      (Effect → validator → DB)
2. 엔진은 세계관을 모른다            (engine에 세계관 용어 금지)
3. 주사위·API 키는 서버에서만
4. 새 Effect = 계약서 수정 + ADR 먼저
5. 엔진은 테스트 먼저
6. 한 PR에 한 가지 일
7. 중요한 결정은 ADR로
```

## 2. 작업 사이클

```text
이슈 ─▶ 계획 ─▶ 브랜치 ─▶ 테스트 ─▶ 구현 ─▶ PR ─▶ CI ─▶ 미리보기 플레이 ─▶ 머지
```

| 단계 | 할 일 | 산출물 |
|---|---|---|
| 이슈 | 템플릿(feature / world-pack / bug)으로 작성. 완료 조건을 명확히 | GitHub 이슈 |
| 계획 | 관련 docs 읽기 → 바꿀 파일과 테스트 목록을 사용자에게 보여주고 확인받기 | 대화 속 계획 |
| 브랜치 | `feat/<짧은-설명>`, `fix/…`, `docs/…`, `world/<world-id>-…` | 브랜치 |
| 테스트 | 엔진은 실패하는 테스트를 먼저 커밋 | `*.test.ts` |
| 구현 | 테스트를 통과시키는 최소 구현 | 코드 |
| 검증 | `pnpm test`, `pnpm typecheck`, `pnpm validate:worlds`, `pnpm test:worlds` | 통과 로그 |
| 기록 | `docs/PROGRESS.md` 갱신, 필요하면 ADR | 문서 |
| PR | 템플릿 체크리스트 작성, 본문에 `Closes #번호` | PR |
| CI | `test.yml`, `validate-worlds.yml` 통과 | 초록불 |
| 미리보기 플레이 | 미리보기 배포에서 실제로 한 장면 이상 플레이 (M7 이후) | PR 코멘트 |
| 머지 | squash merge | main |

### 설계 결정이 필요할 때

- 문서에 답이 없거나 문서끼리 충돌하면 **멈추고 질문한다.** 마음대로 정하지 않는다.
- 결정이 나면 `docs/adr/NNNN-제목.md`로 남기고 관련 문서를 같은 PR에서 고친다.
- 아직 정하지 않은 것은 문서에 **미정**으로 표시하고 `PROGRESS.md` 메모에 추가한다.

## 3. 웹 Claude Code 사용 규칙

웹 Claude Code는 **세션마다 새 샌드박스**에서 시작하고 이전 세션을 기억하지 못한다.

| 규칙 | 이유 |
|---|---|
| 세션 시작 시 `docs/PROGRESS.md`부터 읽는다 | 유일한 장기 기억이다 |
| SessionStart 훅이 `pnpm install --frozen-lockfile`을 실행한다 | 매 세션 같은 의존성 |
| lockfile을 바꾸는 PR은 의존성 변경만 담는다 | 원칙 6 |
| 커밋하고 push하지 않은 작업은 세션이 끝나면 사라진다 | 작업 단위를 작게 유지 |
| PR 전에 `PROGRESS.md`를 갱신한다 | 다음 세션이 이어받을 수 있게 |
| 슬래시 커맨드로 정해진 절차를 따른다 | `/new-feature`, `/new-world`, `/balance-check` |
| PR 전에 `rules-reviewer` 에이전트로 점검한다 | 원칙 위반 조기 발견 |
| `.env`와 키는 절대 커밋하지 않는다 | `.gitignore`에 포함됨 |

### 세션 시작 체크리스트

```text
[ ] docs/PROGRESS.md 읽기
[ ] 작업할 이슈 읽기 (gh issue view N)
[ ] 관련 docs 읽기 (엔진이면 ENGINE_CONTRACT, 월드팩이면 WORLD_PACK_SPEC)
[ ] 계획을 사용자에게 보여주고 확인받기
```

## 4. 새 세계관 추가 절차

`/new-world <컨셉>` 커맨드가 아래 절차를 따른다.

```text
1. docs/WORLD_PACK_SPEC.md 와 worlds/_template/ 읽기
2. 사용자에게 질문: 장르, 톤, 사망 규칙, 핵심 긴장 요소(무엇이 플레이어를 압박하는가)
3. rules.yaml 초안 → 사용자 확인
4. worlds/<id>/ 로 _template 복사 후 나머지 파일 작성
5. Effect 어휘로 표현할 수 없는 규칙은 구현하지 말고 목록으로 보고
6. pnpm validate:worlds, pnpm test:worlds 통과
7. /balance-check <id> 로 수치 점검 (수정은 사용자 확인 후)
8. world/<id>-init 브랜치로 PR
```

### 체크 포인트

- 엔진 코드를 고쳐야만 표현할 수 있다면 그것은 월드팩 작업이 아니다. 별도 이슈로 분리하고 ADR을 쓴다.
- `hooks.ts`는 마지막 수단이다. 데이터로 표현할 수 있으면 데이터로 쓴다.
- 새 월드팩을 추가한 PR에서 기존 월드팩의 `validate:worlds`도 통과해야 한다.
