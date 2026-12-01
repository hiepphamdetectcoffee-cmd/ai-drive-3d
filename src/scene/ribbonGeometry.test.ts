import { describe, expect, it } from 'vitest';
import { createRibbonGeometry } from './ribbonGeometry';

describe('ribbon geometry', () => {
  it('allocates enough vertices for every separated lane dash', () => {
    const geometry = createRibbonGeometry(6, true);
    const positions = geometry.getAttribute('position');
    const indices = geometry.getIndex()!.array;

    expect(positions.count).toBe(24);
    expect(Math.max(...indices)).toBeLessThan(positions.count);
    geometry.dispose();
  });

  it('shares adjacent edge vertices for continuous road ribbons', () => {
    const geometry = createRibbonGeometry(24);
    const positions = geometry.getAttribute('position');
    const indices = geometry.getIndex()!.array;

    expect(positions.count).toBe(50);
    expect(Math.max(...indices)).toBeLessThan(positions.count);
    geometry.dispose();
  });
});
