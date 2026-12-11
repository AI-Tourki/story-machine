import type { Metadata } from "next";
import { Geist, Noto_Sans_Arabic } from "next/font/google";
import { notFound } from "next/navigation";
import { DirectionProvider } from "@/components/ui/direction";
import { directionOf, getDictionary, hasLocale, locales } from "./dictionaries";
import "../globals.css";

// Both fonts write to --font-sans; the layout applies only the one for the current language.
// preload: false, because next/font preloads every font declared here on every page; without it, each page downloads both.
const latinSans = Geist({ variable: "--font-sans", subsets: ["latin"], preload: false });
const arabicSans = Noto_Sans_Arabic({ variable: "--font-sans", subsets: ["arabic"], preload: false });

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
  const font = lang === "ar" ? arabicSans : latinSans;

  return (
    <html lang={lang} dir={dir} className={`${font.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <DirectionProvider direction={dir}>{children}</DirectionProvider>
      </body>
    </html>
  );
}
