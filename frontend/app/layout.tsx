import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Providers } from "@/components/providers";
import { SITE_URL } from "@/lib/utils";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "EstateHub — недвижимость в Бишкеке",
    template: "%s · EstateHub",
  },
  description: "Квартиры, дома и коммерческая недвижимость в лучших районах Бишкека. Каталог объектов, риелторы и запись на просмотр онлайн.",
  openGraph: {
    type: "website",
    locale: "ru_RU",
    siteName: "EstateHub",
  },
  icons: { icon: "/icon.svg" },
};

export const viewport: Viewport = {
  themeColor: "#172D26",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru">
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
