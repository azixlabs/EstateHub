"use client";

import Link from "next/link";
import { Plus } from "lucide-react";
import { PageTitle } from "@/components/dashboard/shell";
import { PropertiesTable } from "@/components/dashboard/properties-table";
import { Button } from "@/components/ui/button";

export default function RealtorPropertiesPage() {
  return (
    <>
      <PageTitle
        title="Мои объявления"
        description="Управляйте ценой, статусом и содержимым объявлений"
        action={
          <Button asChild>
            <Link href="/realtor/properties/new">
              <Plus /> Новое объявление
            </Link>
          </Button>
        }
      />
      <PropertiesTable mode="realtor" />
    </>
  );
}
