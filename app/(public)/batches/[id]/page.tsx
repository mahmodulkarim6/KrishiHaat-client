import type { Metadata } from "next";

import { BatchDetailView } from "@/components/batches/batch-detail-view";

export const metadata: Metadata = {
  title: "Harvest Batch Details",
  description:
    "View harvest details, live availability, farm information and pre-order your share securely on KrishiHaat.",
};

export default function BatchDetailPage() {
  return <BatchDetailView />;
}
