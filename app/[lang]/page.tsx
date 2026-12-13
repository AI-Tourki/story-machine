import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { StoryMachine } from "@/components/story/story-machine";
import { getDictionary, hasLocale } from "./dictionaries";

// shortcut: hotlinked from the Stillframe design's host, as the design ships it; copy it into public/ if that link breaks.
const FOG_IMAGE = "https://soft-zoom-63098134.figma.site/_assets/v11/b4653ee7c7405b6d07f43fffdc3cbdd84d9dfc70.png";

// Stillframe's entrance; each element sets its own delay, so they rise one after another.
const RISE_IN = "motion-safe:animate-[rise-in_0.9s_cubic-bezier(0.22,1,0.36,1)_both]";

export default async function HomePage({ params }: PageProps<"/[lang]">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const dict = await getDictionary(lang);
  const otherLang = lang === "ar" ? "en" : "ar";
  // Stillframe's two-voice title: the first word in the thin serif, the rest in heavy sans.
  const [firstWord, ...otherWords] = dict.home.title.split(" ");

  return (
    <>
      <nav className="liquid-glass fixed inset-x-0 top-4 z-50 mx-auto flex w-fit items-center gap-3 rounded-full bg-background/35 py-1 ps-5 pe-1 backdrop-blur-md sm:top-6 print:hidden">
        {/* The spark: a point of light in the colour of the story's mood. */}
        <span
          aria-hidden="true"
          className="size-2.5 rounded-full bg-mood shadow-[0_0_16px_4px_var(--mood)] motion-safe:animate-[glow-pulse_4s_ease-in-out_infinite]"
        />
        <Link
          href={`/${otherLang}`}
          lang={otherLang}
          className="inline-flex h-11 items-center rounded-full px-4 text-sm font-medium text-foreground/85 transition-colors hover:text-foreground"
        >
          {dict.home.switchLanguage}
        </Link>
      </nav>

      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-12 px-6 pt-28 pb-8 sm:gap-16 sm:pt-36 print:pt-8">
        <header className="flex flex-col items-center gap-6 text-center">
          <h1
            className={`${RISE_IN} leading-[1.05] drop-shadow-[0_2px_24px_rgba(0,0,0,0.35)] rtl:leading-snug print:drop-shadow-none`}
            style={{ animationDelay: "0.25s" }}
          >
            <span className="block font-serif text-5xl font-light sm:text-7xl md:text-8xl ltr:uppercase ltr:tracking-wide">{firstWord}</span>
            {otherWords.length > 0 && (
              <span className="block text-5xl font-semibold sm:text-7xl md:text-8xl ltr:uppercase ltr:tracking-tight">{otherWords.join(" ")}</span>
            )}
          </h1>
          <p
            className={`${RISE_IN} max-w-xl font-serif text-xl leading-relaxed text-foreground/90 drop-shadow-[0_2px_16px_rgba(0,0,0,0.45)] sm:text-2xl print:drop-shadow-none`}
            style={{ animationDelay: "0.4s" }}
          >
            {dict.home.tagline}
          </p>
        </header>
        <StoryMachine language={lang} strings={dict.story} />
      </main>

      {/* Behind the content (-z-10), so it softens the page's end without covering a button. */}
      <Image
        src={FOG_IMAGE}
        alt=""
        width={2688}
        height={1520}
        sizes="100vw"
        className="pointer-events-none relative -z-10 -mt-40 h-auto w-full select-none print:hidden"
      />
    </>
  );
}
