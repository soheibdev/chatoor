import { Suspense } from "react";
import CompleteProfileView from "@/components/auth/CompleteProfileView";

export default function CompleteProfilePage() {
  return (
    <Suspense>
      <CompleteProfileView />
    </Suspense>
  );
}
