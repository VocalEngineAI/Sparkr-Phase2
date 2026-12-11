import React, { createContext, useContext, useMemo, useState } from "react";
import type { CustomerProfile } from "@sparkr/shared";

// Mock auth until the backend exists. Logging in signs in as the demo customer; signing up
// carries the details from the form into the account (`account`), which the customer store
// starts from.
type AuthState = {
  signedIn: boolean;
  account: Partial<CustomerProfile> | null;
  signIn: (account?: Partial<CustomerProfile>) => void;
  signOut: () => void;
};

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [signedIn, setSignedIn] = useState(false);
  const [account, setAccount] = useState<Partial<CustomerProfile> | null>(null);
  const value = useMemo<AuthState>(
    () => ({
      signedIn,
      account,
      signIn: (a) => {
        setAccount(a ?? null);
        setSignedIn(true);
      },
      signOut: () => {
        setSignedIn(false);
        setAccount(null);
      },
    }),
    [signedIn, account]
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
