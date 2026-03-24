"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { AuthForm } from "@/components/auth/AuthForm";
import { useSession } from "next-auth/react";

export default function SignupPage() {
  const { status } = useSession();
  const isAuthenticated = status === "authenticated";
  const isBootstrapping = status === "loading";
  const router = useRouter();

  useEffect(() => {
    if (!isBootstrapping && isAuthenticated) {
      router.replace("/analyze");
    }
  }, [isAuthenticated, isBootstrapping, router]);

  return (
    <section className="flex min-h-[calc(100vh-4rem)] items-center justify-center px-4 py-10">
      <AuthForm mode="signup" />
    </section>
  );
}
