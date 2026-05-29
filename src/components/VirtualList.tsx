import { useVirtualizer } from "@tanstack/react-virtual";
import { useRef, ReactNode } from "react";

interface VirtualListProps<T> {
  items: T[];
  estimateSize: number;
  renderItem: (item: T, index: number) => ReactNode;
  overscan?: number;
  className?: string;
  /** Optional fixed pixel height; otherwise fills parent */
  height?: number | string;
  getKey?: (item: T, index: number) => string | number;
}

/**
 * Drop-in virtualized list — only renders visible rows.
 * Use for any list that may exceed ~50 items.
 *
 * Example:
 *   <VirtualList items={listings} estimateSize={140} renderItem={l => <ListingCard l={l}/>} />
 */
export function VirtualList<T>({
  items,
  estimateSize,
  renderItem,
  overscan = 6,
  className = "",
  height = "100%",
  getKey,
}: VirtualListProps<T>) {
  const parentRef = useRef<HTMLDivElement>(null);

  const virtualizer = useVirtualizer({
    count: items.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => estimateSize,
    overscan,
  });

  return (
    <div
      ref={parentRef}
      className={`overflow-auto ${className}`}
      style={{ height, contain: "strict" }}
    >
      <div
        style={{
          height: `${virtualizer.getTotalSize()}px`,
          width: "100%",
          position: "relative",
        }}
      >
        {virtualizer.getVirtualItems().map((vi) => {
          const item = items[vi.index];
          return (
            <div
              key={getKey ? getKey(item, vi.index) : vi.index}
              data-index={vi.index}
              ref={virtualizer.measureElement}
              style={{
                position: "absolute",
                top: 0,
                left: 0,
                width: "100%",
                transform: `translateY(${vi.start}px)`,
              }}
            >
              {renderItem(item, vi.index)}
            </div>
          );
        })}
      </div>
    </div>
  );
}
