import LegalPage from "@/components/LegalPage";
import { HTML } from "@/content/legal/regulamin";

export const metadata = { title: "Regulamin" };

export default function Page() {
  return <LegalPage title="Regulamin" updated="1 grudnia 2026" html={HTML} pdf="/dokumenty/regulamin-2realsimracing.pdf" />;
}
