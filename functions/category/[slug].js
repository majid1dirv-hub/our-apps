// OurApps /category/<slug> SEO shell (Cloudflare Pages Function).
// Serves the SPA shell with the category's own title/description/canonical/OG
// in the raw HTML. Unknown slugs return a real 404 (no soft-404 category pages).
const SITE = 'https://our-apps.pages.dev';

// Known categories: store defaults from index.html plus the categories used in
// app listings / schema mapping. Slug = category name lowercased, non-alphanumerics
// collapsed to '-' (matches slugOf() in functions/app/[[path]].js).
const CATEGORIES = {
  'games': 'Games',
  'entertainment': 'Entertainment',
  'social': 'Social',
  'education': 'Education',
  'health': 'Health',
  'art-design': 'Art & Design',
  'shopping': 'Shopping',
  'music': 'Music',
  'finance': 'Finance',
  'travel': 'Travel',
  'business': 'Business',
  'editing': 'Editing',
  'tools': 'Tools',
  'productivity': 'Productivity',
  'photography': 'Photography',
  'video': 'Video',
  'ai': 'AI',
  'communication': 'Communication',
  'lifestyle': 'Lifestyle',
  'news': 'News',
  'sports': 'Sports',
  'weather': 'Weather',
  'books': 'Books',
  'personalization': 'Personalization',
  'security': 'Security',
  'utilities': 'Utilities',
};

function esc(s) {
  return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
// SEO law: title 50-60 chars, keyword (category) first.
function titleFor(name) {
  const cands = [
    `${name} Apps — Free Downloads & Official Links | OurApps`,
    `Best ${name} Apps to Download Free | OurApps Store`,
    `Download Free ${name} Apps — Top Picks | OurApps`,
    `${name} Apps to Download Free for Android | OurApps`,
    `Free ${name} Apps — Ratings & Official Links | OurApps`,
  ];
  const ok = cands.filter(t => t.length >= 50 && t.length <= 60);
  if (ok.length) return ok.sort((a, b) => Math.abs(a.length - 55) - Math.abs(b.length - 55))[0];
  return cands[0].slice(0, 60);
}
// SEO law: description 140-155 chars, key point first.
function descFor(name) {
  const lower = name.toLowerCase();
  const cands = [
    `Browse the best free ${lower} apps on OurApps with ratings, screenshots and details for every app, plus official Google Play download links to install.`,
    `Browse free ${lower} apps on OurApps with ratings, screenshots and app details, plus official Google Play download links for safe, easy installation.`,
    `Discover popular ${lower} apps on OurApps. Compare ratings, screenshots and details, then install free through the official Google Play download link.`,
    `Find top ${lower} apps and games on OurApps with ratings, screenshots and full details, plus official Google Play links to download and install free.`,
  ];
  const ok = cands.filter(d => d.length >= 140 && d.length <= 155);
  if (ok.length) return ok.sort((a, b) => Math.abs(a.length - 148) - Math.abs(b.length - 148))[0];
  return cands[0].slice(0, 155);
}

function notFound() {
  const html = `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/><title>Page Not Found | OurApps</title><meta name="robots" content="noindex,follow"/><link rel="icon" href="/icon-512.png"/><style>body{font-family:system-ui,sans-serif;background:#fff;color:#0F172A;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0;padding:24px;text-align:center}main{max-width:420px}img{width:72px;height:72px;border-radius:18px}h1{font-size:28px;margin:18px 0 8px}p{color:#64748B;line-height:1.6}a{display:inline-block;margin-top:18px;background:#1A73E8;color:#fff;text-decoration:none;font-weight:700;padding:13px 26px;border-radius:14px}</style></head><body><main><img src="/icon-512.png" alt="OurApps"/><h1>Page not found</h1><p>This category does not exist on OurApps. It may have been removed or the link may be incorrect.</p><a href="/">Back to OurApps</a></main></body></html>`;
  return new Response(html, { status: 404, headers: { 'content-type': 'text/html;charset=UTF-8' } });
}

export async function onRequest(context) {
  const slug = String((context.params && context.params.slug) || '').toLowerCase();
  const name = CATEGORIES[slug];
  if (!name) return notFound();

  const title = titleFor(name);
  const desc = descFor(name);
  const canonical = `${SITE}/category/${slug}`;
  const heading = `${name} Apps`;

  const url = new URL(context.request.url);
  const shellRes = await context.env.ASSETS.fetch(new URL('/index.html', url.origin));
  const crumb = { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'OurApps', item: SITE + '/' },
    { '@type': 'ListItem', position: 2, name: heading, item: canonical },
  ] };
  const noscript = '<main class="seo-noscript"><h1>' + esc(heading) + '</h1><p>' + esc(desc) + '</p>' +
    '<p><a href="/">Browse apps on OurApps</a> · <a href="/explore">Explore categories</a> · ' +
    '<a href="/charts">Top charts</a> · <a href="/search">Search apps</a></p></main>';
  const rewriter = new HTMLRewriter()
    .on('title', { element(el) { el.setInnerContent(title); } })
    .on('meta[name="description"]', { element(el) { el.setAttribute('content', desc); } })
    .on('link[rel="canonical"]', { element(el) { el.setAttribute('href', canonical); } })
    .on('meta[property="og:title"]', { element(el) { el.setAttribute('content', title); } })
    .on('meta[property="og:description"]', { element(el) { el.setAttribute('content', desc); } })
    .on('meta[property="og:url"]', { element(el) { el.setAttribute('content', canonical); } })
    .on('meta[property="og:image:alt"]', { element(el) { el.setAttribute('content', 'OurApps logo'); } })
    .on('meta[name="twitter:title"]', { element(el) { el.setAttribute('content', title); } })
    .on('meta[name="twitter:description"]', { element(el) { el.setAttribute('content', desc); } })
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
