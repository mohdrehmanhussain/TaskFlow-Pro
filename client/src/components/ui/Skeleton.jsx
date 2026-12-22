export const Skeleton = ({ className = '' }) => (
  <div className={`rounded-xl skeleton-shimmer ${className}`} />
);

export const DashboardSkeleton = () => (
  <div className="space-y-6">
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
      {[1, 2, 3, 4].map((i) => (
        <div key={i} className="glass-panel rounded-2xl p-5 space-y-3">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-9 w-20" />
          <Skeleton className="h-3 w-32" />
        </div>
      ))}
    </div>
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
      <div className="lg:col-span-2 glass-panel rounded-2xl p-5">
        <Skeleton className="h-5 w-44 mb-4" />
        <Skeleton className="h-64 w-full" />
      </div>
      <div className="glass-panel rounded-2xl p-5">
        <Skeleton className="h-5 w-36 mb-4" />
        <Skeleton className="h-64 w-full" />
      </div>
    </div>
  </div>
);

export const BoardSkeleton = () => (
  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
    {[1, 2, 3, 4].map((col) => (
      <div key={col} className="glass-panel rounded-2xl p-4 space-y-3">
        <Skeleton className="h-6 w-32" />
        <Skeleton className="h-28 w-full" />
        <Skeleton className="h-24 w-full" />
      </div>
    ))}
  </div>
);
