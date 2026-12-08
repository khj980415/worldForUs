---
description: 이슈 번호를 받아 계획 → 테스트 먼저 → 구현 → PR 까지 진행한다
argument-hint: <이슈 번호>
allowed-tools: Bash(gh issue view:*), Bash(gh pr create:*), Bash(git:*), Bash(pnpm:*), Read, Grep, Glob, Edit, Write
---

이슈 #$ARGUMENTS 를 구현한다. 아래 순서를 **건너뛰지 않는다.**

1. **이슈 읽기**: `gh issue view $ARGUMENTS` 로 본문과 완료 조건을 확인한다. 완료 조건이 없거나 모호하면 멈추고 질문한다.
2. **관련 docs 읽기**: `docs/PROGRESS.md` 는 항상 읽는다. 그다음 작업 종류에 따라:
   - 엔진 → `docs/ENGINE_CONTRACT.md`
   - 월드팩/로더 → `docs/WORLD_PACK_SPEC.md`, `schemas/`
   - 함수/DB → `docs/ARCHITECTURE.md`, `docs/DATA_MODEL.md`
   - 관련 ADR (`docs/adr/`)
3. **계획 확인**: 바꿀 파일, 추가할 테스트 케이스, 문서 변경 여부를 목록으로 보여주고 **사용자 확인을 받는다.**
   - 새 Effect 타입이 필요하면 구현하지 말고 "ENGINE_CONTRACT 수정 + ADR" 이 먼저라고 보고한다.
   - 문서에 답이 없는 설계 결정은 질문한다.
4. **브랜치**: `git checkout -b feat/<짧은-설명>` (버그면 `fix/`).
5. **테스트 먼저**: 실패하는 테스트를 쓰고 실제로 실패하는 것을 확인한 뒤 커밋한다.
6. **구현**: 테스트를 통과하는 최소 구현. 이슈 범위 밖의 수정은 하지 않는다(한 PR 한 가지 일).
7. **검증**: 아래가 전부 통과해야 한다. 실패하면 고치고 다시 돌린다.
   ```bash
   pnpm test
   pnpm typecheck
   pnpm validate:worlds
   pnpm test:worlds
   ```
8. **원칙 점검**: `rules-reviewer` 에이전트로 변경 파일을 점검하고, 지적 사항을 고친다.
9. **PROGRESS.md 갱신**: 최근 완료 / 진행 중 / 다음 할 일 / 새로 생긴 미정 사항.
10. **PR**: `.github/pull_request_template.md` 체크리스트를 채우고 본문에 `Closes #$ARGUMENTS` 를 넣는다.
