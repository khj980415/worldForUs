---
description: 세계관 컨셉을 받아 새 월드팩을 만든다 (엔진 코드는 수정하지 않는다)
argument-hint: <세계관 컨셉 한 줄>
allowed-tools: Bash(pnpm:*), Bash(git:*), Bash(cp:*), Read, Grep, Glob, Edit, Write
---

컨셉: "$ARGUMENTS"

1. **명세 읽기**: `docs/WORLD_PACK_SPEC.md`, `docs/ENGINE_CONTRACT.md` 2·3절, `worlds/_template/` 전체, 기존 `worlds/*/` 하나.
2. **질문** (답을 받기 전에는 파일을 만들지 않는다):
   - 장르와 톤 (키워드 3개)
   - 사망 규칙: 영구 / 부활 가능, LLM이 직접 사망시킬 수 있는지
   - **핵심 긴장 요소**: 무엇이 플레이어를 압박하는가 (줄어드는 자원? 쌓이는 의심? 기한?)
   - 하루의 시간대 구성과 캠페인 길이
   - world-id (`^[a-z0-9-]{2,40}$`)
3. **rules.yaml 초안**: stats, meters(임계값·0 도달 효과 포함), check 방식, clock, carry 를 먼저 보여주고 **확인받는다.**
4. **나머지 파일 작성**: `cp -r worlds/_template worlds/<id>` 후 `world.yaml`, `items.yaml`, `locations.yaml`, `enemies.yaml`, `events.yaml`, `prompts/*` 를 채운다.
   - 모든 상태 변화는 ENGINE_CONTRACT 3절의 Effect 11종으로만 표현한다.
5. **표현 못 하는 규칙은 구현하지 않는다**: Effect 어휘나 데이터 필드로 표현할 수 없는 규칙은 `hooks.ts` 로 억지로 만들거나 엔진을 고치지 말고, 아래 형식으로 **목록으로 보고**한다.
   ```text
   - 규칙: <설명>
     표현 못 하는 이유: <어떤 Effect/필드가 없는지>
     제안: 훅으로 가능 / 새 Effect 필요(ADR) / 데이터 필드 추가 필요
   ```
6. **검증**: `pnpm validate:worlds` 와 `pnpm test:worlds` 가 통과할 때까지 고친다. 기존 월드팩도 통과해야 한다.
7. `docs/PROGRESS.md` 를 갱신하고 `world/<id>-init` 브랜치로 커밋한다. PR은 사용자가 요청하면 올린다.
