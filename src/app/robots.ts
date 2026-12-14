import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/panel", "/api", "/konto", "/zaplac", "/platnosc", "/rezerwacja/sukces", "/rezerwacja/zarzadzaj", "/vouchery/sukces"] },
    sitemap: "https://2realsimracing.com/sitemap.xml",
  };
}
