import { describe, expect, it } from 'vitest';
import { appVersion, gitDescribe } from '../../tools/appVersion';

const v = (d: string) => appVersion(() => d, '0.0.0');

describe('appVersion (A24)', () => {
  it('names the stage tag, the commits since it and the commit', () => {
    expect(v('stage-5-22-g4152e85')).toBe('stage-5+22 (4152e85)');
  });
  it('names a tagged commit by its tag alone', () => {
    expect(v('stage-6-0-gabc1234')).toBe('stage-6 (abc1234)');
  });
  it('says when the build has uncommitted edits', () => {
    expect(v('stage-5-22-g4152e85-dirty')).toBe('stage-5+22 (4152e85) + edits');
  });
  it('keeps a tag with hyphens whole', () => {
    expect(v('stage-assets-3-g1a2b3c4')).toBe('stage-assets+3 (1a2b3c4)');
  });
  it('is the commit alone with no tags, and the fallback with no git', () => {
    expect(v('4152e85')).toBe('4152e85');
    expect(
      appVersion(() => {
        throw new Error('not a git repository');
      }, '1.2.3'),
    ).toBe('1.2.3');
  });
  it('reads this checkout', () => {
    expect(appVersion(gitDescribe, '0.0.0')).toMatch(/^(\S+ \([0-9a-f]+\)|[0-9a-f]+)( \+ edits)?$/);
  });
});
