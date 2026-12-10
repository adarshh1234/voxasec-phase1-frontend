"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Lock, RefreshCw, Zap } from "lucide-react";
import { Logo } from "@/components/layout/Logo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { LoginSchema, type LoginInput } from "@/lib/schemas/auth";
import { IS_DEV_AUTH_BYPASS, devLogin, login } from "@/lib/api/client";
import { useAppStore } from "@/store/useAppStore";

export default function LoginPage() {
  const router = useRouter();
  const setSession = useAppStore((s) => s.setSession);
  const [serverError, setServerError] = React.useState<string | null>(null);
  const [devLoading, setDevLoading] = React.useState(false);

  const {
    register,
    handleSubmit,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm<LoginInput>({
    resolver: IS_DEV_AUTH_BYPASS ? undefined : zodResolver(LoginSchema),
    defaultValues: {
      email: IS_DEV_AUTH_BYPASS ? "dev@voxasec.local" : "alex.mercer@voxasec.dev",
      password: IS_DEV_AUTH_BYPASS ? "devpass" : "",
    },
  });

  const onSubmit = async (data: LoginInput) => {
    setServerError(null);
    try {
      const session = await login(data);
      setSession(session.user, session.organizations);
      router.push(IS_DEV_AUTH_BYPASS ? "/console/dashboard" : "/console/analyzer");
    } catch (err) {
      setServerError(err instanceof Error ? err.message : "Unable to sign in.");
    }
  };

  const handleDevSkip = async () => {
    setServerError(null);
    setDevLoading(true);
    try {
      const session = await devLogin();
      setSession(session.user, session.organizations);
      router.push("/console/dashboard");
    } catch (err) {
      setServerError(err instanceof Error ? err.message : "Dev login failed.");
    } finally {
      setDevLoading(false);
    }
  };

  return (
    <div className="voxasec-hero-glow flex min-h-screen flex-col items-center justify-center bg-[#0A0A0A] px-4 py-12">
      <div className="mb-8">
        <Logo href="/" />
      </div>

      <Card className="w-full max-w-md">
        <CardHeader>
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-[#FF8A80]">
              <Lock className="h-3.5 w-3.5 text-[#F43F3A]" />
              Zero-Trust Session
            </div>
            {IS_DEV_AUTH_BYPASS && <Badge variant="accent">DEV AUTH</Badge>}
          </div>
          <CardTitle className="text-xl">Sign in to VOXASEC Console</CardTitle>
          <CardDescription>
            Access the AI Code Analyzer, scan history, and security telemetry.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {IS_DEV_AUTH_BYPASS && (
            <div className="mb-5 space-y-2 rounded-xl border border-[#F43F3A]/35 bg-[#F43F3A]/10 p-3.5">
              <p className="text-xs text-[#FF8A80]">
                Dev auth bypass is enabled locally. Skip password login or submit any values:
              </p>
              <Button
                type="button"
                variant="secondary"
                className="w-full"
                disabled={devLoading}
                onClick={() => void handleDevSkip()}
              >
                {devLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Zap className="h-4 w-4 text-[#F43F3A]" />
                )}
                Continue as Dev (skip login)
              </Button>
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
            <div>
              <label htmlFor="email" className="mb-1.5 block text-xs font-medium text-[#A1A1AA]">
                Work Email
              </label>
              <Input id="email" type="email" autoComplete="email" {...register("email")} />
              {errors.email && (
                <p className="mt-1 text-xs text-[#F43F3A]">{errors.email.message}</p>
              )}
            </div>

            <div>
              <label htmlFor="password" className="mb-1.5 block text-xs font-medium text-[#A1A1AA]">
                Password
              </label>
              <Input
                id="password"
                type="password"
                autoComplete="current-password"
                {...register("password")}
              />
              {errors.password && (
                <p className="mt-1 text-xs text-[#F43F3A]">{errors.password.message}</p>
              )}
            </div>

            {serverError && (
              <div className="flex items-center justify-between gap-2 rounded-lg border border-[#F43F3A]/40 bg-[#F43F3A]/10 px-3 py-2 text-xs text-[#FF8A80]">
                <span>{serverError}</span>
                <button
                  type="button"
                  onClick={() => void onSubmit(getValues())}
                  className="inline-flex shrink-0 items-center gap-1 underline hover:text-white cursor-pointer"
                >
                  <RefreshCw className="h-3 w-3" />
                  Retry
                </button>
              </div>
            )}

            <Button type="submit" className="w-full" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
              Sign In to Console
            </Button>
          </form>

          <p className="mt-5 text-center text-xs text-[#71717A]">
            Need a workspace?{" "}
            <Link href="/signup" className="text-white underline hover:text-[#FF8A80]">
              Create an account
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
