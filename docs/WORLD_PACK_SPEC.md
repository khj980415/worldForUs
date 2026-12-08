# WORLD_PACK_SPEC — 월드팩 명세

월드팩은 **세계관 데이터**다. 엔진 코드를 고치지 않고 `worlds/<world-id>/`에 파일만 추가하면 새 세계관을 플레이할 수 있어야 한다.

- 빈 뼈대는 [`worlds/_template/`](../worlds/_template/)에 있다.
- `world.yaml`, `rules.yaml`은 [`schemas/world-pack.schema.json`](../schemas/world-pack.schema.json)으로 검증한다. 나머지 파일의 스키마는 M2에서 추가한다.
- 용어(stat, meter, Effect 등)는 [ENGINE_CONTRACT.md](ENGINE_CONTRACT.md)를 따른다.

---

## 1. 폴더 구조

```text
worlds/<world-id>/
  world.yaml        메타 정보 (이름, 장르, 톤, 사망 규칙, 시작 조건, 플래그 선언)
  rules.yaml        stats, stat_points, meters, check, clock, carry, limits
  items.yaml        아이템 마스터 목록
  locations.yaml    장소 노드, 연결, spot
  enemies.yaml      encounter 템플릿
  events.yaml       확률 이벤트 테이블
  prompts/
    gm-system.md    GM 톤과 세계관 설정 (시스템 프롬프트에 들어감)
    daily-notice.md 일일 공지 생성 지시
    summary.md      일일 요약 생성 지시
  hooks.ts          선택 사항. 데이터로 표현 못 하는 특수 규칙. 반드시 Effect[]만 반환
```

### 공통 규칙

| 규칙 | 내용 |
|---|---|
| `world-id` | 폴더 이름 = `world.yaml`의 `id`. `^[a-z0-9-]{2,40}$`. `_`로 시작하는 폴더(`_template`)는 플레이 대상이 아니다 |
| id 형식 | stat/meter/item/location/spot/encounter/event id는 `^[a-z0-9_]{1,40}$` (영문 snake_case) |
| id 유일성 | 같은 종류 안에서 유일해야 한다. **spot id는 월드팩 전체에서 유일하다** |
| 표시 이름 | `label`은 한국어 등 자유 텍스트. 화면과 프롬프트에 쓰인다 |
| 참조 무결성 | 다른 파일의 id를 참조하면 반드시 존재해야 한다 (`validate:worlds`가 검사, M2) |
| 버전 | `world.yaml` `version`(semver). 캠페인은 시작할 때의 버전으로 고정된다 |
| Effect 템플릿 | 데이터 안의 `effects:`는 ENGINE_CONTRACT 3절의 Effect와 같은 형태이고, `target`에 아래 자리표시자를 쓸 수 있다 |

### Effect 템플릿 자리표시자

| 자리표시자 | 의미 | 쓰는 곳 |
|---|---|---|
| `$self` | 그 meter의 주인 캐릭터 | `meters[].thresholds/on_zero/on_max` |
| `$actor` | 이벤트를 일으킨 캐릭터 | `events.yaml`, `enemies.yaml` |
| `$each` | 살아 있는 캐릭터마다 Effect를 하나씩 복제 | `events.yaml` (trigger: `day_start`) |
| `$participants` | 조우 참가자마다 복제 | `enemies.yaml` |

---

## 2. `world.yaml`

