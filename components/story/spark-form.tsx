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
    <form action={submit} className="flex flex-col gap-4">
      <label htmlFor="spark" className="text-xl font-bold">
        {strings.sparkLabel}
      </label>
      <p id="spark-hint" className="text-base text-muted-foreground">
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
        className="rounded-xl bg-card/70 p-4 text-lg leading-relaxed backdrop-blur-sm focus-visible:border-mood md:text-lg"
      />
      <Button type="submit" size="lg" className="h-12 self-start rounded-full px-8 text-lg font-bold shadow-[0_0_32px_-6px_var(--mood)] hover:bg-primary hover:shadow-[0_0_40px_-2px_var(--mood)]">
        {strings.start}
      </Button>

      {/* One tap to a first scene: an empty box is where a new visitor gives up. */}
      <div role="group" aria-labelledby="seeds-label" className="flex flex-col gap-3 pt-8">
        <p id="seeds-label" className="text-base text-muted-foreground">
          {strings.seedsLabel}
        </p>
        {strings.seeds.map((seed) => (
          <Button
            key={seed}
            type="button"
            variant="ghost"
            className="h-auto min-h-12 justify-start whitespace-normal px-4 py-4 text-start text-base font-medium rounded-xl border border-border bg-card/70 transition-all duration-200 hover:-translate-y-0.5 hover:border-mood hover:bg-card hover:shadow-[0_0_24px_-6px_var(--mood)] motion-reduce:hover:translate-y-0"
            onClick={() => onStart(seed)}
          >
            {seed}
          </Button>
        ))}
      </div>
    </form>
  );
}
