"use client";

import { Card, CardHeader } from "@/components/ui/card";
import { RevealMask } from "@/components/motion/RevealMask";

export function ReservationsListSkeleton({ count = 2 }: { count?: number }) {
  return (
    <RevealMask className="grid gap-4">
      {Array.from({ length: count }).map((_, i) => (
        <Card key={i} className="overflow-hidden">
          <CardHeader className="space-y-3">
            <div className="h-5 w-48 animate-pulse rounded-md bg-muted" />
            <div className="h-4 w-64 animate-pulse rounded-md bg-muted" />
            <div className="h-4 w-40 animate-pulse rounded-md bg-muted" />
          </CardHeader>
        </Card>
      ))}
    </RevealMask>
  );
}