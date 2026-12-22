import type { Metadata } from "next";
import { HomeView } from "@/components/home/home-view";

export const metadata: Metadata = {
  title: "Home",
  description: "Welcome to StudentOS — your unified academic command center.",
};

export default function HomePage() {
  return <HomeView />;
}
