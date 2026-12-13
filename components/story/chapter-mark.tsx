type ChapterMarkProps = {
  label: string;
  number: number;
  /** 0 to 1: how far through the story this scene is. Only the scene being read shows it. */
  progress?: number;
};

// Letter-spacing and capitals are Latin habits; they break Arabic's joined letters, so they apply to ltr only.
export function ChapterMark({ label, number, progress }: ChapterMarkProps) {
  return (
    <div className="flex flex-col gap-3">
      <h2 className="text-sm font-medium text-foreground/80 ltr:text-xs ltr:tracking-[0.35em] ltr:uppercase">
        {label} {number}
      </h2>
      {progress !== undefined && (
        <div aria-hidden="true" className="h-0.5 overflow-hidden rounded-full bg-foreground/15 print:hidden">
          <div
            className="h-full rounded-full bg-mood transition-[width] duration-700 ease-out motion-reduce:transition-none"
            style={{ width: `${Math.min(progress, 1) * 100}%` }}
          />
        </div>
      )}
    </div>
  );
}
