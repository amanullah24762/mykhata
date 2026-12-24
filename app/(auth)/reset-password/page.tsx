import { Suspense } from "react";
import { AuthForm } from "@/components/auth-form";
export default function ResetPasswordPage(){return <Suspense fallback={<div>Loading…</div>}><AuthForm mode="reset"/></Suspense>}
