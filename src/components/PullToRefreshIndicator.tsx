interface Props {
  pullDistance: number;
  isRefreshing: boolean;
  threshold?: number;
}

const PullToRefreshIndicator = ({ pullDistance, isRefreshing, threshold = 80 }: Props) => {
  if (pullDistance <= 0 && !isRefreshing) return null;
  const height = isRefreshing ? 48 : pullDistance;
  return (
    <div className="flex justify-center pt-2 transition-all" style={{ height }}>
      <div
        className={`w-8 h-8 rounded-full border-2 border-accent flex items-center justify-center transition-transform ${
          isRefreshing ? 'animate-spin' : ''
        }`}
        style={{
          transform: `rotate(${pullDistance * 3}deg)`,
          opacity: Math.min(Math.max(pullDistance / threshold, isRefreshing ? 1 : 0), 1),
        }}
      >
        <span className="text-xs">↻</span>
      </div>
    </div>
  );
};

export default PullToRefreshIndicator;
