import Link from "next/link";
import { notFound } from "next/navigation";
import { buttonVariants } from "@/components/ui/button";
import { StoryMachine } from "@/components/story/story-machine";
import { getDictionary, hasLocale } from "./dictionaries";

export default async function HomePage({ params }: PageProps<"/[lang]">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const dict = await getDictionary(lang);
  const otherLang = lang === "ar" ? "en" : "ar";

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-12 px-6 py-8 sm:gap-16 sm:py-12">
      <header className="flex flex-col gap-10 sm:gap-16">
        <div className="flex items-center justify-between gap-4 print:hidden">
          {/* The spark: a point of light in the colour of the story's mood. */}
          <span
            aria-hidden="true"
            className="size-3 rounded-full bg-mood shadow-[0_0_20px_6px_var(--mood)] motion-safe:animate-[glow-pulse_4s_ease-in-out_infinite]"
          />
          <Link
            href={`/${otherLang}`}
            lang={otherLang}
            className={buttonVariants({ variant: "outline", className: "h-11 rounded-full px-5 text-base" })}
          >
            {dict.home.switchLanguage}
          </Link>
        </div>
        <div className="flex flex-col gap-4">
          {/* Taller line and padding: the gradient is clipped to the text box, which cut the madda off the Arabic title. */}
          <h1 className="bg-linear-to-br from-foreground from-40% to-mood bg-clip-text py-2 text-5xl leading-snug font-extrabold text-transparent sm:text-7xl sm:leading-snug print:bg-none print:text-foreground ltr:tracking-tight">
            {dict.home.title}
          </h1>
          <p className="max-w-lg text-lg leading-relaxed text-muted-foreground sm:text-xl">{dict.home.tagline}</p>
        </div>
      </header>
      <StoryMachine language={lang} strings={dict.story} />
    </main>
  );
}
