"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { MenuIcon, MusicIcon, XIcon } from "lucide-react";
import type { Dictionary, Locale } from "@/app/[lang]/dictionaries";
import { Button } from "@/components/ui/button";
import { Sheet, SheetClose, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";

type NavMenuProps = {
  language: Locale;
  strings: Dictionary["story"];
  /** The other language's name, written in that language. */
  switchLanguage: string;
  /** Only while a story is open. */
  onNewStory?: () => void;
  /** Only when the Keep button under the story would show too. */
  onKeep?: () => void;
  /** Only while a story is open: the home screen has no music. */
  music?: { on: boolean; toggle: () => void };
};

const ITEM =
  "flex min-h-12 w-full items-center rounded-xl px-4 py-2 text-start font-serif text-2xl font-light text-foreground transition-colors hover:bg-foreground/10";

// The glass pill at the top, and the drawer it opens from the reading side: left in English, right in Arabic.
export function NavMenu({ language, strings, switchLanguage, onNewStory, onKeep, music }: NavMenuProps) {
  const [open, setOpen] = useState(false);
  // Runs once the drawer has finished closing: printing while it is open would print the drawer, and the confirm would sit on it.
  const afterClose = useRef<(() => void) | null>(null);
  const otherLang = language === "ar" ? "en" : "ar";

  function closeThen(action: () => void) {
    afterClose.current = action;
    setOpen(false);
  }

  function onOpenChangeComplete(isOpen: boolean) {
    if (isOpen) return;
    afterClose.current?.();
    afterClose.current = null;
  }

  return (
    // start-4: the pill sits on the reading side (left in English, right in Arabic), next to where its drawer opens.
    <nav className="liquid-glass fixed start-4 top-4 z-50 flex w-fit items-center gap-2 rounded-full bg-background/35 py-1 ps-5 pe-1 backdrop-blur-md sm:start-6 sm:top-6 print:hidden">
      {/* The spark: a point of light in the colour of the story's mood. */}
      <span
        aria-hidden="true"
        className="size-2.5 rounded-full bg-mood shadow-[0_0_16px_4px_var(--mood)] motion-safe:animate-[glow-pulse_4s_ease-in-out_infinite]"
      />
      {music && (
        <Button
          variant="ghost"
          aria-pressed={music.on}
          title={strings.music}
          onClick={music.toggle}
          className="size-11 rounded-full text-foreground/55 hover:bg-foreground/10 hover:text-foreground aria-pressed:bg-foreground/15 aria-pressed:text-foreground"
        >
          <MusicIcon aria-hidden="true" />
          <span className="sr-only">{strings.music}</span>
        </Button>
      )}
      <Sheet open={open} onOpenChange={setOpen} onOpenChangeComplete={onOpenChangeComplete}>
        <SheetTrigger
          render={
            <Button
              variant="ghost"
              className="h-11 gap-2 rounded-full px-4 text-sm font-medium text-foreground/85 hover:bg-foreground/10 hover:text-foreground ltr:text-xs ltr:tracking-[0.2em] ltr:uppercase"
            />
          }
        >
          <MenuIcon aria-hidden="true" />
          {strings.menu}
        </SheetTrigger>
        <SheetContent
          side={language === "ar" ? "right" : "left"}
          showCloseButton={false}
          // The generated sheet slides a right-side drawer the wrong way in RTL; these make it come in from the edge.
          className="gap-6 bg-background/90 p-6 pt-8 backdrop-blur-xl print:hidden rtl:data-[side=right]:data-starting-style:translate-x-[2.5rem] rtl:data-[side=right]:data-ending-style:translate-x-[2.5rem]"
        >
          <SheetTitle className="text-sm font-medium text-foreground/70 ltr:text-xs ltr:tracking-[0.35em] ltr:uppercase">
            {strings.menu}
          </SheetTitle>
          <SheetClose
            render={<Button variant="ghost" className="absolute end-3 top-3 size-11 rounded-full hover:bg-foreground/10" />}
          >
            <XIcon aria-hidden="true" />
            <span className="sr-only">{strings.closeMenu}</span>
          </SheetClose>

          {(onNewStory || onKeep) && (
            <ul className="flex flex-col gap-1">
              {onNewStory && (
                <li>
                  <button type="button" className={ITEM} onClick={() => closeThen(onNewStory)}>
                    {strings.newStory}
                  </button>
                </li>
              )}
              {onKeep && (
                <li>
                  <button type="button" className={ITEM} title={strings.keepHint} onClick={() => closeThen(onKeep)}>
                    {strings.keep}
                  </button>
                </li>
              )}
            </ul>
          )}

          <div className="mt-auto border-t border-border pt-4">
            <Link href={`/${otherLang}`} lang={otherLang} className={ITEM}>
              {switchLanguage}
            </Link>
          </div>
        </SheetContent>
      </Sheet>
    </nav>
  );
}
