"use client";

import { useEffect, useState, type FormEvent } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { Mail, User } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Field";

// Mocked staff sign-in (no backend yet, same approach as the mobile apps' role picker):
// any name/email signs in as a Sparkr admin. Real auth comes with the backend.
export default function LoginPage() {
  const router = useRouter();
  const { admin, ready, signIn } = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");

  useEffect(() => {
    if (ready && admin) router.replace("/dashboard");
  }, [ready, admin, router]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) return;
    signIn({ name: name.trim(), email: email.trim() });
    router.push("/dashboard");
  };

  return (
    <div className="flex min-h-screen flex-1 items-center justify-center bg-app px-4">
      <div className="w-[90%] max-w-[22rem] rounded-[28px] border border-slate-100 bg-white/95 p-7 backdrop-blur-sm sm:p-9">
        <div className="flex justify-center">
          <Image src="/images/sparkr-tile.png" alt="Sparkr" width={56} height={56} priority className="h-14 w-14 rounded-2xl" />
        </div>
        <h1 className="mt-3 text-center text-xl font-bold tracking-tight text-brand-navy">Sparkr Admin</h1>
        <p className="mt-1 text-center text-sm text-secondary">Sign in to manage the Sparkr platform.</p>

        <form onSubmit={submit} className="mt-6 flex flex-col gap-4">
          <Input label="Name" required icon={User} iconTile value={name} onChange={(e) => setName(e.target.value)} placeholder="Jordan Lee" autoFocus />
          <Input label="Email" required icon={Mail} iconTile value={email} onChange={(e) => setEmail(e.target.value)} type="email" placeholder="jordan@sparkr.app" />
          <Button type="submit" className="mt-2 w-full" disabled={!name.trim() || !email.trim()}>
            Sign in
          </Button>
        </form>
      </div>
    </div>
  );
}
