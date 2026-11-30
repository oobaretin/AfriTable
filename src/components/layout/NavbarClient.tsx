"use client";

import * as React from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import type { Database } from "@db/database.types";
import { Loader2 } from "lucide-react";
import { NavbarSearch } from "@/components/layout/NavbarSearch";
import { IconCrossfade } from "@/components/motion/IconCrossfade";

type Profile = Database["public"]["Tables"]["profiles"]["Row"];

type NavbarClientProps = {
  user: User | null;
  profile: Profile | null;
};

function initials(name?: string | null) {
  if (!name) return "AT";
  const parts = name.trim().split(/\s+/).slice(0, 2);
  return parts.map((p) => p[0]?.toUpperCase()).join("") || "AT";
}

function displayNameFrom(user: User | null, profile: Profile | null) {
  return profile?.full_name ?? (typeof user?.user_metadata?.name === "string" ? user.user_metadata.name : null) ?? user?.email ?? "Account";
}

export function NavbarClient({ user: serverUser, profile: serverProfile }: NavbarClientProps) {
  const router = useRouter();
  const [user, setUser] = React.useState<User | null>(serverUser);
  const [profile, setProfile] = React.useState<Profile | null>(serverProfile);
  const [signingOut, setSigningOut] = React.useState(false);
  const [sessionResolved, setSessionResolved] = React.useState(Boolean(serverUser));

  React.useEffect(() => {
    setUser(serverUser);
    setProfile(serverProfile);
    if (serverUser) setSessionResolved(true);
  }, [serverUser, serverProfile]);

  React.useEffect(() => {
    const supabase = createSupabaseBrowserClient();

    async function syncProfile(activeUser: User) {
      const { data } = await supabase.from("profiles").select("*").eq("id", activeUser.id).maybeSingle();
      if (data) setProfile(data);
    }

    if (!serverUser) {
      void supabase.auth.getSession().then(({ data: { session } }) => {
        const sessionUser = session?.user ?? null;
        if (sessionUser) {
          setUser(sessionUser);
          void syncProfile(sessionUser);
        }
        setSessionResolved(true);
      });
    }

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      const sessionUser = session?.user ?? null;
      setUser(sessionUser);
      setSessionResolved(true);
      if (sessionUser) void syncProfile(sessionUser);
      else setProfile(null);
      if (event === "SIGNED_IN" || event === "SIGNED_OUT" || event === "USER_UPDATED") {
        router.refresh();
      }
    });

    return () => subscription.unsubscribe();
  }, [router, serverUser]);

  async function handleSignOut() {
    setSigningOut(true);
    try {
      const supabase = createSupabaseBrowserClient();
      await supabase.auth.signOut();
      setUser(null);
      setProfile(null);
      router.refresh();
      router.push("/");
    } finally {
      setSigningOut(false);
    }
  }

  const role = profile?.role ?? "diner";
  const displayName = displayNameFrom(user, profile);
  const isSignedIn = Boolean(user);
  const showAuthLoading = !sessionResolved && !isSignedIn;
  const accountHref = role === "restaurant_owner" ? "/dashboard" : "/reservations";
  const accountLabel = role === "restaurant_owner" ? "Dashboard" : "My Reservations";
  const navLinkClass =
    "inline-flex items-center justify-center rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground pointer-events-auto cursor-pointer";

  return (
    <header className="fixed top-0 w-full border-b bg-white z-[60]">
      <div className="mx-auto flex h-24 max-w-6xl items-center gap-4 px-6 relative z-[60]">
        <div className="flex items-center gap-4 md:gap-6 relative z-50 shrink-0">
          <a href="/" className="flex items-center gap-2 relative z-50 pointer-events-auto cursor-pointer">
            <Image
              src="/logo.png"
              alt="AfriTable"
              width={420}
              height={120}
              priority
              className="h-[86px] w-auto object-contain md:h-[92px]"
            />
            <span className="sr-only">AfriTable</span>
          </a>

          <nav className="hidden items-center gap-4 text-sm md:flex relative z-50">
            <a href="/" className="text-muted-foreground hover:text-foreground transition-colors cursor-pointer px-2 py-1 relative z-50 pointer-events-auto">
              Home
            </a>
            <a href="/restaurants" className="text-muted-foreground hover:text-foreground transition-colors cursor-pointer px-2 py-1 relative z-50 pointer-events-auto">
              Restaurants
            </a>
            <a href="/about" className="text-muted-foreground hover:text-foreground transition-colors cursor-pointer px-2 py-1 relative z-50 pointer-events-auto">
              About
            </a>
          </nav>
        </div>

        <NavbarSearch />

        <div className="flex items-center gap-2 relative z-[60] shrink-0 ml-auto">
          {isSignedIn ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="md:hidden"
              disabled={signingOut}
              onClick={() => void handleSignOut()}
            >
              {signingOut ? "Signing out…" : "Sign out"}
            </Button>
          ) : null}

          <Dialog>
            <DialogTrigger asChild>
              <Button variant="outline" className="md:hidden pointer-events-auto cursor-pointer relative z-50" aria-label="Open menu">
                Menu
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-sm">
              <DialogHeader>
                <DialogTitle>AfriTable</DialogTitle>
              </DialogHeader>
              <div className="grid gap-2">
                <a href="/" className="block px-3 py-2 text-sm hover:bg-accent rounded-md pointer-events-auto cursor-pointer">
                  Home
                </a>
                <a href="/restaurants" className="block px-3 py-2 text-sm hover:bg-accent rounded-md pointer-events-auto cursor-pointer">
                  Restaurants
                </a>
                <a href="/about" className="block px-3 py-2 text-sm hover:bg-accent rounded-md pointer-events-auto cursor-pointer">
                  About
                </a>
                <div className="h-px bg-border my-2" />
                {isSignedIn ? (
                  <>
                    <p className="px-3 py-1 text-xs font-medium uppercase tracking-wide text-muted-foreground">Account</p>
                    <p className="px-3 pb-1 text-sm font-medium">{displayName}</p>
                    <button
                      type="button"
                      onClick={() => void handleSignOut()}
                      disabled={signingOut}
                      className="mx-3 mb-2 rounded-md border border-input bg-background px-3 py-2 text-sm font-medium hover:bg-accent pointer-events-auto cursor-pointer disabled:opacity-50"
                    >
                      {signingOut ? "Signing out…" : "Sign out"}
                    </button>
                    <div className="h-px bg-border my-1" />
                    {role === "restaurant_owner" ? (
                      <a href="/dashboard" className="block px-3 py-2 text-sm hover:bg-accent rounded-md pointer-events-auto cursor-pointer">
                        Dashboard
                      </a>
                    ) : (
                      <a href="/reservations" className="block px-3 py-2 text-sm hover:bg-accent rounded-md pointer-events-auto cursor-pointer">
                        My Reservations
                      </a>
                    )}
                    <a href="/profile" className="block px-3 py-2 text-sm hover:bg-accent rounded-md pointer-events-auto cursor-pointer">
                      Profile
                    </a>
                  </>
                ) : (
                  <>
                    <a href="/login" className="block px-3 py-2 text-sm hover:bg-accent rounded-md pointer-events-auto cursor-pointer">
                      Sign in
                    </a>
                    <a href="/signup" className="block px-3 py-2 text-sm hover:bg-accent rounded-md pointer-events-auto cursor-pointer">
                      Sign up
                    </a>
                  </>
                )}
              </div>
            </DialogContent>
          </Dialog>

          <div className="hidden items-center gap-2 md:flex relative z-[60]">
            {showAuthLoading ? (
              <div
                className="flex min-h-[var(--motion-touch-min)] items-center gap-2 text-sm text-muted-foreground"
                role="status"
                aria-live="polite"
              >
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                <span className="sr-only">Loading account</span>
              </div>
            ) : isSignedIn ? (
              <>
                <a
                  href="/profile"
                  className="inline-flex items-center gap-2 rounded-md border border-input bg-background px-3 py-2 text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground pointer-events-auto cursor-pointer"
                  aria-label="Go to profile"
                >
                  <Avatar className="h-6 w-6">
                    <AvatarFallback className="text-[10px]">{initials(profile?.full_name ?? displayName)}</AvatarFallback>
                  </Avatar>
                  <span className="max-w-[160px] truncate">{displayName}</span>
                </a>
                <a href={accountHref} className={navLinkClass}>
                  {accountLabel}
                </a>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={signingOut}
                  className="min-h-[var(--motion-touch-min)]"
                  onClick={() => void handleSignOut()}
                >
                  {signingOut ? (
                    <span className="inline-flex items-center gap-2">
                      <IconCrossfade iconKey="signing-out">
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                      </IconCrossfade>
                      Signing out…
                    </span>
                  ) : (
                    "Sign out"
                  )}
                </Button>
              </>
            ) : (
              <>
                <a
                  href="/login"
                  className="inline-flex min-h-[var(--motion-touch-min)] items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground pointer-events-auto cursor-pointer relative z-50"
                >
                  Sign in
                </a>
                <a
                  href="/signup"
                  className="inline-flex min-h-[var(--motion-touch-min)] items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 pointer-events-auto cursor-pointer relative z-50"
                >
                  Sign up
                </a>
              </>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
