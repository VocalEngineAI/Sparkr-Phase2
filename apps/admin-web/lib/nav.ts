import {
  AlertTriangle,
  BadgePercent,
  BarChart3,
  Building2,
  CalendarDays,
  ClipboardCheck,
  FileText,
  LayoutDashboard,
  Megaphone,
  MessagesSquare,
  Receipt,
  ScrollText,
  SlidersHorizontal,
  Sparkles,
  Star,
  Ticket,
  UserRound,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react";

export type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  /** What the page is for, in one line — shown in search results and page headers. */
  blurb: string;
  /** Extra words the top-bar search matches on. */
  keywords?: string[];
};

export type NavGroup = { title?: string; items: NavItem[] };

// One entry per admin page, grouped the way the sidebar shows them. The order inside each
// group follows how often the team opens the page, not the proposal's feature numbering.
export const NAV_GROUPS: NavGroup[] = [
  {
    items: [{ href: "/dashboard", label: "Overview", icon: LayoutDashboard, blurb: "What needs attention today, across every app.", keywords: ["home", "dashboard"] }],
  },
  {
    title: "People",
    items: [
      { href: "/businesses", label: "Businesses", icon: Building2, blurb: "Every restaurant, nail salon and spa on Sparkr.", keywords: ["restaurants", "salons", "spas", "wallet", "stripe"] },
      { href: "/influencers", label: "Influencers", icon: Star, blurb: "Creator profiles, verified platforms and standing.", keywords: ["creators", "verify", "platforms"] },
      { href: "/customers", label: "Customers", icon: Users, blurb: "Customer accounts across the customer app.", keywords: ["members", "accounts"] },
    ],
  },
  {
    title: "Review",
    items: [
      { href: "/approvals", label: "Approvals", icon: ClipboardCheck, blurb: "Influencer sign-ups and One-Tab page requests.", keywords: ["queue", "pending", "one-tab", "nfc"] },
      { href: "/disputes", label: "Disputes & Moderation", icon: AlertTriangle, blurb: "Disputes, plus posts, vouchers, deals and photos.", keywords: ["reports", "content", "remove", "memories"] },
    ],
  },
  {
    title: "Content",
    items: [
      { href: "/campaigns", label: "Campaigns", icon: Megaphone, blurb: "Every influencer campaign a business is running.", keywords: ["influencer campaigns", "paid", "barter"] },
      { href: "/events", label: "Events & Tickets", icon: Ticket, blurb: "Events on sale, tickets sold and Sparkr's 10%.", keywords: ["tickets", "events"] },
      { href: "/featured", label: "Featured Marketing", icon: Sparkles, blurb: "Featured campaigns and sponsored spots in each carousel.", keywords: ["sponsored", "carousel", "top spot"] },
      { href: "/announcements", label: "Announcements", icon: CalendarDays, blurb: "Notices at the top of each dashboard.", keywords: ["banner", "notice"] },
      { href: "/messages", label: "Messages", icon: MessagesSquare, blurb: "Every message Sparkr has sent to a business or influencer.", keywords: ["dm", "sent", "reminder", "contact"] },
    ],
  },
  {
    title: "Money",
    items: [
      { href: "/payments", label: "Payments", icon: Wallet, blurb: "Unpaid campaigns, Stripe accounts, payouts and wallets.", keywords: ["72 hours", "unpaid", "stripe", "payouts", "wallet"] },
      { href: "/fees", label: "Fees & Pricing", icon: BadgePercent, blurb: "Sparkr's cut and the price of every paid feature.", keywords: ["sms", "bundles", "commission", "prices"] },
      { href: "/coupons", label: "Coupons", icon: Receipt, blurb: "Discount codes for businesses on no-cost features.", keywords: ["codes", "discount"] },
      { href: "/reports", label: "Reports", icon: BarChart3, blurb: "Platform revenue, KPIs, invoices and business emails.", keywords: ["revenue", "invoices", "analytics", "export"] },
    ],
  },
  {
    title: "Platform",
    items: [
      { href: "/features", label: "Feature Control", icon: SlidersHorizontal, blurb: "Switch any feature on or off across the apps.", keywords: ["flags", "toggles"] },
      { href: "/staff", label: "Staff & Roles", icon: UserRound, blurb: "Who is on the Sparkr team and what they can do.", keywords: ["team", "roles", "invite", "access"] },
      { href: "/documentation", label: "Documentation", icon: FileText, blurb: "Terms & Conditions, Help & Support per app, and the Privacy Policy.", keywords: ["legal", "terms", "privacy", "policy", "help", "support", "faq"] },
      { href: "/audit", label: "Audit Log", icon: ScrollText, blurb: "Every admin action, who did it and when.", keywords: ["history", "log"] },
    ],
  },
];

export const NAV_ITEMS: NavItem[] = NAV_GROUPS.flatMap((g) => g.items);

export function navItemFor(pathname: string) {
  return NAV_ITEMS.find((item) => pathname === item.href || pathname.startsWith(`${item.href}/`));
}
