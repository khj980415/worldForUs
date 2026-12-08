# ARCHITECTURE — 전체 구조

## 1. 구성도

```mermaid
flowchart LR
  subgraph Browser["packages/web (Vue 3)"]
    UI[타임라인 / 시트 / 지도]
  end
  subgraph Supabase
    DB[(Postgres)]
    RT[Realtime]
    AUTH[Auth]
    subgraph EF["packages/functions (Edge Functions)"]
      SA[submit-action]
      RS[resolve-scene]
      AD[advance-day]
      ENG["@worldforus/engine<br/>(순수 함수)"]
    end
  end
  WP[["worlds/&lt;id&gt;<br/>(빌드 시 번들)"]]
  LLM[(LLM API)]

  UI -- 포스트 작성 / 행동 제출 --> SA
  UI -- select (RLS) --> DB
  RT -- 변경 구독 --> UI
  SA --> DB
  SA -- 2인 제출 완료 or 타임아웃 --> RS
  RS -- 1차/2차 호출 --> LLM
  RS --> ENG
  AD --> ENG
  ENG -. 정의 읽기 .-> WP
  RS -- 트랜잭션 쓰기 --> DB
  AD --> DB
  DB --> RT
```

| 계층 | 책임 | 하지 않는 것 |
|---|---|---|
| `web` | 표시, 입력, Realtime 구독 | 판정, 난수, 상태 계산, LLM 키 |
| `functions` | 인증 확인, 프롬프트 조립, LLM 호출, 주사위, 트랜잭션 | 규칙 판단 로직 자체 (엔진에 위임) |
| `engine` | Effect 검증·적용, 판정 계산, 시간 진행 계산 | I/O, 난수 생성, 세계관 지식 |
| `worlds` | 세계관 데이터, 프롬프트, 특수 규칙 훅 | 상태 저장 |
| Supabase | 저장, 인증, RLS, Realtime | — |

---

## 2. 데이터 흐름 원칙

```text
           제안                 검증                   저장
LLM / 훅 ────────▶ Effect[] ────────▶ validator ────────▶ DB + state_logs
                                     │
                                     └─ 거부 → 1회 재요청 → 그래도 실패하면 버림
```

- 상태의 원본은 **DB 하나**다. LLM의 컨텍스트, 클라이언트 store, 프롬프트 속 요약은 전부 사본이다.
- 매 LLM 호출마다 현재 상태를 **DB에서 새로 읽어** 프롬프트에 넣는다. 이전 대화 내용을 상태의 근거로 쓰지 않는다.
- 상태를 바꾸는 쓰기는 전부 `state_logs`에 한 줄씩 남긴다([DATA_MODEL](DATA_MODEL.md)). 이 로그로 추적과 롤백을 한다.

---

## 3. 행동 처리 — 2단계 LLM 흐름

```mermaid
sequenceDiagram
  participant P as 플레이어 (web)
  participant F as resolve-scene
  participant L as LLM
  participant E as engine
  participant D as DB

  P->>F: 행동 선언 (pending_actions)
  F->>D: 현재 상태 · 요약 · 최근 포스트 N개 로드
  F->>L: 1차 호출 (adjudication 스키마)
  L-->>F: JSON: 판정 필요 여부, stat, 난이도 key, 성공/실패별 Effect
  F->>F: JSON Schema 검증
  F->>F: 주사위 굴림 (crypto RNG)
  F->>E: resolveCheck(rules.check, stat, difficulty, rolls, modifiers)
  E-->>F: success / failure (+ critical)
  F->>E: validateAndApply(state, world, effects, ctx)
  E-->>F: next state + applied | errors
  F->>D: 트랜잭션: 상태 갱신 + state_logs
  F->>L: 2차 호출 (확정된 결과 → 서술)
  L-->>F: JSON: post 본문
  F->>D: posts insert
  D-->>P: Realtime
```

### 3.1 LLM을 부르지 않는 경우

- **자유 역극(`free` phase) 포스트**: 플레이어끼리의 일상 롤플레잉은 그냥 `posts`에 저장한다. LLM 호출도 상태 변경도 없다.
- 플레이어가 명시적으로 "행동 선언"(UI의 별도 입력)을 했을 때만 1차 호출을 한다.
- 1차 응답이 `needs_check: false`이고 `always`도 비어 있으면, 2차 서술만 짧게 생성한다(**미정**: 이 경우에도 2차를 부를지).

### 3.2 1차 호출 (판정 제안)

