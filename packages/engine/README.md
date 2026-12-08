# @worldforus/engine

세계관을 모르는 **순수 TypeScript 룰 엔진**.

```text
입력: 현재 상태 스냅샷 + 월드팩 정의 + Effect[]
출력: 검증 결과(accepted / rejected + 사유) + 다음 상태 + 적용 로그
```

## 규칙

- UI·DB·네트워크 의존 금지. Node/Deno/브라우저 어디서나 돌아가는 순수 함수만.
- 난수 금지. 주사위 결과는 서버(`packages/functions`)가 굴려서 인자로 넘긴다.
- 세계관 고유 용어 금지. stat/meter/item 이름은 전부 월드팩 데이터에서 온다.
- 테스트 먼저 (Vitest). `pnpm --filter @worldforus/engine test`
- Effect 어휘는 [docs/ENGINE_CONTRACT.md](../../docs/ENGINE_CONTRACT.md)와 일치해야 한다.
  `test/contract.test.ts`가 자동으로 대조한다.

## 현재 상태 (M0)

`src/index.ts`에 Effect 타입 정의만 있다. validator와 reducer는 M1에서 구현한다.

## 예정 모듈 (M1~)

```text
src/index.ts        공개 API, Effect 타입
src/state.ts        CampaignState 스냅샷 타입
src/validate.ts     validateEffects(state, world, effects) → ValidationResult
src/apply.ts        applyEffects(state, world, effects) → { next, log }
src/check.ts        resolveCheck(rules.check, stat, difficulty, rolls) → outcome
src/clock.ts        시간대 진행, 일일 meter 증감, 임계값 효과
```
