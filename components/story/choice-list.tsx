"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { choiceIndexForKey } from "@/lib/story/choice-key";

type ChoiceListProps = { heading: string; choices: string[]; onChoose: (choice: string) => void };

export function ChoiceList({ heading, choices, onChoose }: ChoiceListProps) {
  // Keys 1 to 3 pick a choice. Shortcuts with a modifier (Cmd+1 switches tabs) and typing in a field are left alone.
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.metaKey || event.ctrlKey || event.altKey || event.repeat) return;
      if (event.target instanceof HTMLElement && event.target.closest("input, textarea, select, [contenteditable]")) return;
      const index = choiceIndexForKey(event.key, choices.length);
      if (index !== null) onChoose(choices[index]);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [choices, onChoose]);

  return (
    <div role="group" aria-labelledby="choose-heading" className="flex flex-col gap-3 print:hidden">
      <h3 id="choose-heading" className="font-serif text-2xl font-light text-foreground/90">
        {heading}
      </h3>
      {choices.map((choice, i) => (
        <Button
          key={i}
          variant="ghost"
          aria-keyshortcuts={String(i + 1)}
          className="liquid-glass h-auto min-h-14 justify-start gap-4 rounded-2xl bg-foreground/5 px-5 py-4 text-start text-base font-normal whitespace-normal text-foreground transition-all duration-300 hover:scale-[1.01] hover:bg-foreground/10 hover:shadow-[0_0_30px_-8px_var(--mood)] motion-reduce:hover:scale-100"
          onClick={() => onChoose(choice)}
        >
          {/* The number is also the key that picks it; it lights up under the pointer or focus. */}
          <span
            aria-hidden="true"
            className="flex size-7 shrink-0 items-center justify-center rounded-full border border-foreground/40 text-sm font-medium text-foreground/90 transition-colors group-hover/button:bg-foreground group-hover/button:text-background group-focus-visible/button:bg-foreground group-focus-visible/button:text-background"
          >
            {i + 1}
          </span>
          {choice}
        </Button>
      ))}
    </div>
  );
}
