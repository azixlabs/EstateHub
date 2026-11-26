import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  images: {
    // Изображения оптимизируются собственным загрузчиком (lib/image-loader.ts):
    // Unsplash отдаёт нужный размер по параметру w, локальные загрузки — как есть.
    loader: "custom",
    loaderFile: "./lib/image-loader.ts",
  },
  async redirects() {
    return [
      { source: "/buy", destination: "/catalog?deal=sale", permanent: false },
      { source: "/rent", destination: "/catalog?deal=rent", permanent: false },
    ];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "DENY" },
        ],
      },
    ];
  },
};

export default nextConfig;
