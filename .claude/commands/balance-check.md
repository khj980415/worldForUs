---
description: LLM 없이 엔진만으로 랜덤 행동을 시뮬레이션해 월드팩 수치를 점검한다 (수정 금지)
argument-hint: <world-id>
allowed-tools: Bash(pnpm:*), Bash(node:*), Read, Grep, Glob, Write
---

월드팩 `worlds/$ARGUMENTS/` 의 밸런스를 점검한다. **월드팩 파일을 직접 수정하지 않는다.**

1. `docs/WORLD_PACK_SPEC.md` 와 `worlds/$ARGUMENTS/` 전체를 읽는다.
2. 시뮬레이터 스크립트는 scratchpad(레포 밖)에 작성한다. `@worldforus/engine` 의 공개 API만 쓴다.
   - LLM 대신 랜덤 정책: 매 장면 각 캐릭터가 가능한 행동(연결된 장소로 move, 남은 spot 조사, 휴식) 중 하나를 고르고,
     임의의 stat 과 난이도 key 로 판정, 시드 고정 RNG 로 주사위를 굴린다.
   - 일차 변경 시 일일 처리(daily 증감, 임계값, events.yaml)를 실행한다.
   - 기본 1,000회, 캐릭터 2명, 최대 `rules.clock.max_days` 또는 30일.
3. 보고 형식:
   ```text
   평균 생존 일수: X.X (중앙값 Y, p10 Z, p90 W)
   사망 원인 상위: <meter on_zero 등>
   meter 일별 평균 추이: 표 (meter × day)
   spot 소진율, 평균 소지품 수
   validator 거부 상위 코드 (데이터 결함 신호)
   ```
4. **수치 조정안 제안**: "rules.yaml meters.<id>.daily -3 → -2: 평균 생존 4.1일 → 6.5일 예상" 처럼 근거와 함께 목록으로만 제안한다. 적용 여부는 사용자가 정한다.
5. 엔진 API가 아직 없어서 시뮬레이션할 수 없으면, 무엇이 필요한지 보고하고 멈춘다.
