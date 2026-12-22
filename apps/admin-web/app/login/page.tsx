"use client";

import { useEffect, useState, type FormEvent, type InputHTMLAttributes, type ReactNode } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { ArrowRight, Eye, EyeOff, Lock, Mail } from "lucide-react";
import { mockStaff } from "@sparkr/shared";
import { useAuth } from "@/lib/auth-context";
import { cn } from "@/lib/cn";

/** "jordan.lee@sparkr.app" -> "Jordan Lee": a display name, since sign-in only asks for
 *  the email, not a name. */
function nameFromEmail(email: string) {
  const local = email.split("@")[0] ?? "";
  return local
    .split(/[._-]+/)
    .filter(Boolean)
    .map((p) => p[0]!.toUpperCase() + p.slice(1))
    .join(" ");
}

/** The boxed, icon-led field this page uses — its own look, not the kit's underline Field,
 *  to match the reference. */
function BoxField({ icon, trailing, ...props }: { icon: ReactNode; trailing?: ReactNode } & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div className="flex h-11 items-center gap-2 rounded-xl border border-line bg-surface pl-2 pr-2.5 focus-within:border-deep-blue">
      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-deep-blue-tint text-deep-blue">{icon}</span>
      <input className="h-full min-w-0 flex-1 bg-transparent text-sm text-ink placeholder:text-slate/60 focus:outline-none" {...props} />
      {trailing}
    </div>
  );
}

// Mocked staff sign-in (no backend yet, same approach as the mobile apps' role picker):
// any email / password signs in as a Sparkr admin — the password isn't checked against
// anything, it's only here so the form reads like a real sign-in. Real auth comes with
// the backend.
export default function LoginPage() {
  const router = useRouter();
  const { admin, ready, signIn } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [resetMessage, setResetMessage] = useState<{ text: string; tone: "success" | "error" } | null>(null);

  useEffect(() => {
    if (ready && admin) router.replace("/dashboard");
  }, [ready, admin, router]);

  const canSubmit = /\S+@\S+\.\S+/.test(email) && password.length > 0;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;
    const trimmed = email.trim();
    signIn({ name: nameFromEmail(trimmed) || trimmed, email: trimmed });
    router.push("/dashboard");
  };

  const forgotPassword = () => {
    const trimmed = email.trim();
    if (!/\S+@\S+\.\S+/.test(trimmed)) {
      setResetMessage({ text: "Enter your email above first.", tone: "error" });
      return;
    }
    const known = mockStaff.some((s) => s.email.toLowerCase() === trimmed.toLowerCase());
    setResetMessage(
      known ? { text: `Reset link sent to ${trimmed}.`, tone: "success" } : { text: "No account found with that email.", tone: "error" }
    );
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-6 bg-fill px-6 py-12">
      <form onSubmit={submit} className="w-full max-w-sm rounded-card border border-line bg-surface p-6 sm:p-8">
        <div className="mb-6 flex flex-col items-center gap-3 text-center">
          <Image src="/images/sparkr-tile.png" alt="" width={44} height={44} priority className="h-11 w-11 rounded-xl" />
          <div>
            <h1 className="text-xl font-bold tracking-tight text-ink">Welcome back</h1>
            <p className="mt-1 text-sm text-slate">Please sign in to your account to continue</p>
          </div>
        </div>

        <div className="flex flex-col gap-4">
          <div>
            <p className="mb-1.5 text-sm font-bold text-ink">Email</p>
            <BoxField
              icon={<Mail size={16} />}
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              type="email"
              placeholder="jordan@sparkr.app"
              autoComplete="email"
              autoFocus
            />
          </div>
          <div>
            <p className="mb-1.5 text-sm font-bold text-ink">Password</p>
            <BoxField
              icon={<Lock size={16} />}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              type={showPassword ? "text" : "password"}
              placeholder="••••••••"
              autoComplete="current-password"
              trailing={
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="-mr-1 flex h-7 w-7 shrink-0 items-center justify-center text-slate hover:text-ink"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              }
            />
          </div>

          <button type="button" onClick={forgotPassword} className="-mt-2 self-end text-sm font-semibold text-deep-blue hover:text-deep-blue-dark">
            Forgot password?
          </button>
          {resetMessage ? <p className={cn("-mt-1 text-sm", resetMessage.tone === "success" ? "text-green" : "text-coral")}>{resetMessage.text}</p> : null}
        </div>

        <button
          type="submit"
          disabled={!canSubmit}
          className={cn(
            "mt-7 flex h-12 w-full items-center justify-center gap-2 rounded-full bg-deep-blue text-[15px] font-bold text-white transition-colors hover:bg-deep-blue-dark",
            !canSubmit && "cursor-not-allowed opacity-40 hover:bg-deep-blue"
          )}
        >
          Sign In
          <ArrowRight size={17} />
        </button>
      </form>

      <p className="text-center text-xs text-slate">© 2026 Sparkr Media, LLC. All rights reserved.</p>
    </div>
  );
}
