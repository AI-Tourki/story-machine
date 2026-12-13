import type { Metadata } from "next";
import { Manrope, Tajawal } from "next/font/google";
import { notFound } from "next/navigation";
import { DirectionProvider } from "@/components/ui/direction";
import { directionOf, getDictionary, hasLocale, locales } from "./dictionaries";
import "../globals.css";

// Both fonts write to --font-body; the layout applies only the one for the current language.
// preload: false, because next/font preloads every font declared here on every page; without it, each page downloads both.
const latinFont = Manrope({ variable: "--font-body", subsets: ["latin"], preload: false });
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
  const font = lang === "ar" ? arabicFont : latinFont;

  return (
    <html lang={lang} dir={dir} className={`${font.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <DirectionProvider direction={dir}>{children}</DirectionProvider>
      </body>
    </html>
  );
}
