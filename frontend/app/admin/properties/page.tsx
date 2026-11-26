"use client";

import { PageTitle } from "@/components/dashboard/shell";
import { PropertiesTable } from "@/components/dashboard/properties-table";

export default function AdminPropertiesPage() {
  return (
    <>
      <PageTitle title="Объекты недвижимости" description="Все объявления платформы: статусы, рекомендации, удаление" />
      <PropertiesTable mode="admin" />
    </>
  );
}
