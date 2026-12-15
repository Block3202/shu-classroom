import { Suspense } from "react";
import BookFlow from "@/components/BookFlow";

export const metadata = { title: "借教室 - 世新大學教室借用系統" };

export default function BookPage() {
  return (
    <Suspense>
      <BookFlow />
    </Suspense>
  );
}
