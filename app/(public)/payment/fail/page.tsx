import type { Metadata } from "next";

import { PaymentResultView } from "@/components/payment/payment-result-view";

export const metadata: Metadata = {
  title: "Payment Failed",
  robots: { index: false, follow: false },
};

export default function PaymentFailPage() {
  return <PaymentResultView variant="fail" />;
}
