type MetaTag = { tag: 'meta'; attrs: Record<string, string>; injectTo: 'head' };

/** The size of `public/link-preview.png`. */
const WIDTH = 1200;
const HEIGHT = 630;

/**
 * The part of a link's preview that needs the game's own address. The rest is in `index.html`. The
 * build uses this, not the game.
 */
export function linkPreviewTags(siteUrl: string | undefined): MetaTag[] {
  const address = siteUrl?.trim() ?? '';
  if (address === '') return [];
  const site = parse(address);

  return [
    property('og:url', site.href),
    property('og:image', new URL('link-preview.png', site).href),
    property('og:image:width', String(WIDTH)),
    property('og:image:height', String(HEIGHT)),
    property(
      'og:image:alt',
      'First Contact: four strangers in four places, joined by one line of light.',
    ),
    // The one name that is not a property. Without it the picture is a small square.
    meta({ name: 'twitter:card', content: 'summary_large_image' }),
  ];
}

/** The game only runs at the root of its address, so anything after that is a mistake. */
function parse(address: string): URL {
  const site = URL.canParse(address) ? new URL(address) : null;
  const isWeb = site?.protocol === 'https:' || site?.protocol === 'http:';
  if (site === null || !isWeb || site.href !== `${site.origin}/`) {
    throw new Error('SITE_URL must be a full address with nothing after it: https://game.example');
  }
  return site;
}

const meta = (attrs: Record<string, string>): MetaTag => ({ tag: 'meta', attrs, injectTo: 'head' });

const property = (name: string, content: string): MetaTag => meta({ property: name, content });
