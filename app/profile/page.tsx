import type { Metadata } from "next";
import ProfileView from "@/components/pages/ProfileView";

export const metadata: Metadata = { title: "Profile & Settings · CHATOOOR" };

export default function ProfilePage() {
  return <ProfileView />;
}
