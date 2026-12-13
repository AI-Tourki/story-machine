"use client";

import type { Dictionary } from "@/app/[lang]/dictionaries";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { LIMITS } from "@/lib/story/request";

type SparkFormProps = {
  strings: Dictionary["story"];
  onStart: (spark: string) => void;
};

export function SparkForm({ strings, onStart }: SparkFormProps) {
  function submit(form: FormData) {
    const spark = String(form.get("spark") ?? "").trim();
    if (spark) onStart(spark);
  }

  return (
    <form
      action={submit}
      // On the moving sky, a darker glass panel keeps the small text readable.
      className="liquid-glass flex flex-col gap-4 rounded-3xl bg-background/55 p-6 backdrop-blur-md motion-safe:animate-[rise-in_0.9s_cubic-bezier(0.22,1,0.36,1)_both] [animation-delay:0.55s] sm:p-8"
    >
      <label htmlFor="spark" className="font-serif text-3xl font-light ltr:tracking-wide">
        {strings.sparkLabel}
      </label>
      <p id="spark-hint" className="text-base text-foreground/80">
        {strings.sparkHint}
      </p>
      <Textarea
        id="spark"
        name="spark"
        required
        rows={3}
        maxLength={LIMITS.spark}
        placeholder={strings.sparkPlaceholder}
        aria-describedby="spark-hint"
        onKeyDown={(event) => {
          // Enter alone adds a line (a spark can be several); Cmd/Ctrl+Enter starts the story.
          if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
            event.preventDefault();
            event.currentTarget.form?.requestSubmit();
          }
        }}
        className="rounded-2xl border-foreground/25 bg-background/40 p-4 text-lg leading-relaxed placeholder:text-foreground/50 focus-visible:border-foreground md:text-lg"
      />
      <Button
        type="submit"
        variant="ghost"
        className="liquid-glass h-14 self-start rounded-[50%] bg-foreground/10 px-10 text-sm font-medium text-foreground transition-all duration-300 hover:scale-[1.03] hover:bg-foreground/15 hover:shadow-[0_0_30px_rgba(255,255,255,0.15)] active:scale-[0.98] motion-reduce:hover:scale-100 ltr:uppercase ltr:tracking-[0.25em]"
      >
        {strings.start}
      </Button>

      {/* One tap to a first scene: an empty box is where a new visitor gives up. */}
      <div role="group" aria-labelledby="seeds-label" className="flex flex-col gap-3 pt-8">
        <p id="seeds-label" className="text-sm text-foreground/75 ltr:text-xs ltr:uppercase ltr:tracking-[0.3em]">
          {strings.seedsLabel}
        </p>
        {strings.seeds.map((seed) => (
          <Button
            key={seed}
            type="button"
            variant="ghost"
            className="liquid-glass h-auto min-h-12 justify-start rounded-2xl bg-foreground/5 px-5 py-4 text-start font-serif text-lg font-light whitespace-normal text-foreground transition-all duration-300 hover:scale-[1.01] hover:bg-foreground/10 hover:shadow-[0_0_30px_rgba(255,255,255,0.12)] motion-reduce:hover:scale-100"
            onClick={() => onStart(seed)}
          >
            {seed}
          </Button>
        ))}
      </div>
    </form>
  );
}
