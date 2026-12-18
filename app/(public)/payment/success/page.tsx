import type { Metadata } from "next";

import { PaymentResultView } from "@/components/payment/payment-result-view";

export const metadata: Metadata = {
  title: "Payment Successful",
  robots: { index: false, follow: false },
};

export default function PaymentSuccessPage() {
  return <PaymentResultView variant="success" />;
}
