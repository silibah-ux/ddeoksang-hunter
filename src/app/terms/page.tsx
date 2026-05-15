import type { Metadata } from "next";
import { TermsContent } from "./content";

export const metadata: Metadata = {
  title: "서비스 이용약관 / Terms of Service",
  description: "떡상헌터 이용 조건 — Terms of Service for OutlierScope",
  alternates: { canonical: "/terms" },
};

export default function TermsPage() {
  return <TermsContent />;
}
