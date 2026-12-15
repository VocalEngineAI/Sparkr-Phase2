"use client";

import { useEffect, useState, type FormEvent } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/Button";
import { Card, CardContent } from "@/components/ui/Card";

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
      <Card className="w-full max-w-sm">
        <CardContent className="admin-card-pad flex flex-col items-center gap-6">
          <div className="flex flex-col items-center gap-3">
            <Image src="/images/sparkr-tile.png" alt="" width={48} height={48} className="h-12 w-12 rounded-xl" />
            <div className="text-center">
              <h1 className="admin-title font-bold text-primary">Sparkr Admin</h1>
              <p className="mt-1 text-sm text-secondary">Sign in to manage the Sparkr platform.</p>
            </div>
          </div>

          <form onSubmit={submit} className="flex w-full flex-col gap-4">
            <label className="flex flex-col gap-1.5 text-sm font-medium text-primary">
              Name
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Jordan Lee"
                autoFocus
                className="min-h-11 rounded-lg border border-subtle bg-card px-3 text-sm text-primary outline-none focus-visible:ring-2 focus-visible:ring-brand-blue"
              />
            </label>
            <label className="flex flex-col gap-1.5 text-sm font-medium text-primary">
              Email
              <input
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                type="email"
                placeholder="jordan@sparkr.app"
                className="min-h-11 rounded-lg border border-subtle bg-card px-3 text-sm text-primary outline-none focus-visible:ring-2 focus-visible:ring-brand-blue"
              />
            </label>
            <Button type="submit" size="lg" disabled={!name.trim() || !email.trim()}>
              Sign in
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
