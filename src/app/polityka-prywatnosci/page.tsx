import LegalPage from "@/components/LegalPage";
import { HTML } from "@/content/legal/polityka";

export const metadata = { title: "Polityka prywatności" };

export default function Page() {
  return <LegalPage title="Polityka prywatności i cookies" updated="1 grudnia 2026" html={HTML} />;
}