| 필드 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `id` | string | ✔ | 폴더 이름과 같음 |
| `name` | string | ✔ | 표시 이름 |
| `version` | semver | ✔ | 월드팩 버전 |
| `engine` | semver range | ✔ | 호환 엔진 버전. 예: `">=0.1 <1"` |
| `genre` | string | ✔ | 자유 텍스트 |
| `tone` | string[] | ✔ | GM 톤 키워드. 프롬프트에 들어감 |
| `language` | string | | 기본값 `ko` |
| `players` | `{min, max}` | | 기본값 `{min: 1, max: 2}` |
| `death.mode` | `permanent \| revivable` | ✔ | 사망 후 `set_status`로 되돌릴 수 있는지 |
| `death.llm_can_kill` | boolean | | 기본값 `false`. LLM이 직접 `set_status: dead`를 제안할 수 있는지 |
| `death.on_all_dead` | `end_campaign \| continue` | | 기본값 `end_campaign` |
| `start.location` | location id | ✔ | 시작 장소 |
| `start.clock` | `{day, slot}` | | 기본값 `{day: 1, slot: <첫 시간대>}` |
| `start.items` | `{item, qty}[]` | | 모든 캐릭터의 시작 소지품 |
| `start.flags` | map | | 시작 플래그 |
| `flags.allow_undeclared` | boolean | | 기본값 `true`. `false`면 선언된 플래그만 `set_flag` 가능 |
| `flags.declared` | map | | `이름: {type, default, description}` |
| `content_notes` | string[] | | 플레이 전에 보여줄 주의 문구 |

---

## 3. `rules.yaml`

### 3.1 `stats`

| 필드 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `id` | string | ✔ | |
| `label` | string | ✔ | |
| `min` / `max` | int | ✔ | 범위 |
| `default` | int | ✔ | 캐릭터 생성 시 기본값 |
| `description` | string | | 프롬프트에 들어가는 설명 ("이 stat으로 판정하는 행동") |

### 3.2 `stat_points` (캐릭터 생성)

| 필드 | 타입 | 설명 |
|---|---|---|
| `total` | int | `default`에 더해 분배할 추가 포인트 |
| `max_per_stat` | int | 분배 후 한 stat의 최댓값 (stat의 `max` 이하) |

### 3.3 `meters`

| 필드 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `id` / `label` | string | ✔ | |
| `min` / `max` | int | ✔ | 범위. 결과는 clamp된다 |
| `start` | int | ✔ | 시작값 |
| `daily` | int | | 일차가 바뀔 때 증감 (기본값 0) |
| `visible` | boolean | | 다른 플레이어에게 보일지 (기본값 `true`) |
| `thresholds` | list | | `below` 또는 `above` 중 하나 + `label`, `check_modifier?`, `effects?` |
| `on_zero` | Effect 템플릿[] | | 값이 `min`에 닿는 순간 |
| `on_max` | Effect 템플릿[] | | 값이 `max`에 닿는 순간 |

### 3.4 `check` (판정)

판정 공식은 **임의의 수식이 아니라 정해진 방식 중 하나를 고른다**(`eval` 금지). 방식을 추가하려면 엔진 수정과 ADR이 필요하다.

| 필드 | 설명 |
|---|---|
| `mode` | `sum_vs_difficulty`: `주사위 합 + stat 보정 + 기타 보정 ≥ 난이도`면 성공<br>`roll_under`: `주사위 합 ≤ stat 값 + 난이도 보정 + 기타 보정`이면 성공 |
| `dice` | `NdM` 형식. 예: `2d6`, `1d20`, `1d100` |
| `stat_modifier` | `sum_vs_difficulty`에서 stat을 보정치로 바꾸는 방법. `{type: direct}`(stat 값 그대로) 또는 `{type: table, table: {값: 보정}}` |
| `difficulties` | `key: 숫자` 맵. LLM은 key만 고른다. `roll_under`면 숫자가 stat에 더해지는 보정치다 |
| `critical` | 선택. `{success_on: [주사위 합...], failure_on: [...]}` (보정 전 주사위 합 기준) |

### 3.5 `clock`

| 필드 | 설명 |
|---|---|
| `slots` | 하루의 시간대 id 목록 (순서대로). `{id, label}` |
| `max_days` | 선택. 이 일차가 끝나면 캠페인 종료 |

### 3.6 `carry`

| 필드 | 설명 |
|---|---|
| `mode` | `slots`(아이템마다 `slots` 값 합산) / `weight`(아이템 `weight` 합산) / `none` |
| `limit` | 기본 한도 |
| `stat_bonus` | 선택. `{stat, per_point}`: stat 값 1당 한도 증가량 |

