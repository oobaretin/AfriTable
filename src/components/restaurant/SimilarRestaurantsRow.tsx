"use client";

import Link from "next/link";
import { RestaurantCard, type RestaurantCardRestaurant } from "@/components/restaurant/RestaurantCard";
import { StageFocus } from "@/components/motion/StageFocus";
import { RevealMask } from "@/components/motion/RevealMask";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

type SimilarRestaurantsRowProps = {
  restaurants: RestaurantCardRestaurant[];
};

export function SimilarRestaurantsRow({ restaurants }: SimilarRestaurantsRowProps) {
  return (
    <section className="mt-10 w-full overflow-hidden">
      <RevealMask className="mb-6 flex items-end justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold tracking-tight">You might also like</h2>
          <p className="mt-2 text-muted-foreground">Similar cuisine picks, curated for you.</p>
        </div>
        <Button asChild variant="outline" className="min-h-[var(--motion-touch-min)] shrink-0">
          <Link href="/restaurants">Browse all</Link>
        </Button>
      </RevealMask>

      <div className="relative w-full overflow-hidden">
        <StageFocus className="flex snap-x snap-mandatory gap-4 overflow-x-auto pb-4 scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {restaurants.length ? (
            restaurants.map((r, index) => (
              <StageFocus.Item
                key={r.id}
                className="w-[280px] shrink-0 snap-start md:w-[300px]"
              >
                <RestaurantCard
                  restaurant={r}
                  href={`/restaurants/${encodeURIComponent(r.slug || r.id)}`}
                  index={index}
                  morphCover={false}
                />
              </StageFocus.Item>
            ))
          ) : (
            <Card className="w-full shrink-0">
              <CardHeader>
                <CardTitle className="text-base">More recommendations coming soon</CardTitle>
                <CardDescription>
                  As we onboard more restaurants, we&apos;ll show great matches here.
                </CardDescription>
              </CardHeader>
            </Card>
          )}
        </StageFocus>
      </div>
    </section>
  );
}