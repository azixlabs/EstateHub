import type { Metadata } from "next";
import { PropertyDetailView } from "@/components/property/property-detail-view";
import { API_URL, resolveImage } from "@/lib/utils";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  try {
    // метаданные берутся из публичного списка, чтобы не учитывать серверный запрос как просмотр объекта
    const list = await fetch(`${API_URL}/properties/by-ids?ids=${encodeURIComponent(id)}`, { next: { revalidate: 60 } });
    if (!list.ok) return { title: "Объект недвижимости" };
    const json = await list.json();
    const p = json.data?.[0];
    if (!p) return { title: "Объект не найден" };
    return {
      title: p.title,
      description: `${p.type.name}, ${p.district.name}. ${p.address}. Площадь ${p.area_total} м².`,
      openGraph: { title: p.title, images: p.cover_url ? [resolveImage(p.cover_url)!] : [] },
    };
  } catch {
    return { title: "Объект недвижимости" };
  }
}

export default async function PropertyPage({ params }: Props) {
  const { id } = await params;
  return <PropertyDetailView id={Number(id)} />;
}