- 출력은 [ENGINE_CONTRACT 6.1](ENGINE_CONTRACT.md#61-1차-호출-판정-제안-adjudication) 스키마의 JSON만.
- LLM이 정하는 것: 실행 가능 여부, 판정 필요 여부, 사용할 stat, 난이도 **key**, 결과별 Effect 제안.
- LLM이 정하지 않는 것: 주사위 결과, 보정치 숫자, 성공/실패 여부.

### 3.3 서버 판정

ENGINE_CONTRACT 6.2절 순서대로 처리한다. 굴림 결과는 `state_logs.payload.rolls`에 남긴다.

### 3.4 2차 호출 (서술)

- 입력: 행동 원문, 판정 결과(주사위·총합·난이도·성패), **실제로 적용된** Effect 목록(clamp 반영), 거부 내역, 변경 후 상태 요약.
- 출력: 타임라인 포스트 본문 JSON. Effect 필드는 없다.
- 판정 결과 카드(주사위, 수치 변화)는 서술과 별도로 UI가 `state_logs`에서 렌더링한다. 서술이 숫자를 틀리게 말해도 카드가 진실이다.

---

## 4. 프롬프트 조립

매 호출마다 아래 순서로 조립한다. 앞쪽일수록 잘 바뀌지 않으므로 프롬프트 캐시에 유리하다.

```text
┌─ 1. 시스템 ───────────────────────────────────────────────┐
│  a. 엔진 공통: GM 역할, 금지사항, 응답 JSON 스키마         │
│  b. 월드팩: prompts/gm-system.md (톤, 세계관)              │
│  c. 룰 요약: rules.yaml에서 자동 생성 (stat 설명, 난이도   │
│     key 목록, meter 의미, 사용 가능한 Effect와 상한)        │
├─ 2. 현재 상태 (DB에서 매번 로드) ─────────────────────────┤
│  시계, 캐릭터별 status / 위치 / stat / meter / 소지품,     │
│  현재 장소와 연결 장소, 발견된 spot(소진 여부), 플래그,    │
│  진행 중인 조우                                            │
├─ 3. 누적 스토리 요약 (campaign_summaries) ────────────────┤
├─ 4. 최근 포스트 N개 (기본 N=20, 미정) ────────────────────┤
└─ 5. 이번 행동 (pending_actions 1~2개) ────────────────────┘
```

### 공통 금지사항 (엔진 공통 시스템 프롬프트에 들어감)

```text
- 플레이어 캐릭터의 대사, 감정, 생각, 행동을 대신 쓰지 않는다. 결과와 환경만 서술한다.
- 상태 변화는 반드시 JSON의 Effect 배열로만 제안한다. 서술로 상태를 바꾸지 않는다.
- 아래 "현재 상태"에 없는 아이템, 장소, 캐릭터를 만들어 내지 않는다.
- 숨겨진(hidden) spot은 reveal_spot 없이는 언급하지 않는다.
- 응답은 주어진 JSON 스키마만 따른다. 스키마 밖의 텍스트를 쓰지 않는다.
```

---

## 5. 메모리(요약) 전략

| 층 | 내용 | 갱신 시점 | 크기 |
|---|---|---|---|
| 상태 | DB 현재값 | 매 적용 | 정확, 매번 전체 |
| 최근 포스트 | 원문 N개 | 매 호출 | 최근 N개 |
| 일일 요약 | 하루치 포스트 → 문단 몇 개 | 일차 변경 시 | 하루당 300~600자 (미정) |
| 캠페인 요약 | 일일 요약 누적 | 일차 변경 시 덧붙임 | 일정 길이를 넘으면 오래된 부분을 다시 압축 (미정: 기준 길이) |

- 요약은 `prompts/summary.md` 지시로 LLM이 만든다. **요약은 서사 기억일 뿐 상태의 근거가 아니다.** 요약과 DB 상태가 다르면 DB가 맞다.
- 요약 생성은 `advance-day` 함수에서 일일 처리 5단계로 실행한다(ENGINE_CONTRACT 5.2).

---

## 6. 2인 동시 행동 처리

```text
플레이어 A 행동 제출 ──┐
                       ├─▶ 둘 다 제출됨 ─────────▶ resolve-scene (한 장면으로 일괄)
플레이어 B 행동 제출 ──┘
                       └─▶ 제한 시간 경과 ───────▶ 제출된 것만으로 resolve-scene
                                                  (미제출자는 "대기"로 처리)
```

- 장면의 첫 행동이 제출되면 `pending_actions.deadline_at`이 정해진다. 제한 시간은 캠페인 설정값이다(**미정**: 기본값).
- 타임아웃은 `pg_cron` 또는 Supabase scheduled function으로 감지한다(**미정**: 둘 중 무엇을 쓸지).
- 1차 호출은 장면 전체를 **한 번에** 보낸다(`resolutions[]`가 행동 수만큼). 두 행동이 서로 영향을 주는 상황(같이 문을 민다 등)을 LLM이 함께 볼 수 있게 하기 위해서다.
- 적용 순서는 ENGINE_CONTRACT 5.3절을 따른다.
- 중복 실행 방지: 장면 처리 시작 시 `pending_actions`를 `status = 'resolving'`으로 바꾸는 조건부 update로 락을 잡는다.
- 상대가 행동을 제출하기 전에는 상대의 제출 내용을 볼 수 없다(RLS).

---

## 7. 보안

| 항목 | 규칙 |
|---|---|
| LLM API 키 | Supabase secrets에만 둔다. Edge Function 안에서만 읽는다. 레포와 클라이언트 번들에 절대 없음 |
| 주사위 | Edge Function에서 `crypto.getRandomValues`로 굴린다. 클라이언트는 결과만 본다 |
| DB 쓰기 | 상태 테이블(`character_*`, `inventory`, `spots`, `campaign_flags`, `state_logs`)은 클라이언트 쓰기 금지(RLS). service role을 쓰는 함수만 쓴다 |
| 클라이언트 쓰기 허용 | 본인 캐릭터로 쓰는 자유 역극 `posts`, 본인 `pending_actions` 제출 |
| 읽기 | `campaign_members`에 속한 캠페인만. `visible: false` meter는 본인 것만 |
| 프롬프트 주입 | 플레이어 입력은 프롬프트에서 구분자로 감싼 데이터로 넣는다. LLM이 무엇을 제안하든 validator가 최종 방어선이다 |
| 롤백 | 관리자(캠페인 소유자)만. `state_logs`를 역순으로 되돌린다 |

---

## 8. 배포

- 웹: Vercel 또는 Netlify, PR마다 미리보기 배포(**미정**: M7에서 결정).
- 함수/DB: Supabase. 마이그레이션은 `supabase/migrations/`(M4에서 추가).
- 월드팩: 함수 빌드 시 번들에 포함한다. 캠페인은 `world_id + world_version`으로 고정한다.
