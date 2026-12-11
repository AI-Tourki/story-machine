# Story Machine

Give a spark (a character, a place, a mood, a first line). The AI writes a scene and offers two or three choices, and the story continues from the one the reader picks. Available in English and Arabic.

## Run it

```bash
npm install
npm run dev
```

Open http://localhost:3000. It redirects to `/en` or `/ar` depending on your browser language.

## Stack

- Next.js 16 (App Router), TypeScript, Tailwind CSS v4
- shadcn/ui components in `components/ui`
- OpenRouter as the story engine (coming in step 2)

## Where things live

- `app/[lang]/`: every page; `[lang]` is `en` or `ar`
- `app/[lang]/dictionaries/*.json`: all UI text, one file per language
- `proxy.ts`: redirects `/` to the right language
