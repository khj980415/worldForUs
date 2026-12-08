## 무엇을 바꿨나

<!-- 한 가지 일만. 두 가지 이상이면 PR을 나눈다 -->

Closes #

## 왜

## 어떻게 검증했나

```text
pnpm test            :
pnpm typecheck       :
pnpm validate:worlds :
pnpm test:worlds     :
```

## 체크리스트

- [ ] `packages/engine`에 세계관 고유 용어가 없다
- [ ] 모든 상태 변경은 Effect → validator → DB(+ `state_logs`)를 거친다
- [ ] 주사위와 API 키는 서버(`packages/functions`)에서만 다룬다
- [ ] 엔진 로직은 테스트를 먼저 썼고, 테스트가 통과한다
- [ ] 모든 월드팩 검증이 통과한다
- [ ] 새 Effect 타입 / 중요한 설계 결정이 있으면 ENGINE_CONTRACT 수정과 ADR을 작성했다 (해당 없으면 체크)
- [ ] `docs/PROGRESS.md`를 갱신했다
- [ ] `rules-reviewer` 점검 결과 위반이 없다
