"use client";

import * as React from "react";
import Link from "next/link";
import { Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { Loader2 } from "lucide-react";
import { GoogleAuthButton } from "@/components/auth/GoogleAuthButton";
import { AuthErrorBanner } from "@/components/auth/AuthErrorBanner";
import { AuthFormShell } from "@/components/auth/AuthFormShell";
import { AuthSessionPlaceholder } from "@/components/auth/AuthSessionPlaceholder";
import { IconCrossfade } from "@/components/motion/IconCrossfade";
import { PulseSuccess } from "@/components/motion/PulseSuccess";
import { sanitizeRedirectPath } from "@/lib/auth/config";

async function fetchLoginDestination(redirectTo: string): Promise<string> {
  try {
    const res = await fetch(`/api/auth/resolve-redirect?redirectTo=${encodeURIComponent(redirectTo)}`, {
      cache: "no-store",
    });
    const data = (await res.json()) as { destination?: string };
    return data.destination ?? redirectTo;
  } catch {
    return redirectTo;
  }
}

const loginSchema = z.object({
  email: z.string().email("Enter a valid email."),
  password: z.string().min(6, "Password must be at least 6 characters."),
});

type LoginValues = z.infer<typeof loginSchema>;

function authLink(path: string, redirectTo: string): string {
  if (redirectTo === "/") return path;
  return `${path}?redirectTo=${encodeURIComponent(redirectTo)}`;
}

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const redirectTo = sanitizeRedirectPath(params.get("redirectTo"));
  const callbackError = params.get("error");

  const [formError, setFormError] = React.useState<string | null>(null);
  const [isSubmitting, startTransition] = React.useTransition();
  const [signInSuccess, setSignInSuccess] = React.useState(false);
  const [authState, setAuthState] = React.useState<"checking" | "guest" | "redirecting">("checking");

  React.useEffect(() => {
    const supabase = createSupabaseBrowserClient();
    void supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (session?.user) {
        setAuthState("redirecting");
        const destination = await fetchLoginDestination(redirectTo);
        router.replace(destination);
      } else {
        setAuthState("guest");
      }
    });
  }, [router, redirectTo]);

  const form = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
    mode: "onSubmit",
  });

  async function onSubmit(values: LoginValues) {
    setFormError(null);
    const supabase = createSupabaseBrowserClient();
    const { error } = await supabase.auth.signInWithPassword(values);
    if (error) {
      setFormError(error.message);
      return;
    }
    setSignInSuccess(true);
    setAuthState("redirecting");
    const destination = await fetchLoginDestination(redirectTo);
    router.replace(destination);
    router.refresh();
  }

  if (authState !== "guest") {
    return (
      <AuthSessionPlaceholder mode={authState === "redirecting" ? "redirecting" : "loading"} />
    );
  }

  return (
    <AuthFormShell>
      <Card className="w-full">
        <CardHeader>
          <CardTitle>Log in</CardTitle>
          <CardDescription>Welcome back to AfriTable.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-5">
          <AuthErrorBanner errorCode={callbackError} message={formError} />

          <GoogleAuthButton redirectTo={redirectTo} onError={setFormError} disabled={isSubmitting} />

          <div className="flex items-center gap-3">
            <Separator className="flex-1" />
            <span className="text-xs text-muted-foreground">or</span>
            <Separator className="flex-1" />
          </div>

          <Form {...form}>
            <form
              className="grid gap-4"
              onSubmit={form.handleSubmit((v) => startTransition(() => void onSubmit(v)))}
            >
              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Email</FormLabel>
                    <FormControl>
                      <Input id="login-email" placeholder="you@example.com" type="email" autoComplete="email" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="password"
                render={({ field }) => (
                  <FormItem>
                    <div className="flex items-center justify-between gap-2">
                      <FormLabel>Password</FormLabel>
                      <Link
                        href="/forgot-password"
                        className="text-xs font-medium text-primary underline-offset-4 hover:underline"
                      >
                        Forgot password?
                      </Link>
                    </div>
                    <FormControl>
                      <Input id="login-password" type="password" autoComplete="current-password" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <PulseSuccess
                success={signInSuccess}
                onPulsed={() => setSignInSuccess(false)}
                className="w-full"
              >
                <Button
                  type="submit"
                  disabled={isSubmitting}
                  className="min-h-[var(--motion-touch-min)] w-full"
                >
                  {isSubmitting ? (
                    <span className="inline-flex items-center gap-2">
                      <IconCrossfade iconKey="loading">
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                      </IconCrossfade>
                      Signing in…
                    </span>
                  ) : (
                    "Sign in"
                  )}
                </Button>
              </PulseSuccess>
            </form>
          </Form>

          <p className="text-sm text-muted-foreground">
            Don&apos;t have an account?{" "}
            <Link className="font-medium underline underline-offset-4" href={authLink("/signup", redirectTo)}>
              Sign up
            </Link>
          </p>
        </CardContent>
      </Card>
    </AuthFormShell>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto flex min-h-screen max-w-md items-center justify-center px-6 py-16 text-sm text-muted-foreground">
          Loading…
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
