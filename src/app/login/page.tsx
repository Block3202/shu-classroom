import { Suspense } from "react";
import AuthForm from "@/components/AuthForm";

export const metadata = { title: "登入 - 世新大學教室借用系統" };

export default function LoginPage() {
  return (
    <Suspense>
      <AuthForm mode="login" />
    </Suspense>
  );
}
