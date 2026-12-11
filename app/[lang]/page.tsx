import Link from "next/link";
import { notFound } from "next/navigation";
import { buttonVariants } from "@/components/ui/button";
import { getDictionary, hasLocale } from "./dictionaries";

export default async function HomePage({ params }: PageProps<"/[lang]">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const dict = await getDictionary(lang);
  const otherLang = lang === "ar" ? "en" : "ar";

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center gap-6 px-6 py-16">
      <h1 className="text-4xl font-semibold">{dict.home.title}</h1>
      <p className="text-lg leading-relaxed text-muted-foreground">{dict.home.tagline}</p>
      <Link href={`/${otherLang}`} lang={otherLang} className={buttonVariants({ variant: "outline", className: "self-start" })}>
        {dict.home.switchLanguage}
      </Link>
    </main>
  );
}
