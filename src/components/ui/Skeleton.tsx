export function MenuCardSkeleton() {
  return (
    <div className="bg-forest border border-forest-border rounded-xl overflow-hidden animate-pulse">
      <div className="aspect-[4/3] bg-forest-tint" />
      <div className="p-6 space-y-3">
        <div className="h-3 w-28 bg-forest-tint rounded" />
        <div className="h-6 w-3/4 bg-forest-tint rounded" />
        <div className="h-4 w-full bg-forest-tint rounded" />
        <div className="h-4 w-2/3 bg-forest-tint rounded" />
        <div className="pt-4 border-t border-forest-border flex items-center justify-between">
          <div className="h-5 w-16 bg-forest-tint rounded" />
          <div className="h-4 w-24 bg-forest-tint rounded" />
        </div>
      </div>
    </div>
  );
}

export function TableRowsSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="divide-y divide-forest-border">
      {Array.from({ length: rows }).map((_, index) => (
        <div
          key={index}
          className="flex items-center justify-between gap-4 px-5 py-4 animate-pulse"
        >
          <div className="flex items-center gap-3.5 min-w-0 flex-1">
            <div className="w-12 h-9 rounded bg-forest-tint shrink-0" />
            <div className="space-y-2 flex-1 max-w-xs">
              <div className="h-4 w-2/3 bg-forest-tint rounded" />
              <div className="h-3 w-1/3 bg-forest-tint rounded" />
            </div>
          </div>
          <div className="h-4 w-16 bg-forest-tint rounded hidden sm:block" />
          <div className="h-4 w-20 bg-forest-tint rounded" />
        </div>
      ))}
    </div>
  );
}
