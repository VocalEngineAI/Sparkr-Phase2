import React, { createContext, useCallback, useContext, useMemo, useState } from "react";
import {
  mockBusiness,
  mockCoinLedger,
  mockCoinSettings,
  mockCustomerActivity,
  mockCustomerCoinHistory,
  mockCustomers,
  mockSegments,
  type CoinLedgerEntry,
  type Customer,
  type CustomerActivity,
  type CustomerCoinEntry,
  type CustomerSegment,
} from "@sparkr/shared";
import type { CardColor, CardFields } from "../components/business/MembershipCard";

// Mock in-memory store for the Customers tab, seeded from @sparkr/shared, so the screens agree
// with each other: the member list (imports land in it, a member's record can be corrected),
// the coin settings (the reward rate the cashier scanner awards at, expiry, top-ups), the
// member card's setup (fields, join details, logo, colour), and the coin ledger / per-member
// coin history / activity that a scan at the counter adds to. The hub's totals are the mock
// totals moved by whatever has changed since launch. Mounted around the Customers stack; it
// resets when the app reloads. Replaced by API calls once the backend exists.

export type CoinSettings = {
  /** Percent of each purchase returned as coins (1 coin = $1 here). */
  rewardRatePct: number;
  expiryMonths: number;
  /** SMS 14 days before coins expire. */
  expiryReminder: boolean;
  topUpsEnabled: boolean;
};

export type CardSetup = {
  fields: CardFields;
  /** What the business asks for when someone joins. */
  ask: { name: boolean; phone: boolean; email: boolean; dob: boolean };
  logoUri?: string;
  color: CardColor;
};

type CustomersStore = {
  customers: Customer[];
  /** Members overall: the mock total, plus whoever has been imported since. */
  memberCount: number;
  /** Coins members hold overall: the mock total, moved by what the counter has added or redeemed. */
  coinsOutstanding: number;
  addCustomers: (list: Omit<Customer, "id">[]) => Customer[];
  updateCustomer: (id: string, patch: Partial<Customer>) => void;
  coinSettings: CoinSettings;
  updateCoinSettings: (patch: Partial<CoinSettings>) => void;
  card: CardSetup;
  updateCard: (patch: Partial<CardSetup>) => void;
  ledger: CoinLedgerEntry[];
  coinHistory: CustomerCoinEntry[];
  activity: CustomerActivity[];
  /** The counter: add coins earned on a bill, or redeem coins toward one. */
  recordCoins: (customerId: string, kind: "earn" | "redeem", coins: number, bill: number) => void;
  segments: CustomerSegment[];
  /** customerId[] currently in each segment; undefined means the segment keeps its mock count until edited. */
  segmentMembers: Record<string, string[]>;
  addSegment: (name: string, description: string) => CustomerSegment;
  updateSegment: (id: string, patch: { name: string; description: string }) => void;
  deleteSegment: (id: string) => void;
  setSegmentMembers: (id: string, customerIds: string[]) => void;
};

const CustomersContext = createContext<CustomersStore | null>(null);

let nextId = 1;
const newId = (prefix: string) => `${prefix}_new_${nextId++}`;

const MONTH = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MONTH_FULL = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

const baseCoins = mockCustomers.reduce((n, c) => n + c.coins, 0);

