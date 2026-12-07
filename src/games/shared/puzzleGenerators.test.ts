import { afterEach, describe, expect, it, vi } from 'vitest';
import { makeMatchPuzzle, makeRoutePuzzle, makeSearchPuzzle, shapeSignature } from './puzzleGenerators';
afterEach(() => vi.restoreAllMocks());

describe('bounded and unambiguous puzzle generation', () => {
  it.each([0, 0.5, 0.999])('terminates with unique answers even for constant randomness %s', random => {
    vi.spyOn(Math, 'random').mockReturnValue(random);
    const match = makeMatchPuzzle();
    const keys = match.options.map(option => shapeSignature(option.shapes));
    expect(keys).toHaveLength(4);
    expect(new Set(keys).size).toBe(4);
    expect(match.options.filter(option => shapeSignature(option.shapes) === shapeSignature(match.target)).map(option => option.correct)).toEqual([true]);
    const route = makeRoutePuzzle();
    expect(new Set(route.routes.map(item => item.total)).size).toBe(3);
    expect(route.routes.find(item => item.id === route.answerId)?.total).toBe(Math.min(...route.routes.map(item => item.total)));
    const search = makeSearchPuzzle(25);
    expect(search.cells.filter(kind => kind === search.cells[search.oddIndex]).length).toBe(1);
  });
  it('treats visually invariant rotations as equivalent', () => {
    for (const kind of ['circle', 'square', 'diamond'] as const) {
      expect(shapeSignature([{ kind, color: '#fff', rotation: 0 }])).toBe(shapeSignature([{ kind, color: '#fff', rotation: 90 }]));
    }
  });
  it('maintains invariants over varied randomized puzzles', () => {
    for (let i = 0; i < 200; i++) {
      const m = makeMatchPuzzle();
      expect(new Set(m.options.map(o => shapeSignature(o.shapes))).size).toBe(4);
      expect(m.options.filter(o => o.correct)).toHaveLength(1);
      const r = makeRoutePuzzle();
      expect(r.routes.filter(o => o.total === Math.min(...r.routes.map(x => x.total)))).toHaveLength(1);
      const s = makeSearchPuzzle(36);
      expect(s.cells.filter(k => k === s.cells[s.oddIndex])).toHaveLength(1);
    }
  });
});
