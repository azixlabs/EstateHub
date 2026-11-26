"use client";

import { LookupManager } from "@/components/dashboard/lookup-manager";
import { PageTitle } from "@/components/dashboard/shell";

export default function DistrictsPage() {
  return (
    <>
      <PageTitle title="Районы города" description="Районы Бишкека для фильтров каталога и объявлений" />
      <LookupManager entity="district" title="Районы" />
    </>
  );
}
