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
    <form action={submit} className="flex flex-col gap-3">
      <label htmlFor="spark" className="text-lg font-medium">
        {strings.sparkLabel}
      </label>
      <p id="spark-hint" className="text-sm text-muted-foreground">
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
        className="text-base md:text-base"
      />
      <Button type="submit" size="lg" className="h-11 self-start px-6">
        {strings.start}
      </Button>
    </form>
  );
}
