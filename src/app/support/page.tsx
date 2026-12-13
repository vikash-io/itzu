import type { Metadata } from "next";
import { SupportClient } from "@/components/pages/SupportClient";

export const metadata: Metadata = {
  title: "Support",
  description:
    "FAQs, setup help and support for GOOFY.",
};

export default function SupportPage() {
  return <SupportClient />;
}
