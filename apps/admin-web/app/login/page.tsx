"use client";

import { useEffect, useState, type FormEvent } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Field";

// Mocked staff sign-in (no backend yet, same approach as the mobile apps' role picker):
// any name / email signs in as a Sparkr admin. Real auth comes with the backend.
export default function LoginPage() {
  const router = useRouter();
  const { admin, ready, signIn } = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");

  useEffect(() => {
    if (ready && admin) router.replace("/dashboard");
  }, [ready, admin, router]);

  const canSubmit = name.trim().length > 0 && /\S+@\S+\.\S+/.test(email);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;
    signIn({ name: name.trim(), email: email.trim() });
    router.push("/dashboard");
  };

  return (
    <div className="flex min-h-screen flex-1 bg-page">
      <aside className="hidden w-[38%] flex-col justify-between bg-deep-blue p-10 text-white lg:flex">
        <div className="flex items-center gap-3">
          <Image src="/images/sparkr-tile.png" alt="" width={40} height={40} priority className="h-10 w-10 rounded-[10px]" />
          <span className="text-lg font-bold">Sparkr Admin</span>
        </div>
        <div>
          <p className="text-3xl font-bold leading-tight tracking-tight">One place to run Sparkr.</p>
        </div>
      </aside>

      <main className="flex flex-1 items-center justify-center px-6 py-12">
        <form onSubmit={submit} className="w-full max-w-sm">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <Image src="/images/sparkr-tile.png" alt="" width={40} height={40} priority className="h-10 w-10 rounded-[10px]" />
            <span className="text-lg font-bold text-ink">Sparkr Admin</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-ink">Sign in</h1>

          <div className="mt-8 flex flex-col gap-6">
            <Input label="Name" required value={name} onChange={(e) => setName(e.target.value)} placeholder="Jordan Lee" autoComplete="name" autoFocus />
            <Input label="Work email" required value={email} onChange={(e) => setEmail(e.target.value)} type="email" placeholder="jordan@sparkr.app" autoComplete="email" />
          </div>
          <Button type="submit" className="mt-8 w-full" disabled={!canSubmit}>
            Sign in
          </Button>
        </form>
      </main>
    </div>
  );
}
