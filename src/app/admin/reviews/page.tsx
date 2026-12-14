import type { Metadata } from "next";
import AdminReviews from "@/components/AdminReviews";

export const metadata: Metadata = { title: "Reviews inbox", robots: { index: false } };

export default function AdminReviewsPage() {
  return <AdminReviews />;
}
