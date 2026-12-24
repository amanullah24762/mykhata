import { Suspense } from "react";
import { AuthForm } from "@/components/auth-form";

export default function ForgotPasswordPage(){
  return <Suspense fallback={<div className="mx-auto w-full max-w-md">Loading…</div>}><AuthForm mode="forgot"/></Suspense>;
}