### 3.7 `limits`

ENGINE_CONTRACT 4.5절 참고. 생략하면 엔진 기본값을 쓴다.

---

## 4. `items.yaml`

| 필드 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `id` / `label` | string | ✔ | |
| `description` | string | ✔ | 프롬프트용 |
| `tags` | string[] | | 자유 태그 (`weapon`, `consumable` 등) |
| `slots` / `weight` | number | | `carry.mode`에 맞는 값 (기본값 1 / 0) |
| `stack_max` | int | | 한 캐릭터가 가질 수 있는 최대 수량 |
| `check_bonus` | `{stat, value}[]` | | 판정 때 `use_items`로 쓰면 더해지는 보정 |
| `use_hint` | string | | 사용하면 어떻게 되는지에 대한 LLM용 힌트 (**미정**: 사용 효과를 데이터로 강제할지) |

---

## 5. `locations.yaml`

장소는 **노드 그래프**다([ADR-0003](adr/0003-node-graph-map.md)). 좌표 격자가 아니다.

| 필드 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `id` / `label` | string | ✔ | |
| `description` | string | ✔ | |
| `danger` | int 0~5 | ✔ | 위험도. 이벤트 조건과 프롬프트에 쓰인다 |
| `tags` | string[] | | |
| `connections` | list | ✔ | `{to, cost?, requires_flag?, one_way?}`. 기본은 **양방향**이라 한쪽에만 적어도 된다. `cost`는 이동에 드는 시간대 수(기본값 1) |
| `spots` | list | | 아래 참고 |

`spots[]`:

| 필드 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `id` / `label` | string | ✔ | 월드팩 전체에서 유일 |
| `description` | string | ✔ | |
| `hidden` | boolean | | 기본값 `false`. `true`면 `reveal_spot` 전에는 프롬프트에 노출되지 않는다 |
| `difficulty` | difficulty key | | 조사 판정 난이도 |
| `check_stat` | stat id | | 권장 판정 stat |
| `loot` | `{item, qty, weight}[]` | | 루팅 테이블. `qty`는 정수 또는 `[min, max]` |
| `loot_rolls` | int | | 테이블을 굴리는 횟수 (기본값 1) |

**루팅은 서버가 굴린다(제안, 확인 필요)**: `exhaust_spot`이 성공 묶음으로 적용될 때 서버가 `loot` 테이블을 굴려 `add_item`(system) Effect를 덧붙인다. LLM은 spot 루팅 아이템을 직접 `add_item`하지 않도록 프롬프트로 지시한다.

---

## 6. `enemies.yaml`

조우 템플릿. 라운드 해결 방식의 세부는 M6에서 확정한다(**미정**).

| 필드 | 타입 | 필수 | 설명 |
|---|---|---|---|
| `id` / `label` | string | ✔ | |
| `kind` | string | ✔ | 자유 텍스트 (`combat`, `chase`, `duel` 등). 엔진은 의미를 모른다 |
| `description` | string | ✔ | |
| `locations` | location id[] | | 등장 가능 장소 제한 |
| `danger` | int 0~5 | ✔ | |
| `opponents` | list | ✔ | `{id, label, count, stats: {stat_id: 값}}` |
| `rounds.max` | int | | 최대 라운드 |
| `escape` | `{stat, difficulty}` | | 이탈 판정 |
| `on_victory` / `on_defeat` / `on_escape` | Effect 템플릿[] | | 결말별 효과 |

---

## 7. `events.yaml`

확률 이벤트 테이블. 서버가 trigger 시점에 `chance`를 굴리고, 맞으면 `entries`에서 가중치로 하나를 뽑는다.

