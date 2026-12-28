// OurApps per-app SEO prerender (Cloudflare Pages Function).
// Serves the SPA shell for /app/<id>-<slug> with that app's own
// title/description/canonical/OG/Twitter/JSON-LD in the raw HTML,
// so crawlers see real per-app metadata without 1,000+ static copies.
// Unknown/unpublished app ids return a real 404.
const SUPABASE_URL = 'https://jtrxtbpoulwajzacwnhu.supabase.co';
const SUPABASE_KEY = 'sb_publishable_qn8QoCN20I_tnt_OUgqnVw_PKsboH52'; // publishable key, already public in index.html
const SITE = 'https://our-apps.pages.dev';

function clean(s) { return String(s || '').replace(/\s+/g, ' ').trim(); }
function esc(s) {
  return clean(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function slugOf(name) {
  return String(name || 'app').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'app';
}
// SEO law: title 50-60 chars, keyword (app name) first.
function titleFor(app) {
  const name = clean(app.name), cat = clean(app.category) || 'App';
  const suffixes = [
    ` — ${cat} App Download | OurApps`,
    ' Download — Official Link | OurApps',
    ' App Download for Android | OurApps',
    ' — Official Download Link | OurApps',
    ' App Details & Download | OurApps',
    ' Download for Android | OurApps',
    ` — ${cat} App | OurApps`,
    ' App | OurApps',
    ' | OurApps',
  ];
  const cands = [];
  for (const s of suffixes) {
    let n = name;
    while ((n + s).length > 60 && n.includes(' ')) n = n.replace(/\s+\S+$/, '');
    cands.push(n + s);
    for (const pad of [' for Android', ' App Details', ' Screenshots', ' Official Link', ' Download', ' App', ' Details']) {
      const base = (n + s).toLowerCase();
      const padWords = pad.trim().toLowerCase().split(' ').filter(w => w !== 'for');
      if (padWords.some(w => base.includes(w))) continue; // avoid repeated words like "Music App — Music App"
      if ((n + pad + s).length <= 60) cands.push(n + pad + s);
    }
  }
  const ok = [...new Set(cands)].filter(t => t.length >= 50 && t.length <= 60);
  if (ok.length) return ok.sort((a, b) => Math.abs(a.length - 55) - Math.abs(b.length - 55))[0];
  let t = name + ' | OurApps';
  if (t.length > 60) t = t.slice(0, 60).trim();
  while (t.length < 50) t += ' App';
  return t.slice(0, 60);
}
// SEO law: description 140-155 chars, key point first.
function descFor(app) {
  const name = clean(app.name), dev = clean(app.developer), cat = clean(app.category) || 'app';
  const rating = parseFloat(app.rating);
  const r = rating > 0 ? `, rated ${rating.toFixed(1)}` : '';
  const bases = [
    `Get ${name}${dev ? ' by ' + dev : ''} on OurApps${r}. See screenshots, ${cat} details and the official Google Play install link in one place.`,
    `Get ${name} on OurApps${r}. See screenshots, ${cat} details and the official Google Play install link in one place.`,
    `Get ${name} on OurApps. See screenshots, app details and the official Google Play install link in one place.`,
  ];
  const pads = [
    ' Browse similar apps and top charts too.',
    ' Compare ratings and explore related apps.',
    ' Check app details before you install.',
    ' Discover more popular apps by category.',
    ' See details before installing the app.',
    ' Explore charts and similar app picks.',
  ];
  const cands = [];
  for (const b of bases) { cands.push(b); for (const p of pads) cands.push(b + p); }
  const ok = cands.filter(d => d.length >= 140 && d.length <= 155);
  if (ok.length) return ok.sort((a, b) => Math.abs(a.length - 148) - Math.abs(b.length - 148))[0];
  let d = bases[bases.length - 1];
  for (const p of pads) { if (d.length >= 140) break; if ((d + p).length <= 155) d += p; }
  while (d.length < 140) d = d.replace(/\.$/, '') + ' on OurApps.';
  return d.slice(0, 155);
}


// Schema.org applicationCategory values (not free-text store categories).
const SCHEMA_CATEGORY = {
  'games': 'GameApplication',
  'education': 'EducationApplication',
  'social': 'SocialNetworkingApplication',
  'music': 'MultimediaApplication',
  'entertainment': 'MultimediaApplication',
  'art & design': 'DesignApplication',
  'editing': 'DesignApplication',
  'finance': 'FinanceApplication',
  'health': 'HealthApplication',
  'travel': 'TravelApplication',
  'shopping': 'ShoppingApplication',
  'business': 'BusinessApplication',
};
function schemaCategory(cat) {
  return SCHEMA_CATEGORY[clean(cat).toLowerCase()] || 'UtilitiesApplication';
}

function notFound() {
  const html = `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/><title>Page Not Found | OurApps</title><meta name="robots" content="noindex,follow"/><link rel="icon" href="/icon-512.png"/><style>body{font-family:system-ui,sans-serif;background:#fff;color:#0F172A;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0;padding:24px;text-align:center}main{max-width:420px}img{width:72px;height:72px;border-radius:18px}h1{font-size:28px;margin:18px 0 8px}p{color:#64748B;line-height:1.6}a{display:inline-block;margin-top:18px;background:#1A73E8;color:#fff;text-decoration:none;font-weight:700;padding:13px 26px;border-radius:14px}</style></head><body><main><img src="/icon-512.png" alt="OurApps"/><h1>Page not found</h1><p>This app or page does not exist on OurApps. It may have been removed or the link may be incorrect.</p><a href="/">Back to OurApps</a></main></body></html>`;
  return new Response(html, { status: 404, headers: { 'content-type': 'text/html;charset=UTF-8' } });
}

export async function onRequest(context) {
  const url = new URL(context.request.url);
  const m = url.pathname.match(/^\/app\/(\d+)(?:-([a-z0-9-]*))?\/?$/);
  if (!m) return notFound();
  const id = m[1];

  let app = null;
  try {
    const q = `${SUPABASE_URL}/rest/v1/apps?id=eq.${id}&status=eq.published&select=id,name,developer,category,rating,subtitle,icon_url,external_url,description&limit=1`;
    const res = await fetch(q, { headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` } });
    if (res.ok) { const rows = await res.json(); if (rows && rows.length) app = rows[0]; }
  } catch (e) { /* fall through to 404 only if app unknown */ }
  if (!app) return notFound();

  const slug = slugOf(app.name);
  const canonical = `${SITE}/app/${app.id}-${slug}`;
  if (url.pathname !== `/app/${app.id}-${slug}`) {
    return Response.redirect(canonical, 301);
  }

  const title = titleFor(app);
  const desc = descFor(app);
  const icon = clean(app.icon_url) || `${SITE}/icon-512.png`;
  const intro = clean(String(app.description || '').split('\n')[0]).slice(0, 300);
  const rating = parseFloat(app.rating);
  // No aggregateRating: OurApps holds no first-party review count to back one.
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: clean(app.name),
    applicationCategory: schemaCategory(app.category),
    operatingSystem: 'Android',
    url: canonical,
    image: icon,
    description: desc,
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    downloadUrl: clean(app.external_url) || undefined,
    author: clean(app.developer) ? { '@type': 'Organization', name: clean(app.developer) } : undefined,
  };
  const catSlug = slugOf(clean(app.category) || 'apps');
  let related = [];
  if (clean(app.category)) {
    try {
      const rq = `${SUPABASE_URL}/rest/v1/apps?status=eq.published&category=eq.${encodeURIComponent(clean(app.category))}&id=neq.${app.id}&select=id,name&order=rating.desc.nullslast&limit=6`;
      const rres = await fetch(rq, { headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` } });
      if (rres.ok) { const rows = await rres.json(); if (Array.isArray(rows)) related = rows.filter(r => r && r.id && clean(r.name)); }
    } catch (e) { /* related links are best-effort; page still serves */ }
  }
  const relatedHtml = related.length
    ? `<h2>More ${esc(clean(app.category))} apps</h2><ul>` +
      related.map(r => `<li><a href="/app/${r.id}-${slugOf(r.name)}">${esc(r.name)}</a></li>`).join('') +
      `</ul>`
    : '';
  const fallback = `<noscript><main class="seo-noscript"><h1>${esc(app.name)}</h1>` +
    (app.icon_url ? `<img src="${esc(app.icon_url)}" alt="${esc(app.name)} icon" width="96" height="96"/>` : '') +
    `<p>${esc(clean(app.developer))}${app.developer && app.category ? ' · ' : ''}${esc(clean(app.category))}${rating > 0 ? ' · Rated ' + rating.toFixed(1) : ''}</p>` +
    (intro ? `<p>${esc(intro)}</p>` : '') +
    (app.external_url ? `<p><a href="${esc(app.external_url)}" rel="noopener">Install from Google Play</a></p>` : '') +
    relatedHtml +
    (clean(app.category) ? `<p><a href="/category/${catSlug}">Browse all ${esc(clean(app.category))} apps</a></p>` : '') +
    `<p><a href="/">Browse more apps on OurApps</a></p></main></noscript>`;

  const shellRes = await context.env.ASSETS.fetch(new URL('/index.html', url.origin));
  const rewriter = new HTMLRewriter()
    .on('title', { element(el) { el.setInnerContent(title); } })
    .on('meta[name="description"]', { element(el) { el.setAttribute('content', desc); } })
    .on('link[rel="canonical"]', { element(el) { el.setAttribute('href', canonical); } })
    .on('meta[property="og:type"]', { element(el) { el.setAttribute('content', 'website'); } })
    .on('meta[property="og:title"]', { element(el) { el.setAttribute('content', title); } })
    .on('meta[property="og:description"]', { element(el) { el.setAttribute('content', desc); } })
    .on('meta[property="og:url"]', { element(el) { el.setAttribute('content', canonical); } })
    .on('meta[property="og:image"]', { element(el) { el.setAttribute('content', icon); } })
    .on('meta[name="twitter:title"]', { element(el) { el.setAttribute('content', title); } })
    .on('meta[name="twitter:description"]', { element(el) { el.setAttribute('content', desc); } })
    .on('meta[name="twitter:image"]', { element(el) { el.setAttribute('content', icon); } })
    .on('meta[property="og:image:alt"]', { element(el) { el.setAttribute('content', clean(app.name) + ' icon'); } })
    .on('#seo-home-noscript', { element(el) { el.remove(); } })
    .on('head', {
      element(el) {
        const crumb = { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'OurApps', item: SITE + '/' },
          { '@type': 'ListItem', position: 2, name: clean(app.category) || 'Apps', item: `${SITE}/category/${catSlug}` },
          { '@type': 'ListItem', position: 3, name: clean(app.name), item: canonical },
        ] };
        el.append(`<script type="application/ld+json" id="app-schema">${JSON.stringify(schema).replace(/</g, '\\u003c')}</script><script type="application/ld+json" id="crumb-schema">${JSON.stringify(crumb).replace(/</g, '\\u003c')}</script>`, { html: true });
      },
    })
    .on('body', {
      element(el) { el.prepend(fallback, { html: true }); },
    });
  const out = rewriter.transform(shellRes);
  const headers = new Headers(out.headers);
  headers.set('cache-control', 'public, max-age=300');
  return new Response(out.body, { status: 200, headers });
}
