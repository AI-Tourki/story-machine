import type { Metadata } from "next";
import { Cormorant_Garamond, Inter, Tajawal } from "next/font/google";
import { notFound } from "next/navigation";
import { DirectionProvider } from "@/components/ui/direction";
import { directionOf, getDictionary, hasLocale, locales } from "./dictionaries";
import "../globals.css";

// Inter and Tajawal both write to --font-body; the layout applies only the one for the current language.
// preload: false, because next/font preloads every font declared here on every page; without it, each page downloads all.
const latinFont = Inter({ variable: "--font-body", subsets: ["latin"], preload: false });
// The thin display serif: a free stand-in for Stillframe's Arsenica, whose trial licence doesn't cover a public site.
const displayFont = Cormorant_Garamond({ variable: "--font-display", subsets: ["latin"], weight: "300", preload: false });
// Tajawal has no variable file, so each weight is its own download: only the three the page uses.
const arabicFont = Tajawal({ variable: "--font-body", subsets: ["arabic"], weight: ["400", "500", "800"], preload: false });

export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export async function generateMetadata({
  params,
}: LayoutProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const dict = await getDictionary(lang);
  return { title: dict.meta.title, description: dict.meta.description };
}

export default async function RootLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const dir = directionOf(lang);
  const fonts = lang === "ar" ? arabicFont.variable : `${latinFont.variable} ${displayFont.variable}`;

  return (
    <html lang={lang} dir={dir} className={`${fonts} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <DirectionProvider direction={dir}>{children}</DirectionProvider>
      </body>
    </html>
  );
}
