import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = "https://itzuu.vercel.app";
  const publicRoutes = [
    { path: "/", priority: 1.0 },
    { path: "/about", priority: 0.8 },
    { path: "/support", priority: 0.8 },
  ];

  return publicRoutes.map((route) => ({
    url: `${baseUrl}${route.path}`,
    changeFrequency: "weekly" as const,
    priority: route.priority,
  }));
}
