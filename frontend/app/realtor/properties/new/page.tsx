"use client";

import { PageTitle } from "@/components/dashboard/shell";
import { PropertyForm } from "@/components/dashboard/property-form";

export default function NewPropertyPage() {
  return (
    <>
      <PageTitle title="Новое объявление" description="Заполните информацию об объекте и добавьте фотографии" />
      <PropertyForm />
    </>
  );
}
