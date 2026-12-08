# DATA_MODEL — Supabase 테이블 초안

> 초안이다. 실제 마이그레이션은 M4에서 `supabase/migrations/`에 작성한다.
> 목표: **세계관이 바뀌어도 스키마는 바뀌지 않는다.** stat·meter는 고정 컬럼이 아니라 `(캐릭터, key, 값)` 행으로 저장한다.

## 1. 설계 원칙

| 원칙 | 적용 |
|---|---|
| 월드팩 원본은 레포 | 정의(이름, 범위, 연결)는 `worlds/`가 원본이다. DB에는 캠페인 상태와 참조·표시용 사본만 둔다 |
| 캠페인은 버전 고정 | `campaigns.world_id + world_version`. 진행 중에 월드팩이 바뀌어도 기존 캠페인은 영향 없음 |
| 가변 key는 행으로 | `character_stats`, `character_meters`, `campaign_flags`는 key-value 행 |
| 모든 변경은 로그 | 상태 테이블을 바꾸는 쓰기는 같은 트랜잭션에서 `state_logs`에 기록 |
| 클라이언트 쓰기 최소화 | 클라이언트는 `posts`(자유 역극)와 `pending_actions`만 insert. 나머지는 service role |

## 2. 관계도

```mermaid
erDiagram
  campaigns ||--o{ campaign_members : has
  campaigns ||--o{ characters : has
  campaigns ||--o{ locations : has
  campaigns ||--o{ posts : has
  campaigns ||--o{ pending_actions : has
  campaigns ||--o{ state_logs : has
  campaigns ||--o{ campaign_flags : has
  campaigns ||--o{ campaign_summaries : has
  campaigns ||--o{ encounters : has
  locations ||--o{ spots : has
  characters ||--o{ character_stats : has
  characters ||--o{ character_meters : has
  characters ||--o{ inventory : has
  item_defs ||--o{ inventory : defines
```

## 3. 테이블

### `campaigns`

```sql
create table campaigns (
  id              uuid primary key default gen_random_uuid(),
  title           text not null,
  world_id        text not null,                 -- worlds/<id>
  world_version   text not null,                 -- 시작 시점 world.yaml version
  owner_id        uuid not null references auth.users(id),
  clock_day       int  not null default 1,
  clock_slot      text not null,                 -- rules.clock.slots[].id
  action_timeout_minutes int,                    -- 2인 동시 행동 제한 시간 (기본값 미정)
  status          text not null default 'active' check (status in ('active','ended','archived')),
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
```

phase는 저장하지 않는다. `encounters`와 `pending_actions`로 계산한다(ENGINE_CONTRACT 2.2).

### `campaign_members` *(추가)*

2인 권한과 RLS의 기준이다.

```sql
create table campaign_members (
  campaign_id uuid references campaigns(id) on delete cascade,
  user_id     uuid references auth.users(id),
  role        text not null default 'player' check (role in ('owner','player')),
  joined_at   timestamptz not null default now(),
  primary key (campaign_id, user_id)
);
```

### `characters`

```sql
create table characters (
  id           uuid primary key default gen_random_uuid(),
  campaign_id  uuid not null references campaigns(id) on delete cascade,
  user_id      uuid not null references auth.users(id),
  name         text not null,
  profile      jsonb not null default '{}',     -- 외모, 성격, 배경 (자유 텍스트)
  status       text not null default 'active' check (status in ('active','incapacitated','dead')),
  location_id  text not null,                   -- locations.location_key
  created_at   timestamptz not null default now(),
  unique (campaign_id, user_id)                 -- 캠페인당 플레이어 1캐릭터 (미정: 복수 캐릭터)
);
```

### `character_stats` / `character_meters`

```sql
create table character_stats (
  character_id uuid references characters(id) on delete cascade,
  stat_key     text not null,                   -- rules.stats[].id
  value        int  not null,
  primary key (character_id, stat_key)
);

create table character_meters (
  character_id uuid references characters(id) on delete cascade,
  meter_key    text not null,                   -- rules.meters[].id
  value        int  not null,
  primary key (character_id, meter_key)
);
```

범위(min/max), 표시 이름, 임계값은 월드팩에 있으므로 DB에 두지 않는다. 지나간 임계값 상태(1회 발동 추적)는 **미정**: `character_meters.crossed jsonb` 컬럼을 추가하거나 매번 이전값과 비교해서 계산한다.

### `item_defs`

월드팩 `items.yaml`의 **표시·참조용 사본**. 캠페인 생성(또는 월드팩 배포) 시 서버가 upsert한다.

```sql
create table item_defs (
  world_id       text not null,
  world_version  text not null,
  item_key       text not null,                 -- items[].id
  label          text not null,
  description    text not null,
  data           jsonb not null,                -- 원본 항목 전체
  primary key (world_id, world_version, item_key)
);
```

### `inventory`

```sql
create table inventory (
  character_id uuid references characters(id) on delete cascade,
  item_key     text not null,
  qty          int  not null check (qty > 0),   -- 0이 되면 행 삭제
  primary key (character_id, item_key)
);
```

공용 창고는 **미정**.

### `locations` / `spots` (캠페인별 사본)

spot의 발견·소진 상태를 캠페인마다 저장해야 하므로 캠페인 생성 시 월드팩에서 복사한다.

```sql
create table locations (
  campaign_id  uuid references campaigns(id) on delete cascade,
  location_key text not null,                   -- locations[].id
  visited      boolean not null default false,
  primary key (campaign_id, location_key)
);

create table spots (
  campaign_id  uuid references campaigns(id) on delete cascade,
  spot_key     text not null,                   -- spots[].id (월드팩 전체에서 유일)
  location_key text not null,
  revealed     boolean not null,                -- 초기값 = not hidden
  exhausted    boolean not null default false,
  primary key (campaign_id, spot_key),
  foreign key (campaign_id, location_key) references locations(campaign_id, location_key)
);
```

