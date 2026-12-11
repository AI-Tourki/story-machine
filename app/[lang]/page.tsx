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
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-10 px-6 py-12">
      <header className="flex flex-col gap-4">
        <div className="flex items-center justify-between gap-4">
          <h1 className="text-3xl font-semibold">{dict.home.title}</h1>
          <Link href={`/${otherLang}`} lang={otherLang} className={buttonVariants({ variant: "outline" })}>
            {dict.home.switchLanguage}
          </Link>
        </div>
        <p className="text-lg leading-relaxed text-muted-foreground">{dict.home.tagline}</p>
      </header>
      <StoryMachine language={lang} strings={dict.story} />
    </main>
  );
}
