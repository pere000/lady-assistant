import express from 'express';
import OpenAI from 'openai';

const app = express();
app.use(express.json());
app.use(express.static('public'));

const H = ['https:/', 'raw' + '.githubusercontent.com', 'pere000', 'pretace', 'main', 'docs'].join('/');
const API = ['https:/', 'openrouter.ai', 'api', 'v1'].join('/');

const FILES = [
  ['The Lady user guide', 'Guide', 'https://raw.githubusercontent.com/pere000/mary/main/thelady/htm/ladyUserGuide.html'],
  ['Installation guide', 'Guide', 'https://raw.githubusercontent.com/pere000/mary/main/install.html'],
  ['Guide for AI assistants', 'Guide', 'https://raw.githubusercontent.com/pere000/mary/main/MARY_AI_GUIDE.md']
];
let cache = null;
let cacheAt = 0;
const CACHE_TTL_MS = 10 * 60 * 1000;
async function getCorpus() {
  if (!cache || Date.now() - cacheAt > CACHE_TTL_MS) {
    cache = await Promise.all(FILES.map(async ([t, s, u]) => `=== ${t} [${s}] ===\n` + await (await fetch(u)).text()));
    cacheAt = Date.now();
  }
  return cache.join('\n\n');
}

app.get('/api/sources', (_req, res) => res.json(FILES.map(([title, status, url]) => ({ title, status, url }))));
app.post('/api/inquire', async (req, res) => {
  try {
    const client = new OpenAI({ baseURL: API, apiKey: process.env.OPENROUTER_API_KEY });
    const rules = 'You are The Lady Assistant. Help users install and use The Lady App using the supplied documents. Ask about their operating system when needed. Give clear steps, do not invent features, and say when you are unsure.\n\n';
    const out = await client.chat.completions.create({
      model: 'nvidia/nemotron-3-ultra-550b-a55b:free',
      messages: [{ role: 'system', content: rules + await getCorpus() }, { role: 'user', content: req.body.query }]
    });
    res.json({ text: out.choices[0].message.content });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.listen(process.env.PORT || 3000, '0.0.0.0', () => console.log('Ready on http://localhost:3000'));