| 필드 | 설명 |
|---|---|
| `id` | |
| `trigger` | `day_start` / `move` / `exhaust_spot` / `slot_change` |
| `chance` | 0~1 |
| `when` | 선택. `{min_day?, max_day?, danger_min?, location_tags?, flags?}` 모두 만족해야 함 |
| `entries[]` | `{id, weight, label, narrative_hint, effects}`. `narrative_hint`는 2차 서술 프롬프트에 들어간다 |

---

## 8. `prompts/`

프롬프트는 Markdown이고 `{{변수}}`를 쓸 수 있다. 서버가 채운다.

| 파일 | 용도 | 주요 변수 |
|---|---|---|
| `gm-system.md` | GM 역할, 톤, 세계관 배경, 금지사항(세계관 고유분). 엔진 공통 시스템 프롬프트 뒤에 붙는다 | `{{world.name}}`, `{{world.tone}}` |
| `daily-notice.md` | 매일 아침 공지 포스트 지시 | `{{clock.day}}`, `{{events_today}}`, `{{party_status}}` |
| `summary.md` | 하루 포스트를 캠페인 요약으로 압축하는 지시 | `{{posts}}`, `{{previous_summary}}` |

공통 금지사항(플레이어 캐릭터 대사·감정·행동 대리 작성 금지, JSON 스키마 준수 등)은 엔진 쪽 공통 프롬프트에 있으므로 여기서 반복하지 않아도 된다.

---

## 9. `hooks.ts` (선택)

ENGINE_CONTRACT 7절 참고. **반드시 `Effect[]`만 반환한다.** 데이터로 표현할 수 있는 규칙은 훅으로 쓰지 않는다.

---

## 10. 예시 A — 좀비 아포칼립스 (발췌, 구조 확인용)

> 실제 첫 월드팩 내용은 M2 이후 `/new-world`로 만든다. 아래는 형식 예시다.

```yaml
# worlds/zombie-seoul/world.yaml
id: zombie-seoul
name: "서울, 감염 후 7일"
version: 0.1.0
engine: ">=0.1 <1"
genre: "좀비 아포칼립스 생존"
tone: ["건조함", "긴장", "작은 희망"]
death:
  mode: permanent
  llm_can_kill: false
  on_all_dead: end_campaign
start:
  location: apartment_lobby
  items:
    - { item: water_bottle, qty: 1 }
flags:
  allow_undeclared: true
  declared:
    radio_fixed: { type: boolean, default: false, description: "무전기를 고쳤는가" }
```

```yaml
# worlds/zombie-seoul/rules.yaml
stats:
  - { id: strength, label: "근력", min: 1, max: 5, default: 1 }
  - { id: agility,  label: "민첩", min: 1, max: 5, default: 1 }
  - { id: wits,     label: "기지", min: 1, max: 5, default: 1 }
stat_points: { total: 5, max_per_stat: 4 }
meters:
  - id: health
    label: "체력"
    min: 0
    max: 10
    start: 10
    on_zero:
      - { type: set_status, target: $self, status: dead }
  - id: hunger
    label: "포만감"
    min: 0
    max: 10
    start: 8
    daily: -3
    thresholds:
      - { below: 3, label: "굶주림", check_modifier: -1 }
    on_zero:
      - { type: modify_meter, target: $self, meter: health, delta: -3 }
check:
  mode: sum_vs_difficulty
  dice: 2d6
  stat_modifier: { type: direct }
  difficulties: { easy: 6, normal: 8, hard: 10, extreme: 12 }
  critical: { success_on: [12], failure_on: [2] }
clock:
  slots:
    - { id: morning, label: "오전" }
    - { id: afternoon, label: "오후" }
    - { id: evening, label: "저녁" }
    - { id: night, label: "밤" }
carry:
  mode: slots
  limit: 8
  stat_bonus: { stat: strength, per_point: 1 }
```

