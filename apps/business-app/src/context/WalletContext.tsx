import React, { createContext, useCallback, useContext, useMemo, useState } from "react";
import {
  mockBusiness,
  mockPaymentMethods,
  mockWalletDues,
  mockWalletTransactions,
  splitPayout,
  type PaymentMethod,
  type WalletDue,
  type WalletTransaction,
} from "@sparkr/shared";

// Mock in-memory wallet, seeded from @sparkr/shared. The balance, the ledger, the campaign
// payments still owed (the 72-hour rule) and the cards on file all live here because more
// than one screen reads them: the Wallet screen spends and tops up, the Home screen shows
// the same balance in its hero card. Mounted around the whole business tab navigator;
// resets on reload. Replaced by API calls once the backend exists.

type WalletStore = {
  balance: number;
  transactions: WalletTransaction[];
  dues: WalletDue[];
  methods: PaymentMethod[];
  /** Charges the card and credits the wallet. */
  topUp: (amount: number, method: PaymentMethod) => void;
  /** Pays an approved campaign out of the balance, Sparkr's fee split out. */
  payDue: (due: WalletDue) => void;
  addMethod: (method: Omit<PaymentMethod, "id">) => void;
  setDefaultMethod: (id: string) => void;
  removeMethod: (id: string) => void;
  /** Pay for something bought in the app (a sponsored spot, an SMS bundle). False when the balance is short. */
  spend: (amount: number, title: string, kind?: WalletTransaction["kind"]) => boolean;
};

const WalletContext = createContext<WalletStore | null>(null);

let nextId = 1;

/** "YYYY-MM-DD" / "2:14 PM" for right now, the shape the mocks use. */
function stamp() {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  const h = d.getHours() % 12 === 0 ? 12 : d.getHours() % 12;
  return {
    date: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`,
    time: `${h}:${pad(d.getMinutes())} ${d.getHours() < 12 ? "AM" : "PM"}`,
  };
}

export const cardLabel = (m: PaymentMethod) =>
  `${m.brand === "visa" ? "Visa" : m.brand === "mastercard" ? "Mastercard" : "Amex"} ·· ${m.last4}`;

export function WalletProvider({ children }: { children: React.ReactNode }) {
  const [balance, setBalance] = useState(mockBusiness.walletBalance);
  const [transactions, setTransactions] = useState<WalletTransaction[]>(mockWalletTransactions);
  const [dues, setDues] = useState<WalletDue[]>(mockWalletDues);
  const [methods, setMethods] = useState<PaymentMethod[]>(mockPaymentMethods);

  // Invoice numbers continue the series the mocks end on, so the ledger stays believable.
  const invoice = useCallback(() => `INV-2026-${String(112 + nextId).padStart(4, "0")}`, []);

  const topUp = useCallback(
    (amount: number, method: PaymentMethod) => {
      const id = `wt_new_${nextId++}`;
      setTransactions((list) => [
        { id, kind: "topup", title: "Wallet top-up", amount, ...stamp(), invoice: invoice(), method: cardLabel(method) },
        ...list,
      ]);
      setBalance((b) => b + amount);
    },
    [invoice]
  );

  const payDue = useCallback(
    (due: WalletDue) => {
      const { pct, fee, influencer } = splitPayout(due.amount);
      const id = `wt_new_${nextId++}`;
      setTransactions((list) => [
        {
          id,
          kind: "campaign",
          title: `${due.campaign} · ${due.handle} payout`,
          amount: -due.amount,
          ...stamp(),
          invoice: invoice(),
          breakdown: [
            { label: `Paid to ${due.handle}`, amount: influencer },
            { label: `Sparkr fee (${pct}%)`, amount: fee },
          ],
        },
        ...list,
      ]);
      setBalance((b) => b - due.amount);
      setDues((list) => list.filter((d) => d.id !== due.id));
    },
    [invoice]
  );

  const spend = useCallback(
    (amount: number, title: string, kind: WalletTransaction["kind"] = "sponsored") => {
      if (amount > balance) return false;
      const id = `wt_new_${nextId++}`;
      setTransactions((list) => [{ id, kind, title, amount: -amount, ...stamp(), invoice: invoice() }, ...list]);
      setBalance((b) => b - amount);
      return true;
    },
    [balance, invoice]
  );

  const addMethod = useCallback((method: Omit<PaymentMethod, "id">) => {
    const created = { ...method, id: `pm_new_${nextId++}` };
    setMethods((list) => (created.isDefault ? [...list.map((m) => ({ ...m, isDefault: false })), created] : [...list, created]));
  }, []);

  const setDefaultMethod = useCallback((id: string) => {
    setMethods((list) => list.map((m) => ({ ...m, isDefault: m.id === id })));
  }, []);

  const removeMethod = useCallback((id: string) => {
    setMethods((list) => {
      const left = list.filter((m) => m.id !== id);
      // Never leave the wallet without a default card to charge.
      return left.some((m) => m.isDefault) || left.length === 0 ? left : left.map((m, i) => ({ ...m, isDefault: i === 0 }));
    });
  }, []);

  const value = useMemo(
    () => ({ balance, transactions, dues, methods, topUp, payDue, spend, addMethod, setDefaultMethod, removeMethod }),
    [balance, transactions, dues, methods, topUp, payDue, spend, addMethod, setDefaultMethod, removeMethod]
  );

  return <WalletContext.Provider value={value}>{children}</WalletContext.Provider>;
}

export function useWallet() {
  const store = useContext(WalletContext);
  if (!store) throw new Error("useWallet must be used inside WalletProvider");
  return store;
}
