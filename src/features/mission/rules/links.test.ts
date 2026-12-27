import { describe, expect, it } from 'vitest';
import { linkGroups } from './links';

describe('linkGroups', () => {
  it('puts every character alone when there are no links', () => {
    expect(linkGroups([])).toEqual([['ada'], ['ren'], ['sol'], ['nils']]);
  });

  it('keeps two separate pairs apart', () => {
    expect(
      linkGroups([
        ['sol', 'nils'],
        ['ada', 'ren'],
      ]),
    ).toEqual([
      ['ada', 'ren'],
      ['sol', 'nils'],
    ]);
  });

  it('joins characters linked through someone else', () => {
    expect(
      linkGroups([
        ['ren', 'sol'],
        ['ada', 'sol'],
      ]),
    ).toEqual([['ada', 'ren', 'sol'], ['nils']]);
  });
});
