import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, expectTypeOf, it } from 'vitest';
import {
  CHARACTER_STATUSES,
  EFFECT_TYPES,
  type CharacterStatus,
  type Effect,
  type EffectType,
} from '../src/index';

const contractPath = fileURLToPath(new URL('../../../docs/ENGINE_CONTRACT.md', import.meta.url));
const contract = readFileSync(contractPath, 'utf8');

/** ENGINE_CONTRACT.md 의 "## 3. Effect 어휘" 절에서 "### `type`" 제목을 뽑는다 */
function effectTypesInContract(): string[] {
  const start = contract.indexOf('## 3. Effect 어휘');
  const end = contract.indexOf('\n## ', start + 1);
  const section = contract.slice(start, end === -1 ? undefined : end);
  return [...section.matchAll(/^### 3\.\d+ `([a-z_]+)`/gm)].map((m) => m[1]!);
}

describe('engine ↔ ENGINE_CONTRACT.md', () => {
  it('Effect 타입 목록이 계약서와 같은 순서로 일치한다', () => {
    expect(effectTypesInContract()).toEqual([...EFFECT_TYPES]);
  });

  it('Effect 타입은 11종이다', () => {
    expect(EFFECT_TYPES).toHaveLength(11);
  });

  it('Effect 유니온의 type 이 EFFECT_TYPES 와 정확히 같다', () => {
    expectTypeOf<Effect['type']>().toEqualTypeOf<EffectType>();
  });

  it('캐릭터 생명주기 상태가 계약서에 적힌 값과 일치한다', () => {
    const match = contract.match(/CharacterStatus = (.+)$/m);
    expect(match).not.toBeNull();
    const documented = [...match![1]!.matchAll(/'([a-z_]+)'/g)].map((m) => m[1]);
    expect(documented).toEqual([...CHARACTER_STATUSES]);
    expectTypeOf<CharacterStatus>().toEqualTypeOf<'active' | 'incapacitated' | 'dead'>();
  });
});
