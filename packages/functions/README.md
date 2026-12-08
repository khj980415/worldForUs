# @worldforus/functions

Supabase Edge Functions (Deno). **LLM 호출, 주사위, 룰 처리, DB 쓰기**는 전부 여기서만 한다. 구현은 M3부터 시작한다.

## 규칙

- LLM API 키는 Supabase secrets에만 둔다. 레포와 클라이언트에는 절대 두지 않는다.
- 주사위는 `crypto.getRandomValues`로 굴리고, 굴림 결과를 `state_logs`에 기록한다.
- 상태 변경은 `@worldforus/engine`의 `validateAndApply`를 거친 결과만 DB에 쓴다.
- LLM 응답은 JSON Schema로 검증한다. 서술 텍스트에서 상태를 파싱하지 않는다.
- DB 쓰기는 service role로 하고, 한 장면의 적용과 `state_logs` 기록은 트랜잭션 하나로 묶는다.

## 예정 함수

```text
submit-action     행동 제출 → pending_actions. 2인 모두 제출했거나 타임아웃이면 resolve-scene 호출
resolve-scene     1차 LLM → 주사위 → validateAndApply → state_logs → 2차 LLM → posts
advance-day       일일 처리 (meter 증감, 훅, 이벤트, 요약, 공지)
rollback          state_logs 기준으로 특정 시점까지 되돌리기 (관리자)
```

자세한 흐름은 [docs/ARCHITECTURE.md](../../docs/ARCHITECTURE.md)를 본다.
