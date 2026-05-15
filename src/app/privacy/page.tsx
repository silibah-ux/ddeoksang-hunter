import type { Metadata } from "next";
import { PrivacyContent } from "./content";

export const metadata: Metadata = {
  title: "개인정보처리방침 / Privacy Policy",
  description: "떡상헌터의 개인정보 수집·이용·보관 정책 — Privacy policy of OutlierScope",
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
  return <PrivacyContent />;
}
