import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthLayout, LoginForm } from "@/components/forms/auth-forms";

export const metadata: Metadata = { title: "Вход" };

export default function LoginPage() {
  return (
    <AuthLayout title="С возвращением" subtitle="Войдите, чтобы управлять избранным, заявками и личным кабинетом.">
      <Suspense>
        <LoginForm />
      </Suspense>
    </AuthLayout>
  );
}
