# Story Machine

Give a spark (a character, a place, a mood, a first line). The AI writes a scene and offers two or three choices, and the story continues from the one the reader picks. "Read it to me" reads the scene aloud in a human voice (ElevenLabs), and the music button plays a background track matched to the scene's mood. Available in English and Arabic.

## Run it

Create `.env.local` in the project root (it is gitignored):

```
OPENROUTER_API_KEY=sk-or-...
# Optional. Defaults to anthropic/claude-haiku-5.5
OPENROUTER_MODEL=
# The "Read it to me" voice
ElevenLabs_API_KEY=
```

```bash
npm install
npm run dev
npm test
```

Open http://localhost:3000. It redirects to `/en` or `/ar` depending on your browser language.

## Deploy (Vercel)

Every scene costs OpenRouter credits and every read-aloud costs ElevenLabs credits, so do these before the URL is public:

1. **Cap the spend.** In OpenRouter, set a credit limit on the API key. In ElevenLabs, set a character quota on the API key. These are the only limits that hold against everything, including visitors on many IPs.
2. **Create the rate-limit rule.** In the Vercel dashboard, open the project, then Firewall, then add a rule:
   - Condition: `@vercel/firewall` with the ID `story`
   - Action: Rate Limit, for example 20 requests per 10 minutes, keyed by IP
3. Set `OPENROUTER_API_KEY` (and optionally `OPENROUTER_MODEL`) and `ElevenLabs_API_KEY` in the project's environment variables.

`app/api/story/route.ts` and `app/api/speak/route.ts` check that rule (they share it) before every request. If the rule is missing or the check fails, the route answers 503 on purpose (fail closed), so a missing rule is noticed at once instead of silently allowing unlimited requests. Off Vercel (`npm run dev`, `npm start` elsewhere) the check is skipped, because only Vercel provides a trusted client IP.

## Stack

- Next.js 16 (App Router), TypeScript, Tailwind CSS v4
- shadcn/ui components in `components/ui`
- OpenRouter as the story engine, ElevenLabs (`eleven_v4_turbo`) as the voice

## Where things live

- `app/[lang]/`: every page; `[lang]` is `en` or `ar`
- `app/[lang]/dictionaries/*.json`: all UI text, one file per language
- `proxy.ts`: redirects `/` to the right language
- `app/api/story/route.ts`: `POST { language, spark, turns }` streams the next scene as plain text
- `app/api/speak/route.ts`: `POST { text }` returns the text read aloud as MP3
- `lib/story/`: the engine's pure logic (validation, prompt, reply format, stream parsing, rate limit), with tests
- `components/story/sky-backdrop.tsx`: the home screen's sky video (the Stillframe theme); an open story is lit by its mood in CSS
- `public/music/<mood>.mp3`: one 30-second loop per mood, made once with `node --env-file=.env.local scripts/generate-music.ts` (spends ElevenLabs credits; name moods to redo only those). `hooks/use-mood-music.ts` crossfades between them and lowers them while the voice reads
