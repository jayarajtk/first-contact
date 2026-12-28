import { describe, expect, it } from 'vitest';
import { linkPreviewTags } from './linkPreviewTags';

const contentOf = (siteUrl: string, name: string) =>
  linkPreviewTags(siteUrl).find(({ attrs }) => (attrs.property ?? attrs.name) === name)?.attrs
    .content;

describe('the tags for a shared link', () => {
  it.each(['https://game.example', 'https://game.example/', ' https://game.example '])(
    'give full addresses for %j',
    (siteUrl) => {
      expect(contentOf(siteUrl, 'og:url')).toBe('https://game.example/');
      expect(contentOf(siteUrl, 'og:image')).toBe('https://game.example/link-preview.png');
      expect(contentOf(siteUrl, 'twitter:card')).toBe('summary_large_image');
    },
  );

  it('describe the picture in words', () => {
    expect(contentOf('https://game.example', 'og:image:alt')).toMatch(/^First Contact/);
  });

  it.each([undefined, '', ' '])('are left out for %j, as no address is known', (siteUrl) => {
    expect(linkPreviewTags(siteUrl)).toEqual([]);
  });

  it.each([
    'game.example',
    'ftp://game.example',
    'https://game.example/play',
    'https://game.example/?a=b',
    'https://me:secret@game.example',
  ])('stop the build for %j', (siteUrl) => {
    expect(() => linkPreviewTags(siteUrl)).toThrow(/^SITE_URL must be/);
  });
});
