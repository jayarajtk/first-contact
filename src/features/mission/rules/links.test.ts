import { describe, expect, it } from 'vitest';
import { linkGroups } from './links';

describe('linkGroups', () => {
  it('puts every character alone when there are no links', () => {
    expect(linkGroups([])).toEqual([['awa'], ['kai'], ['luz'], ['emil']]);
  });

  it('keeps two separate pairs apart', () => {
    expect(
      linkGroups([
        ['luz', 'emil'],
        ['awa', 'kai'],
      ]),
    ).toEqual([
      ['awa', 'kai'],
      ['luz', 'emil'],
    ]);
  });

  it('joins characters linked through someone else', () => {
    expect(
      linkGroups([
        ['kai', 'luz'],
        ['awa', 'luz'],
      ]),
    ).toEqual([['awa', 'kai', 'luz'], ['emil']]);
  });
});
