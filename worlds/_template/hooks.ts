/**
 * hooks.ts — 선택 사항. 데이터(YAML)로 표현할 수 없는 특수 규칙만 쓴다.
 * 규칙: docs/ENGINE_CONTRACT.md 7절
 *
 * - 반드시 Effect[] 만 반환한다. ctx.state 를 직접 수정하지 않는다.
 * - 네트워크/DB/파일/Date.now()/Math.random() 금지. 난수는 ctx.random().
 * - 반환한 Effect 는 source: 'hook' 으로 validator 를 거친다.
 * - 필요 없으면 이 파일을 지운다.
 *
 * WorldHooks / HookContext 타입은 M2에서 @worldforus/engine 에 추가된다.
 * 그 전까지는 아래처럼 Effect 타입만 참조하는 형태로 둔다.
 */
import type { Effect } from '@worldforus/engine';

export const hooks = {
  // on_day_end(ctx): Effect[] { return []; },
  // on_action_resolved(ctx): Effect[] { return []; },
  // on_meter_threshold(ctx): Effect[] { return []; },
} satisfies Record<string, (ctx: unknown) => Effect[]>;
