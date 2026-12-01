import { redirect } from "next/navigation";

// Informacje o cookies są teraz w polityce prywatności (pkt 8).
export default function Page() {
  redirect("/polityka-prywatnosci");
}
