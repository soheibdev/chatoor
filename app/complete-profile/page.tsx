import type { Metadata } from "next";
import { Suspense } from "react";
import CompleteProfileView from "@/components/auth/CompleteProfileView";

export const metadata: Metadata = {
  title: "Complete Profile · CHATOOOOOR",
};

export default function CompleteProfilePage() {
  return (
    <Suspense>
      <CompleteProfileView />
    </Suspense>
  );
}
