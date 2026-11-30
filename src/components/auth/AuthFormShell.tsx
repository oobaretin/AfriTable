"use client";

import { RevealMask } from "@/components/motion/RevealMask";
import { cn } from "@/lib/utils";

/** Centers auth cards with a mask reveal (Step 5 — auth/account). */
export function AuthFormShell({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("auth-shell mx-auto flex min-h-screen max-w-md items-center px-6 py-16", className)}>
      <RevealMask className="w-full">{children}</RevealMask>
    </div>
  );
}