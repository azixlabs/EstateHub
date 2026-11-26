import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthLayout, RegisterForm } from "@/components/forms/auth-forms";

export const metadata: Metadata = { title: "Регистрация" };

export default function RegisterPage() {
  return (
    <AuthLayout title="Создайте аккаунт" subtitle="Сохраняйте объекты в избранное и записывайтесь на просмотры онлайн.">
      <Suspense>
        <RegisterForm />
      </Suspense>
    </AuthLayout>
  );
}
