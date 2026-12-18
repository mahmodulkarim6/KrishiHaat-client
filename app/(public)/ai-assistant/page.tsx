import type { Metadata } from "next";

import { AiAssistantView } from "@/components/ai/ai-assistant-view";

export const metadata: Metadata = {
  title: "AI Harvest Assistant",
  description:
    "Chat with Moju, KrishiHaat's AI Harvest Assistant powered by Google Gemini. Get live batch recommendations in English or Bangla.",
};

export default function AiAssistantPage() {
  return <AiAssistantView />;
}
