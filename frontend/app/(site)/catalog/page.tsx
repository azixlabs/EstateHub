import type { Metadata } from "next";
import { Suspense } from "react";
import { CatalogView } from "@/components/catalog/catalog-view";

export const metadata: Metadata = {
  title: "Каталог недвижимости",
  description: "Квартиры, дома, офисы и участки в Бишкеке: фильтры, карта, сортировка по цене и площади.",
};

export default function CatalogPage() {
  return (
    <Suspense>
      <CatalogView />
    </Suspense>
  );
}
