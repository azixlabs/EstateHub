"use client";

import { PageTitle } from "@/components/dashboard/shell";
import { PasswordForm, ProfileForm } from "@/components/forms/profile-form";

export default function RealtorProfilePage() {
  return (
    <>
      <PageTitle title="Настройки профиля" description="Контактные данные и публичная анкета" />
      <div className="max-w-4xl space-y-6">
        <ProfileForm />
        <PasswordForm />
      </div>
    </>
  );
}