연결(connections), 위험도, 설명은 월드팩에서 읽는다.

### `encounters` *(추가)*

```sql
create table encounters (
  id            uuid primary key default gen_random_uuid(),
  campaign_id   uuid not null references campaigns(id) on delete cascade,
  template_key  text not null,                  -- enemies.yaml encounters[].id
  location_key  text not null,
  participants  uuid[] not null,
  round         int  not null default 1,
  state         jsonb not null default '{}',    -- 상대 상태 등 (M6에서 확정)
  status        text not null default 'active' check (status in ('active','victory','defeat','escaped')),
  started_at    timestamptz not null default now(),
  ended_at      timestamptz
);
create unique index one_active_encounter on encounters(campaign_id) where status = 'active';
```

### `campaign_flags`

```sql
create table campaign_flags (
  campaign_id uuid references campaigns(id) on delete cascade,
  flag_key    text not null,
  value       jsonb not null,                   -- boolean | number | string
  primary key (campaign_id, flag_key)
);
```

### `posts`

타임라인. 공지, 역극, GM 서술, 판정 결과가 전부 여기에 들어간다.

```sql
create table posts (
  id            uuid primary key default gen_random_uuid(),
  campaign_id   uuid not null references campaigns(id) on delete cascade,
  kind          text not null check (kind in ('roleplay','action','gm_narration','notice','system')),
  author_char   uuid references characters(id),   -- roleplay/action일 때
  body          text not null,
  clock_day     int  not null,
  clock_slot    text not null,
  scene_id      uuid,                              -- 같은 장면의 action + gm_narration 묶음
  meta          jsonb not null default '{}',       -- mentions 등
  created_at    timestamptz not null default now()
);
create index posts_timeline on posts(campaign_id, created_at desc);
```

### `pending_actions`

```sql
create table pending_actions (
  id            uuid primary key default gen_random_uuid(),
  campaign_id   uuid not null references campaigns(id) on delete cascade,
  character_id  uuid not null references characters(id),
  scene_id      uuid not null,
  body          text not null,                    -- 행동 선언 원문
  post_id       uuid references posts(id),        -- 타임라인에 보이는 action 포스트
  status        text not null default 'submitted' check (status in ('submitted','resolving','resolved','failed')),
  submitted_at  timestamptz not null default now(),
  deadline_at   timestamptz,                      -- 장면 첫 제출 시각 + 제한 시간
  resolved_at   timestamptz
);
create unique index one_pending_per_char on pending_actions(character_id) where status in ('submitted','resolving');
```

### `state_logs`

모든 상태 변경의 원장. 추적과 롤백의 근거다.

```sql
create table state_logs (
  id            bigint generated always as identity primary key,
  campaign_id   uuid not null references campaigns(id) on delete cascade,
  scene_id      uuid,
  batch_id      uuid not null,                    -- 전부 아니면 전무 단위
  seq           int  not null,                    -- 묶음 안 순서
  source        text not null check (source in ('llm','hook','system','admin')),
  status        text not null check (status in ('applied','rejected','rolled_back')),
  effect        jsonb not null,                   -- 제안된 Effect 원문
  applied       jsonb,                            -- 실제 적용 결과 (clamp 후 before/after)
  error_code    text,                             -- rejected일 때
  check_result  jsonb,                            -- {stat, difficulty, rolls, total, outcome} (판정 묶음일 때)
  rng_seed      text,                             -- 훅/이벤트용 seed
  reason        text,                             -- Effect.reason (파싱 금지)
  clock_day     int  not null,
  clock_slot    text not null,
  created_at    timestamptz not null default now()
);
create index state_logs_campaign on state_logs(campaign_id, id);
```

`applied` 예시:

```json
{ "target": "c1a…", "meter": "stamina", "before": 2, "after": 0, "requested_delta": -3, "actual_delta": -2 }
```

### `campaign_summaries` *(추가)*

```sql
create table campaign_summaries (
  campaign_id uuid references campaigns(id) on delete cascade,
  day         int  not null,
  summary     text not null,                      -- 그날의 요약
  created_at  timestamptz not null default now(),
  primary key (campaign_id, day)
);
```

누적 요약을 따로 저장할지(`campaigns.rolling_summary`) 매번 이어 붙일지는 **미정**.

## 4. RLS 요약

| 테이블 | select | insert/update/delete (클라이언트) |
|---|---|---|
| `campaigns`, `characters`, `character_stats`, `inventory`, `locations`, `spots`, `encounters`, `campaign_flags`, `campaign_summaries`, `state_logs` | 멤버만 | 금지 (service role만) |
| `character_meters` | 멤버만. `visible: false` meter는 본인 것만 (뷰 또는 함수로 필터, **미정**) | 금지 |
| `posts` | 멤버만 | `kind = 'roleplay'`이고 `author_char`가 본인 캐릭터일 때만 insert |
| `pending_actions` | 본인 것 + 같은 장면에서 이미 resolved된 것 | 본인 캐릭터로 insert만 (`submit-action` 함수 경유 권장) |
| `item_defs` | 로그인 사용자 전체 | 금지 |

## 5. 롤백

```text
1. 대상: state_logs.id > 기준 id 이고 status = 'applied' 인 행
2. id 역순으로 applied.before 값을 복원 (모든 Effect 종류가 before를 기록하므로 가능)
3. 해당 행 status = 'rolled_back', 새 행 source = 'admin'으로 롤백 사실 기록
4. 해당 구간 posts는 삭제하지 않고 meta.rolled_back = true 표시 (미정)
```
