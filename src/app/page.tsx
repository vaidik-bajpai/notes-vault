import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { NotesVaultClient } from "@/components/NotesVaultClient";

async function AuthenticatedVault() {
  const user = await getSession();
  if (!user) {
    redirect("/login");
  }
  return <NotesVaultClient initialUser={user} />;
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="h-screen w-screen flex items-center justify-center bg-slate-100 dark:bg-slate-950 text-sm text-slate-500 dark:text-slate-400">
          Loading ExamVault...
        </div>
      }
    >
      <AuthenticatedVault />
    </Suspense>
  );
}