```yaml
# worlds/zombie-seoul/locations.yaml
locations:
  - id: apartment_lobby
    label: "아파트 1층 로비"
    description: "유리문이 깨져 있고 우편함이 쓰러져 있다."
    danger: 1
    connections:
      - { to: convenience_store }
      - { to: rooftop, requires_flag: rooftop_key_found }
    spots:
      - id: lobby_mailboxes
        label: "쓰러진 우편함"
        description: "흩어진 우편물 사이로 무언가 반짝인다."
        difficulty: easy
        check_stat: wits
        loot:
          - { item: rooftop_key, qty: 1, weight: 1 }
          - { item: flyer, qty: 1, weight: 3 }
```

```yaml
# worlds/zombie-seoul/events.yaml
tables:
  - id: night_noise
    trigger: day_start
    chance: 0.3
    when: { min_day: 2 }
    entries:
      - id: banging
        weight: 2
        label: "밤새 문 두드리는 소리"
        narrative_hint: "아무도 제대로 잠들지 못했다."
        effects:
          - { type: modify_meter, target: $each, meter: health, delta: -1 }
```

---

## 11. 예시 B — 마법학교 (같은 구조, 다른 장르)

같은 엔진, 같은 Effect 어휘인데 숫자와 이름만 바꿔서 전혀 다른 장르가 된다.

```yaml
# worlds/arcane-academy/world.yaml
id: arcane-academy
name: "별빛 마법학교의 한 학기"
version: 0.1.0
engine: ">=0.1 <1"
genre: "학원 판타지 미스터리"
tone: ["경쾌함", "비밀", "우정"]
death:
  mode: revivable        # 학교 의무실이 있다
  llm_can_kill: false
start:
  location: dormitory
  items:
    - { item: practice_wand, qty: 1 }
```

```yaml
# worlds/arcane-academy/rules.yaml
stats:
  - { id: insight, label: "통찰", min: 1, max: 20, default: 8 }
  - { id: will,    label: "의지", min: 1, max: 20, default: 8 }
  - { id: charm,   label: "매력", min: 1, max: 20, default: 8 }
stat_points: { total: 6, max_per_stat: 14 }
meters:
  - id: focus
    label: "집중력"
    min: 0
    max: 5
    start: 5
    daily: 5               # 매일 아침 회복 (clamp 되므로 최대치로 돌아옴)
  - id: house_points
    label: "기숙사 점수"
    min: -50
    max: 200
    start: 0
  - id: suspicion
    label: "교수진의 의심"
    min: 0
    max: 10
    start: 0
    on_max:
      - { type: set_flag, flag: expelled_warning, value: true }
check:
  mode: roll_under         # d20 이하로 굴리면 성공 (좀비물과 다른 방식)
  dice: 1d20
  difficulties: { easy: 4, normal: 0, hard: -4, forbidden: -8 }
clock:
  slots:
    - { id: first_period,  label: "1교시" }
    - { id: lunch,         label: "점심" }
    - { id: after_school,  label: "방과 후" }
    - { id: curfew,        label: "통금 이후" }
  max_days: 30
carry:
  mode: none
```

```yaml
# worlds/arcane-academy/enemies.yaml
encounters:
  - id: corridor_duel
    label: "복도 결투"
    kind: duel
    description: "상급생이 지팡이를 겨눈다."
    danger: 2
    opponents:
      - { id: senior, label: "상급생", count: 1, stats: { insight: 12, will: 11 } }
    rounds: { max: 3 }
    escape: { stat: charm, difficulty: normal }
    on_victory:
      - { type: modify_meter, target: $participants, meter: house_points, delta: 10 }
    on_defeat:
      - { type: modify_meter, target: $participants, meter: focus, delta: -2 }
```

| 비교 | 좀비물 | 마법학교 |
|---|---|---|
| 판정 | `2d6 + stat ≥ 난이도` | `1d20 ≤ stat + 보정` |
| 핵심 meter | 체력·포만감(감소 압박) | 집중력(매일 회복)·의심(증가 압박) |
| 사망 | 영구 | 부활 가능 |
| 시간 | 오전~밤, 기한 없음 | 1교시~통금, 30일 학기 |
| 엔진 코드 변경 | 없음 | 없음 |
