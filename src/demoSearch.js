// POST /api/demo-search: keyword search over the synthetic articles in
// demoArticles.js. It has no connection to KONECT, so it needs no key.
const { parseSearchRequest } = require('./searchController');
const { sendError } = require('./errors');
const { DEMO_ARTICLES } = require('./demoArticles');

const MIN_SCORE = 0.3;

const STOP_WORDS = new Set(('a an and are as at be by can do does for from has have how i if in is it its me my of on or our '
  + 'so that the their there this to was we what when where which who why will with you your').split(' '));

// Lower-case words, stop words dropped, a trailing plural "s" removed.
function terms(text) {
  return (text.toLowerCase().match(/[a-z0-9]+/g) || [])
    .filter((word) => !STOP_WORDS.has(word))
    .map((word) => (word.length > 3 && word.endsWith('s') && !word.endsWith('ss') ? word.slice(0, -1) : word));
}

const INDEX = DEMO_ARTICLES.map((article) => ({
  article,
  title: new Set(terms(article.title)),
  body: new Set(terms(`${article.category} ${article.body}`)),
}));

// Share of the query's distinct terms found in the article; a title match
// counts fully, a body-only match counts half. 0 to 1.
function scoreArticle(entry, queryTerms) {
  let total = 0;
  for (const term of queryTerms) {
    if (entry.title.has(term)) total += 1;
    else if (entry.body.has(term)) total += 0.5;
  }
  return total / queryTerms.length;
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

module.exports = { demoSearchHandler, searchDemoArticles, MIN_SCORE };
