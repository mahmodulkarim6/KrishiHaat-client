import type { Metadata } from "next";

import { PaymentResultView } from "@/components/payment/payment-result-view";

export const metadata: Metadata = {
  title: "Payment Cancelled",
  robots: { index: false, follow: false },
};

export default function PaymentCancelPage() {
  return <PaymentResultView variant="cancel" />;
}