export function CustomersProvider({ children }: { children: React.ReactNode }) {
  const [customers, setCustomers] = useState<Customer[]>(mockCustomers);
  const [coinSettings, setCoinSettings] = useState<CoinSettings>({
    rewardRatePct: mockCoinSettings.rewardRatePct,
    expiryMonths: mockCoinSettings.expiryMonths,
    expiryReminder: mockCoinSettings.expiryReminder,
    topUpsEnabled: false,
  });
  const [card, setCard] = useState<CardSetup>({
    fields: { name: true, birthday: true, coins: true, qr: true },
    ask: { name: true, phone: true, email: true, dob: true },
    color: "teal",
  });
  const [ledger, setLedger] = useState<CoinLedgerEntry[]>(mockCoinLedger);
  const [coinHistory, setCoinHistory] = useState<CustomerCoinEntry[]>(mockCustomerCoinHistory);
  const [activity, setActivity] = useState<CustomerActivity[]>(mockCustomerActivity);
  const [segments, setSegments] = useState<CustomerSegment[]>(mockSegments);
  const [segmentMembers, setSegmentMembersState] = useState<Record<string, string[]>>({});

  const addCustomers = useCallback((list: Omit<Customer, "id">[]) => {
    const created = list.map((c) => ({ ...c, id: newId("c") }));
    setCustomers((all) => [...created, ...all]);
    setActivity((all) => [...created.map((c) => ({ id: newId("ca"), customer: c.name, kind: "joined" as const, detail: "Imported from a file", time: "Just now" })), ...all]);
    return created;
  }, []);

  const updateCustomer = useCallback((id: string, patch: Partial<Customer>) => {
    setCustomers((all) => all.map((c) => (c.id === id ? { ...c, ...patch } : c)));
  }, []);

  const updateCoinSettings = useCallback((patch: Partial<CoinSettings>) => setCoinSettings((s) => ({ ...s, ...patch })), []);
  const updateCard = useCallback((patch: Partial<CardSetup>) => setCard((s) => ({ ...s, ...patch })), []);

  const addSegment = useCallback((name: string, description: string) => {
    const created: CustomerSegment = { id: newId("seg"), name, description, count: 0 };
    setSegments((all) => [created, ...all]);
    return created;
  }, []);

  const updateSegment = useCallback((id: string, patch: { name: string; description: string }) => {
    setSegments((all) => all.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  }, []);

  const deleteSegment = useCallback((id: string) => {
    setSegments((all) => all.filter((s) => s.id !== id));
    setSegmentMembersState((all) => {
      const { [id]: _, ...rest } = all;
      return rest;
    });
  }, []);

  const setSegmentMembers = useCallback((id: string, customerIds: string[]) => {
    setSegmentMembersState((all) => ({ ...all, [id]: customerIds }));
    setSegments((all) => all.map((s) => (s.id === id ? { ...s, count: customerIds.length } : s)));
  }, []);


  const recordCoins = useCallback(
    (customerId: string, kind: "earn" | "redeem", coins: number, bill: number) => {
      const c = customers.find((x) => x.id === customerId);
      if (!c || coins <= 0) return;
      const now = new Date();
      const date = `${MONTH[now.getMonth()]} ${now.getDate()}`;
      const month = `${MONTH_FULL[now.getMonth()]} ${now.getFullYear()}`;
      setCustomers((all) =>
        all.map((x) => (x.id === customerId ? { ...x, coins: Math.max(0, x.coins + (kind === "earn" ? coins : -coins)), lastVisit: "Today", visits: x.visits + 1, spend12m: x.spend12m + bill } : x))
      );
      const iso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
      const clock = now.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
      setLedger((all) => [{ id: newId("cl"), customer: c.name, kind, coins, bill, date: iso, time: clock }, ...all]);
      setCoinHistory((all) => [{ id: newId("ch"), customerId, kind, coins, bill, date, month }, ...all]);
      setActivity((all) => [
        { id: newId("ca"), customer: c.name, kind: kind === "earn" ? "coins_earned" : "redeemed", detail: kind === "earn" ? `Earned ${coins} coins on a $${bill} bill` : `Paid $${coins} of a $${bill} bill with coins`, time: "Just now" },
        { id: newId("ca"), customer: c.name, kind: "visit", detail: `$${bill} bill at the counter`, time: date },
        ...all,
      ]);
    },
    [customers]
  );

  const value = useMemo<CustomersStore>(
    () => ({
      customers,
      memberCount: mockBusiness.memberCount + (customers.length - mockCustomers.length),
      coinsOutstanding: mockBusiness.coinsOutstanding + (customers.reduce((n, c) => n + c.coins, 0) - baseCoins),
      addCustomers,
      updateCustomer,
      coinSettings,
      updateCoinSettings,
      card,
      updateCard,
      ledger,
      coinHistory,
      activity,
      recordCoins,
      segments,
      segmentMembers,
      addSegment,
      updateSegment,
      deleteSegment,
      setSegmentMembers,
    }),
    [
      customers,
      addCustomers,
      updateCustomer,
      coinSettings,
      updateCoinSettings,
      card,
      updateCard,
      ledger,
      coinHistory,
      activity,
      recordCoins,
      segments,
      segmentMembers,
      addSegment,
      updateSegment,
      deleteSegment,
      setSegmentMembers,
    ]
  );
  return <CustomersContext.Provider value={value}>{children}</CustomersContext.Provider>;
}

export function useCustomers() {
  const store = useContext(CustomersContext);
  if (!store) throw new Error("useCustomers must be used inside CustomersProvider");
  return store;
}
