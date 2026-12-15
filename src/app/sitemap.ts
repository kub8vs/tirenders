import type { MetadataRoute } from "next";
import { SIMULATORS } from "@/config/site";

const BASE = "https://2realsimracing.com";

export default function sitemap(): MetadataRoute.Sitemap {
  const pages = ["", "/oferta", "/cennik", "/rezerwacja", "/vouchery", "/galeria", "/o-nas", "/faq", "/jak-dojechac", "/sklep", "/regulamin", "/polityka-prywatnosci"];
  const sims = SIMULATORS.filter((s) => s.status === "ACTIVE").map((s) => `/oferta/${s.id}`);
  return [...pages, ...sims].map((p) => ({ url: `${BASE}${p}`, changeFrequency: "weekly", priority: p === "" ? 1 : p === "/rezerwacja" ? 0.9 : 0.7 }));
}
