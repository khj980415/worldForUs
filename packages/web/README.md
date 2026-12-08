# @worldforus/web

타임라인 UI. **Vue 3 (Options API) + Vite + Pinia + SCSS**. 구현은 M7에서 시작한다.

## 규칙

- **상태를 계산하지 않는다.** 화면에 보이는 수치는 전부 Supabase에서 읽은 값이다.
- **주사위를 굴리지 않는다.** `Math.random()`으로 판정하는 코드가 있으면 안 된다.
- **API 키를 읽지 않는다.** 브라우저에 노출되는 것은 Supabase anon key뿐이고, LLM 키는 절대 들어오지 않는다.
- 행동 제출은 `pending_actions` insert(또는 Edge Function 호출)로만 한다. 결과는 Realtime으로 받는다.
- 컴포넌트는 Options API로 쓴다.

## 예정 화면

```text
/                    캠페인 목록
/c/:id               타임라인 (공지 · 역극 · GM 서술 · 판정 결과 카드)
/c/:id/sheet         내 캐릭터 시트 (stat, meter, 소지품 — 월드팩 정의대로 동적 렌더링)
/c/:id/map           장소 노드 그래프
```

stat·meter 이름과 표시 방식은 월드팩에서 오므로, UI도 하드코딩하지 않고 정의를 받아 그린다.
