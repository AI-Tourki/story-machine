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

## Stack

- Next.js 16 (App Router), TypeScript, Tailwind CSS v4
- shadcn/ui components in `components/ui`
- OpenRouter as the story engine

## Where things live

- `app/[lang]/`: every page; `[lang]` is `en` or `ar`
- `app/[lang]/dictionaries/*.json`: all UI text, one file per language
- `proxy.ts`: redirects `/` to the right language
- `app/api/story/route.ts`: `POST { language, spark, turns }` streams the next scene as plain text
- `lib/story/`: the engine's pure logic (validation, prompt, reply format, stream parsing), with tests
