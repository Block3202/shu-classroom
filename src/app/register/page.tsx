import { Suspense } from "react";
import AuthForm from "@/components/AuthForm";

export const metadata = { title: "註冊 - 世新大學教室借用系統" };

export default function RegisterPage() {
  return (
    <Suspense>
      <AuthForm mode="register" />
    </Suspense>
  );
}
