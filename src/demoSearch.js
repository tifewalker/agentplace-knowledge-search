// POST /api/demo-search: keyword search over the synthetic articles in
// demoArticles.js. It has no connection to KONECT, so it needs no key.
const { parseSearchRequest } = require('./searchController');
const { sendError } = require('./errors');
const { DEMO_ARTICLES } = require('./demoArticles');

const MIN_SCORE = 0.3;

// Question filler, plus the product name, which every article is about.
const STOP_WORDS = new Set(('a about after all also am an and any are as at be been before but by can cannot could did do '
  + 'does doing for from get got has have how i if in into is it its just me my of on or our please should so some still '
  + 'than that the their them then there these they this those to too up us use using want was way we were what when '
  + 'where which while who why will with would you your konect worksuite').split(' '));

// A light stemmer: enough that "assigned", "assigning" and "assignment"-style
// variations, plurals and "-ion" nouns meet the same stem on both sides.
function stem(word) {
  if (word.length <= 3) return word;
  let w = word;
  if (w.endsWith('ies') && w.length > 4) w = `${w.slice(0, -3)}y`;
  else if (w.endsWith('s') && !w.endsWith('ss') && !w.endsWith('us')) w = w.slice(0, -1);
  if (w.endsWith('ing') && w.length > 5) w = w.slice(0, -3);
  else if (w.endsWith('ed') && w.length > 4) w = w.slice(0, -2);
  else if (w.endsWith('ion') && w.length > 5) w = w.slice(0, -3);
  if (w.length > 3 && w.at(-1) === w.at(-2) && !'lsz'.includes(w.at(-1))) w = w.slice(0, -1);
  if (w.length > 4 && w.endsWith('e')) w = w.slice(0, -1);
  return w;
}

function terms(text) {
  return (text.toLowerCase().replace(/'/g, '').match(/[a-z0-9]+/g) || [])
    .filter((word) => !STOP_WORDS.has(word))
    .map(stem);
}

const INDEX = DEMO_ARTICLES.map((article) => ({
  article,
  title: new Set(terms(article.title)),
  keywords: new Set(terms(`${article.category} ${article.keywords.join(' ')}`)),
  body: new Set(terms(article.body)),
}));

// Rarer terms say more about what a question is asking: "webhook" is in two
// articles, "ticket" in many. Weight = inverse document frequency, at least 1.
// A term in no article gets the highest weight: it is the strongest sign the
// question is about something this knowledge base does not cover.
const DOC_COUNT = new Map();
for (const entry of INDEX) {
  for (const term of new Set([...entry.title, ...entry.keywords, ...entry.body])) DOC_COUNT.set(term, (DOC_COUNT.get(term) || 0) + 1);
}
const weight = (term) => 1 + Math.log(INDEX.length / (DOC_COUNT.get(term) || 1));

// For each distinct query term: 1 if it is in the title, 0.8 if it is a
// keyword or the category, 0.4 if only the body has it. The score is the
// weighted average over the query's terms, so 0 to 1, and terms an article
// lacks pull its score down.
function scoreArticle(entry, queryTerms) {
  let total = 0;
  let max = 0;
  for (const term of queryTerms) {
    const w = weight(term);
    max += w;
    if (entry.title.has(term)) total += w;
    else if (entry.keywords.has(term)) total += 0.8 * w;
    else if (entry.body.has(term)) total += 0.4 * w;
  }
  return total / max;
}

function searchDemoArticles(query, limit) {
  const queryTerms = [...new Set(terms(query))];
  if (!queryTerms.length) return { status: 'no_results', results: [], nearest: null };

  const ranked = INDEX
    .map((entry) => ({ article: entry.article, score: Number(scoreArticle(entry, queryTerms).toFixed(3)) }))
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score || a.article.articleId.localeCompare(b.article.articleId));

  const results = ranked
    .filter((r) => r.score >= MIN_SCORE)
    .slice(0, limit)
    .map(({ article, score }) => ({
      passage: article.body,
      score,
      source: { articleId: article.articleId, title: article.title, category: article.category, slug: article.slug, type: 'article' },
    }));
  if (results.length) return { status: 'ok', results };

  const near = ranked[0];
  return { status: 'no_results', results: [], nearest: near ? { articleId: near.article.articleId, title: near.article.title } : null };
}

function demoSearchHandler(req, res) {
  const parsed = parseSearchRequest(req.body);
  if (parsed.error) return sendError(res, 'invalid_request', parsed.error);
  const found = searchDemoArticles(parsed.query, parsed.limit);
  res.set('X-Demo-Data', 'synthetic');
  return res.json({ status: found.status, query: parsed.query, results: found.results, ...(found.status === 'no_results' ? { nearest: found.nearest } : {}) });
}

module.exports = { demoSearchHandler, searchDemoArticles, terms, MIN_SCORE };
