import { RestaurantCardSkeleton } from "@/components/home/RestaurantCardSkeleton";
import { StageFocus } from "@/components/motion/StageFocus";

const SKELETON_COUNT = 6;

export function RestaurantGridSkeleton() {
  return (
    <div className="mx-auto max-w-6xl px-6 py-12" aria-busy="true" aria-label="Loading restaurants">
      <div className="mb-8 h-6 w-48 animate-pulse rounded bg-white/10" />
      <StageFocus className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: SKELETON_COUNT }).map((_, i) => (
          <StageFocus.Item key={i}>
            <RestaurantCardSkeleton />
          </StageFocus.Item>
        ))}
      </StageFocus>
    </div>
  );
}