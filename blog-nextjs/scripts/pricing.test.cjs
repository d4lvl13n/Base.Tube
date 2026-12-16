const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const cache = new Map();
function load(filename) {
  filename = path.resolve(__dirname, '../src/components/ai-thumbnails', filename);
  if (!path.extname(filename)) filename += fs.existsSync(filename + '.tsx') ? '.tsx' : '.ts';
  if (cache.has(filename)) return cache.get(filename).exports;
  const module = { exports: {} }; cache.set(filename, module);
  const { outputText } = ts.transpileModule(fs.readFileSync(filename, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2020 } });
  new Function('require', 'module', 'exports', outputText)(name => name.startsWith('.') ? load(name) : require(name), module, module.exports);
  return module.exports;
}
const copy = load('pricingCopy.ts');
const { default: PlanChoices } = load('PlanChoices.tsx');
const { landingFaq, FREE_SIGNUP_URL, signUpUrl, startOffer, startOfferTerms, welcomeSchemaOffers } = load('catalog.ts');
const { StartOfferButton } = load('Buttons.tsx');
const plans = [ ['creator', 'Creator', 540, 2400, 19900], ['pro', 'Pro', 1800, 4900, 39900], ['agency', 'Agency', 4500, 9900, 79900] ].map(([id,name,creditsPerMonth,month,year],rank) => ({id,name,rank,creditsPerMonth,videosPerMonth:[6,20,50][rank],channelProfiles:1,highlights:[], prices:{ month:{amountCents:month,currency:'usd'},year:{amountCents:year,currency:'usd',monthlyEquivalentCents:Math.round(year/12),savingsPercent:31}}}));
const catalog = { plans, trial:null, welcome:{days:30,videos:2,credits:180}, videoCredits:90, videoBreakdown:{concepts:3,conceptCredits:15,edits:2,editCredits:18,audits:1,auditCredits:2}, rolloverMonths:1,free:{channelProfiles:1}};
test('plan cards show all three maximum allowances, shared usage, and unchanged checkout intents', () => {
  const html = renderToStaticMarkup(React.createElement(PlanChoices,{catalog}));
  for (const n of [36,120,300]) assert.ok(html.includes(`Up to ${n} AI thumbnails per month`));
  assert.ok(html.includes(copy.SHARED_CREDIT_EXPLANATION));
  assert.ok(!html.includes('videos a month'));
  assert.ok(html.includes('plan=creator')); assert.ok(html.includes('interval=month'));
  assert.ok(html.includes('180 free credits'));
  assert.ok(html.includes('about 2 videos'));
  assert.ok(html.includes('30 days'));
  assert.ok(html.includes('No card. No watermark. No auto-renewal.'));
  assert.ok(html.includes('Yearly'));
  assert.ok(!html.includes('trial'));
  assert.ok(html.includes('Paid subscriptions renew automatically'));
  assert.equal((html.match(/start=free/g) || []).length, 1);
  assert.equal((html.match(/plan=/g) || []).length, 3);
});
test('allowances follow changed generation costs and round down', () => {
  assert.equal(copy.thumbnailAllowanceText(540,20),'Up to 27 AI thumbnails per month');
  assert.equal(copy.thumbnailAllowanceText(539,15),'Up to 35 AI thumbnails per month');
  assert.equal(copy.thumbnailAllowanceText(540,0),'540 shared credits per month');
});
test('FAQ describes the maximum and shared credits instead of a video quota', () => {
  const text = JSON.stringify(landingFaq(catalog));
  assert.ok(text.includes('How many thumbnails can I generate?'));
  assert.ok(text.includes('AI edits, thumbnail reviews and channel audits use the same balance'));
  assert.ok(!text.includes('Plans are sold in videos'));
});

test('free CTAs go to sign-up with no checkout intent, including on mobile', () => {
  const offer = startOffer(catalog);
  assert.equal(FREE_SIGNUP_URL, 'https://beta.base.tube/ai-thumbnails/sign-up?start=free');
  for (const short of [true, false]) {
    const html = renderToStaticMarkup(React.createElement(StartOfferButton, {offer, short, className:'test'}));
    assert.ok(html.includes(`href="${FREE_SIGNUP_URL}"`));
    assert.doesNotMatch(html, /interval=|plan=|trial/i);
  }
  assert.match(startOfferTerms(offer), /180 free credits.*2 videos.*30 days.*No card/);
  const faq = JSON.stringify(landingFaq(catalog));
  assert.match(faq, /Verify your email.*180 credits once/);
  assert.match(faq, /Welcome credits expire after 30 days/);
  assert.doesNotMatch(faq, /trial|charged on day/i);
  const [schema] = welcomeSchemaOffers(catalog);
  assert.equal(schema.url, FREE_SIGNUP_URL);
  assert.equal(schema.price, '0');
  assert.match(schema.description, /One-time offer.*verified email/);
});

test('plan selection explicitly preserves the requested billing interval', () => {
  for (const interval of ['month', 'year']) {
    assert.equal(signUpUrl('creator', interval), `https://beta.base.tube/ai-thumbnails/sign-up?plan=creator&interval=${interval}`);
  }
});

test('stale trial data, unavailable or malformed welcome offers do not start checkout or promise credits', () => {
  for (const welcome of [null, undefined, {}, {...catalog.welcome,days:0}, {...catalog.welcome,videos:-1}, {...catalog.welcome,credits:1.5}]) {
    const stale = {...catalog, trial:{days:7,videos:2,credits:180}, welcome};
    const offer = startOffer(stale);
    assert.equal(offer, null);
    assert.deepEqual(welcomeSchemaOffers(stale), []);
    const html = renderToStaticMarkup(React.createElement(StartOfferButton, {offer}));
    assert.doesNotMatch(html, /plan=|trial|credits|interval=/i);
    assert.doesNotMatch(renderToStaticMarkup(React.createElement(PlanChoices, {catalog:stale})), /trial|start=free/i);
  }
  assert.equal(startOffer(null), null);
});

test('niche page preserves idea and attribution without converting them into plan parameters', async () => {
  const { studioSignupUrl } = await import('../src/components/v2/thumbnail-pages/lib/studio-link.mjs');
  const url = new URL(studioSignupUrl(FREE_SIGNUP_URL, {prompt:'coffee & tea?plan=pro',ref:'coffee-hero'}));
  assert.equal(url.searchParams.get('start'), 'free');
  assert.equal(url.searchParams.get('site_ref'), 'coffee-hero');
  assert.equal(url.searchParams.get('prompt'), 'Coffee & tea?plan=pro');
  assert.equal(url.searchParams.has('plan'), false);
});

test('the public plans response drives welcome copy and its expiration', async (t) => {
  const { getCatalog } = load('data.ts');
  t.mock.method(global, 'fetch', async url => {
    assert.equal(new URL(url).pathname, '/api/v1/subscriptions/plans');
    return Response.json({ success: true, data: catalog });
  });
  const result = await getCatalog();
  assert.deepEqual(startOffer(result), catalog.welcome);
  assert.match(startOfferTerms(startOffer(result)), /180 free credits.+30 days/);
});
