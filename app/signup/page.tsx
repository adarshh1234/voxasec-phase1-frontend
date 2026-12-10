"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, ShieldPlus } from "lucide-react";
import { Logo } from "@/components/layout/Logo";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { SignupSchema, type SignupInput } from "@/lib/schemas/auth";
import { signup } from "@/lib/api/client";
import { useAppStore } from "@/store/useAppStore";

export default function SignupPage() {
  const router = useRouter();
  const setSession = useAppStore((s) => s.setSession);
  const [serverError, setServerError] = React.useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SignupInput>({
    resolver: zodResolver(SignupSchema),
    defaultValues: {
      name: "",
      organization: "",
      email: "",
      password: "",
    },
  });

  const onSubmit = async (data: SignupInput) => {
    setServerError(null);
    try {
      const session = await signup(data);
      setSession(session.user, session.organizations);
      router.push("/console/analyzer");
    } catch (err) {
      setServerError(err instanceof Error ? err.message : "Unable to create account.");
    }
  };

  return (
    <div className="voxasec-hero-glow flex min-h-screen flex-col items-center justify-center bg-[#0A0A0A] px-4 py-12">
      <div className="mb-8">
        <Logo href="/" />
      </div>

      <Card className="w-full max-w-md">
        <CardHeader>
          <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-[#FF8A80]">
            <ShieldPlus className="h-3.5 w-3.5 text-[#F43F3A]" />
            Workspace Provisioning
          </div>
          <CardTitle className="text-xl">Create your VOXASEC Account</CardTitle>
          <CardDescription>
            Start inspecting AI-generated code in a zero-trust sandbox.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
            <div>
              <label htmlFor="name" className="mb-1.5 block text-xs font-medium text-[#A1A1AA]">
                Full Name
              </label>
              <Input id="name" placeholder="Jordan Vance" {...register("name")} />
              {errors.name && (
                <p className="mt-1 text-xs text-[#F43F3A]">{errors.name.message}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="organization"
                className="mb-1.5 block text-xs font-medium text-[#A1A1AA]"
              >
                Organization
              </label>
              <Input id="organization" placeholder="Acme Security" {...register("organization")} />
              {errors.organization && (
                <p className="mt-1 text-xs text-[#F43F3A]">{errors.organization.message}</p>
              )}
            </div>

            <div>
              <label htmlFor="email" className="mb-1.5 block text-xs font-medium text-[#A1A1AA]">
                Work Email
              </label>
              <Input id="email" type="email" placeholder="you@company.com" {...register("email")} />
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
                placeholder="At least 8 characters"
                {...register("password")}
              />
              {errors.password && (
                <p className="mt-1 text-xs text-[#F43F3A]">{errors.password.message}</p>
              )}
            </div>

            {serverError && (
              <div className="rounded-lg border border-[#F43F3A]/40 bg-[#F43F3A]/10 px-3 py-2 text-xs text-[#FF8A80]">
                {serverError}
              </div>
            )}

            <Button type="submit" className="w-full" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
              Create Workspace
            </Button>
          </form>

          <p className="mt-5 text-center text-xs text-[#71717A]">
            Already have an account?{" "}
            <Link href="/login" className="text-white underline hover:text-[#FF8A80]">
              Sign in
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
