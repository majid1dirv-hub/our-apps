// OurApps /search SEO shell (Cloudflare Pages Function).
// Serves the SPA shell with this route's own title/description/canonical/OG
// in the raw HTML so crawlers do not see homepage metadata on this URL.
const SITE = 'https://our-apps.pages.dev';
const TITLE = "Search Free Apps & Games to Download Now | OurApps";
const DESC = "Search free apps and games on OurApps by name or category. Compare ratings, screenshots and details, then install through the official Google Play link.";
const CANONICAL = SITE + '/search';
const HEADING = "Search Apps & Games";

function esc(s) {
  return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

export async function onRequest(context) {
  const url = new URL(context.request.url);
  const shellRes = await context.env.ASSETS.fetch(new URL('/index.html', url.origin));
  const crumb = { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'OurApps', item: SITE + '/' },
    { '@type': 'ListItem', position: 2, name: HEADING, item: CANONICAL },
  ] };
  const noscript = '<main class="seo-noscript"><h1>' + esc(HEADING) + '</h1><p>' + esc(DESC) + '</p>' +
    '<p><a href="/">Browse apps on OurApps</a> · <a href="/explore">Explore categories</a> · ' +
    '<a href="/charts">Top charts</a> · <a href="/search">Search apps</a></p></main>';
  const rewriter = new HTMLRewriter()
    .on('title', { element(el) { el.setInnerContent(TITLE); } })
    .on('meta[name="description"]', { element(el) { el.setAttribute('content', DESC); } })
    .on('link[rel="canonical"]', { element(el) { el.setAttribute('href', CANONICAL); } })
    .on('meta[property="og:title"]', { element(el) { el.setAttribute('content', TITLE); } })
    .on('meta[property="og:description"]', { element(el) { el.setAttribute('content', DESC); } })
    .on('meta[property="og:url"]', { element(el) { el.setAttribute('content', CANONICAL); } })
    .on('meta[property="og:image:alt"]', { element(el) { el.setAttribute('content', 'OurApps logo'); } })
    .on('meta[name="twitter:title"]', { element(el) { el.setAttribute('content', TITLE); } })
    .on('meta[name="twitter:description"]', { element(el) { el.setAttribute('content', DESC); } })
    .on('#seo-home-noscript', { element(el) { el.setInnerContent(noscript, { html: true }); } })
    .on('head', { element(el) {
      el.append('<script type="application/ld+json" id="crumb-schema">' +
        JSON.stringify(crumb).replace(/</g, '\\u003c') + '</script>', { html: true });
    } });
  const out = rewriter.transform(shellRes);
  const headers = new Headers(out.headers);
  headers.set('cache-control', 'public, max-age=300');
  return new Response(out.body, { status: 200, headers });
}
