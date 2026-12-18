import type { Metadata } from "next";

import { HomeView } from "@/components/home-view";

export const metadata: Metadata = {
  title: "KrishiHaat — Pre-order Fresh Harvests Straight from the Farm",
  description:
    "Pre-order this season's harvest from verified Bangladeshi farmer groups. Fresh mangoes, aromatic rice, wild honey, hilsa and more delivered farm to home.",
};

export default function HomePage() {
  return <HomeView />;
}
