"use client";

import { LookupManager } from "@/components/dashboard/lookup-manager";
import { PageTitle } from "@/components/dashboard/shell";

export default function CategoriesPage() {
  return (
    <>
      <PageTitle title="Категории недвижимости" description="Типы объектов, доступные в каталоге и формах риелторов" />
      <LookupManager entity="type" title="Категории" />
    </>
  );
}
