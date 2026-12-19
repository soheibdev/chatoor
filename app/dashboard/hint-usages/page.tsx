import type { Metadata } from "next";
import HintUsagesView from "@/components/admin/HintUsagesView";

export const metadata: Metadata = { title: "Hint Usage · Admin · CHATOOOR" };

export default function HintUsagesPage() {
  return <HintUsagesView />;
}
