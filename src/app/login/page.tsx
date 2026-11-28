import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { LoginForm } from "@/components/LoginForm";

async function LoginGate() {
  const user = await getSession();
  if (user) {
    redirect("/");
  }
  return <LoginForm />;
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen w-screen bg-slate-100 dark:bg-slate-950 flex items-center justify-center text-sm text-slate-500 dark:text-slate-400">
          Checking session...
        </div>
      }
    >
      <LoginGate />
    </Suspense>
  );
}
