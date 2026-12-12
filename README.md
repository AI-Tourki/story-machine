# Story Machine

Give a spark (a character, a place, a mood, a first line). The AI writes a scene and offers two or three choices, and the story continues from the one the reader picks. Available in English and Arabic.

## Run it

Create `.env.local` in the project root (it is gitignored):

```
OPENROUTER_API_KEY=sk-or-...
# Optional. Defaults to anthropic/claude-haiku-5.5
OPENROUTER_MODEL=
```

```bash
npm install
npm run dev
npm test
```

Open http://localhost:3000. It redirects to `/en` or `/ar` depending on your browser language.

## Deploy (Vercel)

Every scene costs OpenRouter credits, so do these before the URL is public:

1. **Cap the spend.** In OpenRouter, set a credit limit on the API key. This is the only limit that holds against everything, including visitors on many IPs.
2. **Create the rate-limit rule.** In the Vercel dashboard, open the project, then Firewall, then add a rule:
   - Condition: `@vercel/firewall` with the ID `story`
   - Action: Rate Limit, for example 20 requests per 10 minutes, keyed by IP
3. Set `OPENROUTER_API_KEY` (and optionally `OPENROUTER_MODEL`) in the project's environment variables.

`app/api/story/route.ts` checks that rule before every scene. If the rule is missing or the check fails, the route answers 503 on purpose (fail closed), so a missing rule is noticed at once instead of silently allowing unlimited requests. Off Vercel (`npm run dev`, `npm start` elsewhere) the check is skipped, because only Vercel provides a trusted client IP.

## Stack

- Next.js 16 (App Router), TypeScript, Tailwind CSS v4
- shadcn/ui components in `components/ui`
- OpenRouter as the story engine

## Where things live

- `app/[lang]/`: every page; `[lang]` is `en` or `ar`
- `app/[lang]/dictionaries/*.json`: all UI text, one file per language
- `proxy.ts`: redirects `/` to the right language
- `app/api/story/route.ts`: `POST { language, spark, turns }` streams the next scene as plain text
- `lib/story/`: the engine's pure logic (validation, prompt, reply format, stream parsing, rate limit), with tests
- `components/atmosphere/`: the mood-driven three.js background, loaded after the page
