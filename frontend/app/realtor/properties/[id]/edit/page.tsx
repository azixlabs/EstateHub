"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { Eye } from "lucide-react";
import { PageTitle } from "@/components/dashboard/shell";
import { PropertyForm } from "@/components/dashboard/property-form";
import { ForbiddenView } from "@/components/shared/forbidden-view";
import { ErrorState } from "@/components/shared/states";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/misc";
import { errorMessage, errorStatus } from "@/lib/api";
import { propertyService } from "@/services";

export default function EditPropertyPage() {
  const { id } = useParams<{ id: string }>();
  const { data, isLoading, error, refetch } = useQuery({ queryKey: ["property", Number(id), "edit"], queryFn: () => propertyService.get(Number(id)), gcTime: 0 });

  if (isLoading) return <Skeleton className="h-[600px] rounded-md" />;
  if (error) return <ErrorState message={errorMessage(error)} onRetry={errorStatus(error) === 404 ? undefined : () => refetch()} />;
  if (!data) return null;
  if (!data.can_manage) return <ForbiddenView />;

  return (
    <>
      <PageTitle
        title="Редактирование объявления"
        description={`#${data.id} · ${data.title}`}
        action={
          <Button asChild variant="outline">
            <Link href={`/properties/${data.id}`}>
              <Eye /> Предпросмотр
            </Link>
          </Button>
        }
      />
      <PropertyForm property={data} />
    </>
  );
}
