"use client";

import { Loader2 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { IconCrossfade } from "@/components/motion/IconCrossfade";
import { AuthFormShell } from "@/components/auth/AuthFormShell";

type AuthSessionPlaceholderProps = {
  mode: "loading" | "redirecting";
};

export function AuthSessionPlaceholder({ mode }: AuthSessionPlaceholderProps) {
  const label = mode === "redirecting" ? "Taking you to your account…" : "Loading…";
  return (
    <AuthFormShell>
      <Card className="w-full">
        <CardContent className="flex items-center justify-center gap-2 py-10 text-center text-sm text-muted-foreground">
          <IconCrossfade iconKey={mode}>
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
          </IconCrossfade>
          <span>{label}</span>
        </CardContent>
      </Card>
    </AuthFormShell>
  );
}