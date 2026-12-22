// Customer app sample data: the Sparkr businesses a New York customer can discover, and the
// demo customer's own things. The demo customer is Maya Rodriguez, the same member the
// business app shows on Tang Sushie's member list (86 coins, Omakase Night ticket
// SPK-OMK-1001). Tang Sushie's public profile is derived from the business-side mocks so
// both apps tell the same story; the other businesses exist only here.

import type {
  Booking,
  ChatMessage,
  CustomerNotification,
  CustomerProfile,
  EventPromo,
  GiftCard,
  Membership,
  Memory,
  OpeningHours,
  OwnedTicket,
  OwnedVoucher,
  Place,
  PlaceDeal,
  PlaceEvent,
  PlaceOffer,
  PlacePost,
  PlaceVoucher,
} from "../types";
import { mockBranches, mockBusiness, mockMenu, mockOpeningHours } from "./business";
import { mockBusinessPosts, mockDeals, mockGiftCards, mockVouchers } from "./marketing";
import { mockEventInfluencers, mockEvents, mockPromoCodes, mockReservationSettings, mockTickets } from "./bookings";
import { mockCustomerCoinHistory, mockCustomers, mockMemberPromotions, mockCoinSettings } from "./customers";

const img = (id: string, w = 900, h = 600) => `https://images.unsplash.com/photo-${id}?w=${w}&h=${h}&q=70&auto=format&fit=crop`;

const TANG = mockBusiness.id;

/** Where the demo customer is standing (Lower Manhattan); distances are measured from here. */
export const mockCustomerLocation = { lat: 40.7203, lng: -73.9962, label: "SoHo, New York" };

const hours = (open: string, close: string, closedOn?: string): OpeningHours[] =>
  ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"].map((day) =>
    day === closedOn ? { day, closed: true } : { day, open, close }
  );

// --- Businesses --------------------------------------------------------------

export const mockPlaces: Place[] = [
  {
    id: TANG,
    name: mockBusiness.name,
    category: mockBusiness.category,
    tagline: mockBusiness.cuisine ?? "Restaurant",
    priceRange: mockBusiness.priceRange,
    description: mockBusiness.description,
    address: `${mockBusiness.address}, New York, NY`,
    neighborhood: "Chinatown",
    city: "New York",
    location: { lat: 40.7187, lng: -73.9937 },
    phone: mockBusiness.phone,
    email: mockBusiness.email,
    website: mockBusiness.website,
    hours: mockOpeningHours,
    specialHours: mockBranches.find((b) => b.isMain)?.special,
    socials: { instagram: "@tangsushie", tiktok: "@tangsushie", facebook: "tangsushienyc", rednote: "TangSushie" },
    logo: img("1617196034796-73dfa7b1fd56", 400, 400),
    cover: img("1553621042-f6e147245754", 1200, 800),
    photos: [img("1579871494447-9811cf80d66c"), img("1617196034796-73dfa7b1fd56"), img("1615361200098-9e630ec29b4e"), img("1664477407933-dd42ed0c6c62")],
    followers: 3412,
    checkIns: 9840,
    checkIns30d: 612,
    coinRatePct: mockCoinSettings.rewardRatePct,
    topUpEnabled: true,
    reservations: true,
    waitlist: mockReservationSettings.waitlistEnabled,
    deposit: mockReservationSettings.depositsEnabled
      ? {
          fromParty: mockReservationSettings.depositThreshold,
          mode: mockReservationSettings.depositMode as "per_person" | "per_booking",
          amount: mockReservationSettings.depositAmount,
          cancelHours: mockReservationSettings.cancellationHours,
        }
      : undefined,
    specialReservations: mockReservationSettings.specialReservations,
    cardColor: "teal",
    giftCardAmounts: mockGiftCards.map((g) => g.amount),
    menu: mockMenu,
    sponsored: true,
  },
  {
    id: "pl_bella_nails",
    name: "Bella Nails & Lash",
    category: "nail_salon",
    tagline: "Gel · Nail art · Lashes",
    priceRange: "$$",
    description: "Bright little studio on Orchard St. Russian manicures, hand-painted art and lash lifts, with a glass of prosecco while you wait.",
    address: "142 Orchard St, New York, NY",
    neighborhood: "Lower East Side",
    city: "New York",
    location: { lat: 40.7203, lng: -73.9888 },
    phone: "(646) 555-0190",
    email: "hi@bellanails.nyc",
    website: "bellanails.nyc",
    hours: hours("10:00 AM", "8:00 PM"),
    socials: { instagram: "@bellanails.nyc", tiktok: "@bellanailsnyc" },
    logo: img("1632345031435-8727f6897d53", 400, 400),
    cover: img("1604654894610-df63bc536371", 1200, 800),
    photos: [img("1610992015732-2449b76344bc"), img("1632345031435-8727f6897d53"), img("1519014816548-bf5fe059798b")],
    followers: 1890,
    checkIns: 4120,
    checkIns30d: 388,
    coinRatePct: 8,
    topUpEnabled: true,
    reservations: true,
    waitlist: true,
    cardColor: "coral",
    giftCardAmounts: [25, 50, 100],
    menu: [
      {
        title: "Nails",
        items: [
          { name: "Gel manicure", price: 45, tag: "Popular" },
          { name: "Russian manicure", price: 65 },
          { name: "Spa pedicure", price: 55 },
          { name: "Hand-painted art (per nail)", price: 5 },
        ],
      },
      { title: "Lashes", items: [{ name: "Lash lift & tint", price: 85 }, { name: "Classic full set", price: 120 }] },
    ],
  },
  {
    id: "pl_lotus_spa",
    name: "Lotus Day Spa",
    category: "spa",
    tagline: "Massage · Facials · Sauna",
    priceRange: "$$$",
    description: "A calm SoHo hideaway for deep-tissue massage, hydrafacials and a cedar sauna. Robes, tea and quiet included.",
    address: "88 Prince St, New York, NY",
    neighborhood: "SoHo",
    city: "New York",
    location: { lat: 40.7243, lng: -73.9987 },
    phone: "(212) 555-0177",
    email: "relax@lotusdayspa.com",
    website: "lotusdayspa.com",
    hours: hours("9:00 AM", "9:00 PM"),
    socials: { instagram: "@lotusdayspa", facebook: "lotusdayspa", youtube: "@lotusdayspa" },
    logo: img("1519823551278-64ac92734fb1", 400, 400),
    cover: img("1540555700478-4be289fbecef", 1200, 800),
    photos: [img("1544161515-4ab6ce6db874"), img("1600334089648-b0d9d3028eb2"), img("1519823551278-64ac92734fb1")],
    followers: 2275,
    checkIns: 3010,
    checkIns30d: 241,
    coinRatePct: 5,
    topUpEnabled: false,
    reservations: true,
    waitlist: false,
    deposit: { fromParty: 2, mode: "per_person", amount: 20, cancelHours: 48 },
    cardColor: "green",
    giftCardAmounts: [50, 100, 150, 250],
    menu: [
      {
        title: "Massage",
        items: [
          { name: "Swedish, 60 min", price: 120 },
          { name: "Deep tissue, 60 min", price: 140, tag: "Popular" },
          { name: "Hot stone, 90 min", price: 190 },
        ],
      },
      { title: "Facials", items: [{ name: "Hydrafacial", price: 175 }, { name: "Express glow, 30 min", price: 80 }] },
      { title: "Sauna", items: [{ name: "Cedar sauna pass", price: 35, description: "Two hours, tea included" }] },
    ],
  },
  {
    id: "pl_brooklyn_taco",
    name: "Brooklyn Taco Co.",
    category: "restaurant",
    tagline: "Mexican · Tacos",
    priceRange: "$",
    description: "Handmade tortillas, birria on weekends and a mezcal list longer than the menu. Walk-ins only, the line moves fast.",
    address: "301 Kent Ave, Brooklyn, NY",
    neighborhood: "Williamsburg",
    city: "Brooklyn",
    location: { lat: 40.7146, lng: -73.9663 },
    phone: "(718) 555-0123",
    email: "hola@brooklyntaco.co",
    website: "brooklyntaco.co",
    hours: hours("11:30 AM", "11:00 PM", "Monday"),
    socials: { instagram: "@brooklyntacoco", tiktok: "@brooklyntacoco" },
    logo: img("1551504734-5ee1c4a1479b", 400, 400),
    cover: img("1565299585323-38d6b0865b47", 1200, 800),
    photos: [img("1551504734-5ee1c4a1479b"), img("1599974579688-8dbdd335c77f"), img("1613514785940-daed07799d9b")],
    followers: 4310,
    checkIns: 11250,
    checkIns30d: 734,
    coinRatePct: 10,
    topUpEnabled: false,
    reservations: false,
    waitlist: true,
    cardColor: "coral",
    giftCardAmounts: [25, 50],
    menu: [
      {
        title: "Tacos",
        items: [
          { name: "Birria (3)", price: 15, tag: "Weekends" },
          { name: "Al pastor (3)", price: 12, tag: "Popular" },
          { name: "Baja fish (3)", price: 13 },
        ],
      },
      { title: "Drinks", items: [{ name: "Mezcal margarita", price: 14 }, { name: "Horchata", price: 5 }] },
    ],
  },
  {
    id: "pl_nonnas",
    name: "Nonna's Trattoria",
    category: "restaurant",
    tagline: "Italian · Fresh pasta",
    priceRange: "$$",
    description: "Pasta rolled every morning in the front window, Sunday sauce all week, and a tiramisu Nonna still checks on.",
    address: "27 Bedford St, New York, NY",
    neighborhood: "West Village",
    city: "New York",
    location: { lat: 40.7298, lng: -74.0037 },
    phone: "(212) 555-0164",
    email: "ciao@nonnastrattoria.com",
    website: "nonnastrattoria.com",
    hours: hours("12:00 PM", "10:30 PM"),
    socials: { instagram: "@nonnas.nyc", facebook: "nonnastrattorianyc" },
    logo: img("1473093295043-cdd812d0e601", 400, 400),
    cover: img("1555949258-eb67b1ef0ceb", 1200, 800),
    photos: [img("1473093295043-cdd812d0e601"), img("1414235077428-338989a2e8c0"), img("1559339352-11d035aa65de")],
    followers: 2604,
    checkIns: 7020,
    checkIns30d: 455,
    coinRatePct: 10,
    topUpEnabled: true,
    reservations: true,
    waitlist: true,
    deposit: { fromParty: 8, mode: "per_booking", amount: 50, cancelHours: 24 },
    specialReservations: true,
    cardColor: "ink",
    giftCardAmounts: [50, 100],
    menu: [
      {
        title: "Pasta",
        items: [
          { name: "Cacio e pepe", price: 22, tag: "Popular" },
          { name: "Sunday sauce rigatoni", price: 24 },
          { name: "Lobster tagliolini", price: 34 },
        ],
      },
      { title: "Dolci", items: [{ name: "Nonna's tiramisu", price: 12 }, { name: "Cannoli (2)", price: 9 }] },
    ],
  },
  {
    id: "pl_velvet_room",
    name: "The Velvet Room",
    category: "restaurant",
    tagline: "Cocktail bar · Small plates",
    priceRange: "$$$",
    description: "Low lights, a vinyl wall and twelve seasonal cocktails. Live jazz on Fridays, small plates until 1 AM.",
    address: "209 E 7th St, New York, NY",
    neighborhood: "East Village",
    city: "New York",
    location: { lat: 40.7245, lng: -73.9817 },
    phone: "(917) 555-0155",
    email: "book@velvetroom.bar",
    website: "velvetroom.bar",
    hours: hours("5:00 PM", "2:00 AM", "Monday"),
    socials: { instagram: "@velvetroom.nyc", youtube: "@velvetroomlive" },
    logo: img("1470337458703-46ad1756a187", 400, 400),
    cover: img("1514933651103-005eec06c04b", 1200, 800),
    photos: [img("1470337458703-46ad1756a187"), img("1551024709-8f23befc6f87"), img("1572116469696-31de0f17cc34")],
    followers: 1975,
    checkIns: 5480,
    checkIns30d: 402,
    coinRatePct: 6,
    topUpEnabled: false,
    reservations: true,
    waitlist: true,
    cardColor: "ink",
    giftCardAmounts: [50, 100],
    menu: [
      { title: "Cocktails", items: [{ name: "Velvet old fashioned", price: 18, tag: "Signature" }, { name: "Smoked mezcal sour", price: 17 }] },
      { title: "Small plates", items: [{ name: "Truffle fries", price: 12 }, { name: "Wagyu sliders (2)", price: 19 }] },
    ],
  },
  {
    id: "pl_jade_garden",
    name: "Jade Garden Dim Sum",
    category: "restaurant",
    tagline: "Cantonese · Dim sum",
    priceRange: "$",
    description: "Carts every morning until 3, soup dumplings folded to order, and the best egg tarts in Flushing.",
    address: "136-20 Roosevelt Ave, Flushing, NY",
    neighborhood: "Flushing",
    city: "Queens",
    location: { lat: 40.7593, lng: -73.8297 },
    phone: "(718) 555-0109",
    email: "hello@jadegardendimsum.com",
    website: "jadegardendimsum.com",
    hours: hours("9:00 AM", "9:30 PM"),
    socials: { instagram: "@jadegardendimsum", rednote: "JadeGardenNYC" },
    logo: img("1496116218417-1a781b1c416c", 400, 400),
    cover: img("1563245372-f21724e3856d", 1200, 800),
    photos: [img("1496116218417-1a781b1c416c"), img("1529042410759-befb1204b468"), img("1585032226651-759b368d7246")],
    followers: 3120,
    checkIns: 8650,
    checkIns30d: 519,
    coinRatePct: 10,
    topUpEnabled: true,
    reservations: false,
    waitlist: true,
    cardColor: "teal",
    giftCardAmounts: [25, 50],
    menu: [{ title: "Dim sum", items: [{ name: "Soup dumplings (6)", price: 9, tag: "Popular" }, { name: "Har gow (4)", price: 7 }, { name: "Egg tarts (3)", price: 6 }] }],
  },
  {
    id: "pl_glow_nail_bar",
    name: "Glow Nail Bar",
    category: "nail_salon",
    tagline: "Nails · Brows · Waxing",
    priceRange: "$",
    description: "Quick, spotless and open late. Walk in for a gel refresh on the way home, or book the brow bar.",
    address: "31-08 Steinway St, Astoria, NY",
    neighborhood: "Astoria",
    city: "Queens",
    location: { lat: 40.7616, lng: -73.9171 },
    phone: "(718) 555-0137",
    email: "glow@glownailbar.com",
    website: "glownailbar.com",
    hours: hours("9:30 AM", "9:30 PM"),
    socials: { instagram: "@glownailbar", tiktok: "@glownailbar" },
    logo: img("1519014816548-bf5fe059798b", 400, 400),
    cover: img("1610992015732-2449b76344bc", 1200, 800),
    photos: [img("1604654894610-df63bc536371"), img("1519014816548-bf5fe059798b")],
    followers: 940,
    checkIns: 2260,
    checkIns30d: 207,
    coinRatePct: 8,
    topUpEnabled: false,
    reservations: true,
    waitlist: true,
    cardColor: "coral",
    giftCardAmounts: [],
    menu: [{ title: "Services", items: [{ name: "Gel refresh", price: 35 }, { name: "Brow shape & tint", price: 30 }, { name: "Classic pedicure", price: 38 }] }],
  },
  {
    id: "pl_serenity_spa",
    name: "Serenity Spa & Sauna",
    category: "spa",
    tagline: "Korean spa · Sauna · Scrubs",
    priceRange: "$$",
    description: "Six heated rooms, a cold plunge and the classic body scrub. Day passes include the jjimjilbang and the noodle bar.",
    address: "11-02 44th Rd, Long Island City, NY",
    neighborhood: "Long Island City",
    city: "Queens",
    location: { lat: 40.7488, lng: -73.9483 },
    phone: "(718) 555-0198",
    email: "visit@serenityspa.nyc",
    website: "serenityspa.nyc",
    hours: hours("8:00 AM", "11:00 PM"),
    socials: { instagram: "@serenityspa.nyc", youtube: "@serenityspanyc" },
    logo: img("1544161515-4ab6ce6db874", 400, 400),
    cover: img("1600334089648-b0d9d3028eb2", 1200, 800),
    photos: [img("1544161515-4ab6ce6db874"), img("1540555700478-4be289fbecef")],
    followers: 1460,
    checkIns: 3890,
    checkIns30d: 298,
    coinRatePct: 5,
    topUpEnabled: true,
    reservations: true,
    waitlist: false,
    cardColor: "green",
    giftCardAmounts: [60, 120],
    menu: [{ title: "Passes", items: [{ name: "Day pass", price: 60, tag: "Popular" }, { name: "Day pass + body scrub", price: 120 }, { name: "Evening pass (after 6 PM)", price: 45 }] }],
  },
];

// --- Happy hours & deals -----------------------------------------------------

// Tang Sushie's come from the business side (everything not ended); the rest are local.
/** Today, or `offset` days from it, as "YYYY-MM-DD" in local time (tonight-only deals, bookings). */
function localDay(offset = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

// The business side has no end date or written terms for an ongoing deal yet, so these are
// the customer-facing samples until the deal editor collects them.
const TANG_VALID_UNTIL: Record<string, string> = { d_2: "2027-01-31" };
const TANG_TERMS: Record<string, string[]> = {
  d_2: ["Ask for it by name at the counter", "Dine-in only", "One per member per visit", "Can't be combined with other deals"],
  d_3: ["Dine-in only", "While the flight menu lasts", "Can't be combined with other deals"],
};
// Customer side shows Tang Sushie's flash deal as its one scratch card; its secret menu item
// stays on the business side only (client request).
const tangDeals: PlaceDeal[] = mockDeals
  .filter((d) => d.status !== "ended" && d.active && d.kind !== "secret_menu")
  .map((d) => ({
    id: d.id,
    placeId: TANG,
    kind: d.kind,
    title: d.title,
    // A secret menu item is headlined as what it is. "Members only" is dropped from the schedule
    // line: every offer is redeemed by members, so none is labelled with it.
    highlight: d.kind === "secret_menu" && d.highlight === "OFF-MENU" ? "SECRET MENU" : (d.highlight ?? ""),
    offer: d.offer ?? d.title,
    schedule: d.schedule.replace(/^Members only\s*•\s*/i, "").replace(/^./, (c) => c.toUpperCase()),
    image: d.image ?? img("1553621042-f6e147245754"),
    liveNow: d.status === "live",
    thisWeek: d.status === "live",
    minSpend: d.minSpend,
    limit: d.redemptionLimit ? (d.kind === "happy_hour" ? `Up to ${d.redemptionLimit} per visit` : `First ${d.redemptionLimit} only`) : undefined,
    // A dated deal is valid until its window closes; ongoing ones carry a sample end date.
    validUntil: d.timing.type === "window" ? d.timing.endsAt.slice(0, 10) : TANG_VALID_UNTIL[d.id],
    terms: TANG_TERMS[d.id],
    // Tang Sushie hides its flash deals behind the scratch card.
    scratch: d.kind === "flash" || d.kind === "secret_menu",
  }));

export const mockPlaceDeals: PlaceDeal[] = [
  ...tangDeals,
  {
    id: "pd_bella_1",
    placeId: "pl_bella_nails",
    kind: "happy_hour",
    title: "Weekday glow hour",
    highlight: "20% OFF",
    offer: "20% off any gel manicure",
    schedule: "Mon – Thu • 10 AM – 1 PM",
    image: img("1610992015732-2449b76344bc", 400, 400),
    liveNow: true,
    thisWeek: true,
    limit: "One per visit",
  },
  {
    id: "pd_bella_2",
    placeId: "pl_bella_nails",
    kind: "secret_menu",
    title: "Off-menu chrome set",
    highlight: "FREE CHROME",
    offer: "Free chrome or cat-eye finish on any gel set",
    schedule: "Every day • while it lasts",
    image: img("1604654894610-df63bc536371", 400, 400),
    liveNow: true,
    thisWeek: true,
    limit: "One per member",
    validUntil: "2027-01-31",
    terms: ["With any full-price gel set", "Ask for it at booking or at the desk", "Can't be combined with other deals"],
    scratch: true,
  },
  {
    id: "pd_lotus_1",
    placeId: "pl_lotus_spa",
    kind: "limited_time",
    title: "Winter warm-up",
    highlight: "$99 MASSAGE",
    offer: "60-minute hot stone massage for $99",
    schedule: "Dec 1 – Jan 15",
    image: img("1544161515-4ab6ce6db874", 400, 400),
    liveNow: true,
    thisWeek: true,
    minSpend: 0,
  },
  {
    id: "pd_taco_1",
    placeId: "pl_brooklyn_taco",
    kind: "happy_hour",
    title: "Taco hour",
    highlight: "$2 TACOS",
    offer: "$2 al pastor tacos and $8 margaritas",
    schedule: "Every day • 4 PM – 6 PM",
    image: img("1613514785940-daed07799d9b", 400, 400),
    liveNow: true,
    thisWeek: true,
    limit: "Up to 6 tacos per visit",
  },
  {
    id: "pd_taco_2",
    placeId: "pl_brooklyn_taco",
    kind: "secret_menu",
    title: "Birria ramen",
    highlight: "SECRET MENU",
    offer: "Birria broth ramen with consommé",
    schedule: "Weekends • while it lasts",
    image: img("1599974579688-8dbdd335c77f", 400, 400),
    liveNow: false,
    thisWeek: true,
    validUntil: "2027-02-28",
    terms: ["Weekends only, while it lasts", "Dine-in only"],
    // Hidden behind the scratch card on Brooklyn Taco Co.'s profile.
    scratch: true,
  },
  {
    id: "pd_nonna_1",
    placeId: "pl_nonnas",
    kind: "flash",
    title: "Half-price bottles",
    highlight: "50% OFF",
    offer: "Half price on any bottle of wine with two pastas",
    schedule: "Tonight • 5 PM – 7 PM",
    image: img("1414235077428-338989a2e8c0", 400, 400),
    liveNow: false,
    thisWeek: true,
    limit: "First 20 tables",
    // A flash deal for tonight only.
    validUntil: localDay(),
    terms: ["Dine-in only", "With two pasta mains", "Can't be combined with other deals"],
    scratch: true,
  },
  {
    id: "pd_velvet_1",
    placeId: "pl_velvet_room",
    kind: "happy_hour",
    title: "Early hours",
    highlight: "$10 COCKTAILS",
    offer: "Any house cocktail for $10",
    schedule: "Tue – Fri • 5 PM – 7 PM",
    image: img("1551024709-8f23befc6f87", 400, 400),
    liveNow: true,
    thisWeek: true,
  },
  {
    id: "pd_jade_1",
    placeId: "pl_jade_garden",
    kind: "limited_time",
    title: "Lunar New Year preview",
    highlight: "FREE TARTS",
    offer: "Three egg tarts free with any order over $40",
    schedule: "Jan 2 – Jan 31",
    image: img("1529042410759-befb1204b468", 400, 400),
    liveNow: false,
    thisWeek: false,
    minSpend: 40,
  },
  {
    id: "pd_serenity_1",
    placeId: "pl_serenity_spa",
    kind: "happy_hour",
    title: "Night owl pass",
    highlight: "$35 PASS",
    offer: "Evening day pass for $35 after 8 PM",
    schedule: "Every day • 8 PM – 11 PM",
    image: img("1540555700478-4be289fbecef", 400, 400),
    liveNow: false,
    thisWeek: true,
  },
];

// --- Member offers -----------------------------------------------------------

function offerDetail(o: (typeof mockMemberPromotions)[number]["offer"]) {
  switch (o.type) {
    case "percent_off":
      return `${o.value}% off the bill`;
    case "amount_off":
      return `$${o.value} off the bill`;
    case "free_item":
      return `Free ${o.item.toLowerCase()}`;
    case "bonus_coins":
      return `${o.value} bonus coins`;
    case "coin_multiplier":
      return `${o.value}× coins`;
  }
}

const WEEKDAY = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const clock = (t?: string) => {
  if (!t) return "";
  const [h, m] = t.split(":").map(Number);
  const hh = h % 12 || 12;
  return `${hh}${m ? `:${String(m).padStart(2, "0")}` : ""} ${h < 12 ? "AM" : "PM"}`;
};

// Tile photos for Tang Sushie's member promotions, by title (the business side has no
// promotion photos yet).
const TANG_PROMO_IMAGES: Record<string, string> = {
  "Free sake on Tuesdays": img("1664477407933-dd42ed0c6c62", 500, 500),
  "Double coins at lunch": img("1579871494447-9811cf80d66c", 500, 500),
  "Miso soup with any lunch set": img("1547592166-23ac45744acd", 500, 500),
  "Christmas Eve tasting menu": img("1615361200098-9e630ec29b4e", 500, 500),
};

export const mockPlaceOffers: PlaceOffer[] = [
  ...mockMemberPromotions
    .filter((p) => p.active && (!p.endDate || p.endDate >= "2026-12-12"))
    .map((p) => ({
      id: p.id,
      placeId: TANG,
      image: TANG_PROMO_IMAGES[p.title] ?? img("1553621042-f6e147245754", 500, 500),
      title: p.title,
      detail: offerDetail(p.offer) + (p.minSpend ? ` · min spend $${p.minSpend}` : ""),
      schedule:
        p.kind === "holiday" && p.startDate
          ? `On ${new Date(p.startDate + "T12:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric" })}`
          : `${p.days ? p.days.map((d) => WEEKDAY[d]).join(", ") : "Every day"}${p.startTime ? ` · ${clock(p.startTime)} – ${clock(p.endTime)}` : ""}`,
    })),
  { id: "po_bella_1", placeId: "pl_bella_nails", title: "Birthday nail art", detail: "Free art on two nails in your birthday month", schedule: "Your birthday month", image: img("1604654894610-df63bc536371", 500, 500) },
  { id: "po_lotus_1", placeId: "pl_lotus_spa", title: "Sauna add-on", detail: "Free 30 minutes of cedar sauna with any massage", schedule: "Weekdays", image: img("1540555700478-4be289fbecef", 500, 500) },
  { id: "po_taco_1", placeId: "pl_brooklyn_taco", title: "Double coins Tuesday", detail: "2× coins on every bill", schedule: "Tue · all day", image: img("1613514785940-daed07799d9b", 500, 500) },
  { id: "po_nonna_1", placeId: "pl_nonnas", title: "Tiramisu on us", detail: "Free tiramisu for tables of four or more", schedule: "Sun – Thu", image: img("1571877227200-a0d98ea607e9", 500, 500) },
  { id: "po_jade_1", placeId: "pl_jade_garden", title: "Members' tea", detail: "Free pot of jasmine tea", schedule: "Every day", image: img("1564890369478-c89ca6d9cde9", 500, 500) },
];

// --- Vouchers ----------------------------------------------------------------

// Coupon photos for Tang Sushie's vouchers (the business side has no voucher photos yet).
const TANG_VOUCHER_IMAGES: Record<string, string> = {
  v_1: img("1553621042-f6e147245754", 500, 500),
  v_2: img("1617196034796-73dfa7b1fd56", 500, 500),
};

export const mockPlaceVouchers: PlaceVoucher[] = [
  ...mockVouchers
    .filter((v) => v.status === "active")
    .map((v) => ({
      id: v.id,
      placeId: TANG,
      title: v.title,
      kind: v.kind,
      price: v.price,
      value: v.value,
      validity: v.validity,
      validDays: v.validDays,
      validUntil: v.validUntil,
      conditions: v.conditions,
      image: TANG_VOUCHER_IMAGES[v.id],
    })),
  { id: "pv_bella_1", placeId: "pl_bella_nails", title: "$60 for $50 nail voucher", kind: "paid", price: 50, value: 60, validity: "Valid 60 days from purchase", validDays: 60 },
  { id: "pv_bella_2", placeId: "pl_bella_nails", title: "Free nail art on two nails", kind: "free", value: 10, validity: "Valid 30 days", validDays: 30, conditions: "With any gel manicure" },
  { id: "pv_lotus_1", placeId: "pl_lotus_spa", title: "Couples massage voucher", kind: "paid", price: 230, value: 280, validity: "Valid 6 months from purchase", validDays: 180, conditions: "Weekdays only" },
  { id: "pv_nonna_1", placeId: "pl_nonnas", title: "$50 for $40 dinner voucher", kind: "paid", price: 40, value: 50, validity: "Valid 90 days from purchase", validDays: 90 },
  { id: "pv_serenity_1", placeId: "pl_serenity_spa", title: "Free cold plunge session", kind: "free", value: 15, validity: "Valid 30 days", validDays: 30, conditions: "With a day pass" },
];

// --- Posts -------------------------------------------------------------------

const TANG_POST_PHOTOS = [img("1579871494447-9811cf80d66c", 900, 900), img("1617196034796-73dfa7b1fd56", 900, 900), img("1615361200098-9e630ec29b4e", 900, 900), img("1553621042-f6e147245754", 900, 900)];
// Sample clips for video posts (hosted, ~1–6 MB each), cycled in order.
const CLIPS = [
  "https://videos.pexels.com/video-files/8908335/8908335-sd_540_960_25fps.mp4",
  "https://videos.pexels.com/video-files/13929685/13929685-sd_540_960_24fps.mp4",
  "https://videos.pexels.com/video-files/7440200/7440200-sd_506_960_25fps.mp4",
];
const voucherIdFor = (title?: string) => (title ? mockVouchers.find((v) => v.title === title && v.status === "active")?.id : undefined);

// Tang Sushie's are its own business posts: the first five, photos and videos as posted.
export const mockPlacePosts: PlacePost[] = [
  ...mockBusinessPosts.slice(0, 5).map((p, i) => ({
    id: p.id,
    placeId: TANG,
    kind: p.kind,
    caption: p.caption,
    image: TANG_POST_PHOTOS[i % TANG_POST_PHOTOS.length],
    video: p.kind === "video" ? CLIPS[mockBusinessPosts.filter((x) => x.kind === "video").indexOf(p) % CLIPS.length] : undefined,
    time: p.time,
    likes: p.likes,
    voucherId: voucherIdFor(p.linkedVoucher),
    sponsored: !!p.sponsoredDaysLeft,
  })),
  { id: "pp_taco_reel", placeId: "pl_brooklyn_taco", kind: "video", caption: "Pressing tortillas to order, all day Saturday.", image: img("1565299585323-38d6b0865b47", 900, 900), video: CLIPS[2], time: "6h ago", likes: 634 },
  { id: "pp_bella_1", placeId: "pl_bella_nails", kind: "photo", caption: "Chrome French for the holidays. Book the glow hour and save 20%.", image: img("1604654894610-df63bc536371", 900, 900), time: "3h ago", likes: 241 },
  { id: "pp_lotus_1", placeId: "pl_lotus_spa", kind: "photo", caption: "The cedar sauna is open late all December. Tea's on us.", image: img("1540555700478-4be289fbecef", 900, 900), time: "5h ago", likes: 158, voucherId: "pv_lotus_1" },
  { id: "pp_taco_1", placeId: "pl_brooklyn_taco", kind: "photo", caption: "Birria Saturdays are back. Get here before noon.", image: img("1565299585323-38d6b0865b47", 900, 900), time: "Yesterday", likes: 517, sponsored: true },
  { id: "pp_nonna_1", placeId: "pl_nonnas", kind: "photo", caption: "Nonna rolled 300 tortellini this morning. Sunday sauce, all week.", image: img("1555949258-eb67b1ef0ceb", 900, 900), time: "Yesterday", likes: 302, voucherId: "pv_nonna_1" },
  { id: "pp_velvet_1", placeId: "pl_velvet_room", kind: "photo", caption: "Friday: the Leon Mars Trio, 9 PM. Tickets in the app.", image: img("1514933651103-005eec06c04b", 900, 900), time: "2 days ago", likes: 189 },
  { id: "pp_jade_1", placeId: "pl_jade_garden", kind: "photo", caption: "Soup dumplings, folded to order. Carts until 3.", image: img("1563245372-f21724e3856d", 900, 900), time: "3 days ago", likes: 276 },
  { id: "pp_serenity_1", placeId: "pl_serenity_spa", kind: "photo", caption: "Cold plunge, hot room, repeat. Night owl passes from 8 PM.", image: img("1600334089648-b0d9d3028eb2", 900, 900), time: "4 days ago", likes: 133 },
];

// --- Events & tickets ---------------------------------------------------------

export const mockPlaceEvents: PlaceEvent[] = [
  // Published and finished ones: past events stay so old tickets can still show theirs.
  ...mockEvents
    .filter((e) => e.status === "published" || e.status === "past")
    .map((e) => ({
      id: e.id,
      placeId: TANG,
      title: e.title,
      description: e.description,
      kind: "food" as const,
      date: e.date,
      startTime: e.startTime,
      endTime: e.endTime,
      venue: e.venue,
      address: e.address ?? mockPlaces[0].address,
      price: e.ticketPrice,
      ticketsLeft: e.ticketsTotal - e.ticketsSold,
      ticketsTotal: e.ticketsTotal,
      cover: e.photos?.[0] ?? mockPlaces[0].cover,
    })),
  {
    id: "pe_velvet_jazz",
    placeId: "pl_velvet_room",
    title: "Live Jazz: Leon Mars Trio",
    description: "Two sets from the Leon Mars Trio in the back room. Ticket includes a welcome cocktail; small plates all night.",
    kind: "music",
    date: "2026-12-23",
    startTime: "21:00",
    endTime: "23:30",
    venue: "The Velvet Room",
    address: "209 E 7th St, New York, NY",
    price: 30,
    ticketsLeft: 14,
    ticketsTotal: 60,
    cover: img("1415201364774-f6f0bb35f28f", 1200, 800),
  },
  {
    id: "pe_lotus_soundbath",
    placeId: "pl_lotus_spa",
    title: "Candlelit Sound Bath & Tea",
    description: "An hour of crystal bowls and gongs in the relaxation room, then a tea ceremony. Mats and blankets provided.",
    kind: "wellness",
    date: "2026-12-24",
    startTime: "19:00",
    endTime: "20:30",
    venue: "Lotus Day Spa",
    address: "88 Prince St, New York, NY",
    price: 45,
    ticketsLeft: 6,
    ticketsTotal: 20,
    cover: img("1544161515-4ab6ce6db874", 1200, 800),
  },
  {
    id: "pe_nonna_pasta",
    placeId: "pl_nonnas",
    title: "Pasta-Making Class with Nonna",
    description: "Roll tagliatelle and fold tortellini by hand, then sit down to eat what you made with a glass of wine.",
    kind: "class",
    date: "2027-01-09",
    startTime: "14:00",
    endTime: "16:30",
    venue: "Nonna's Trattoria",
    address: "27 Bedford St, New York, NY",
    price: 75,
    ticketsLeft: 9,
    ticketsTotal: 16,
    cover: img("1556761223-4c4282c73f77", 1200, 800),
  },
  {
    id: "pe_bella_art",
    placeId: "pl_bella_nails",
    title: "Holiday Nail Art Night",
    description: "Learn three festive designs from our lead artist, prosecco included. Bring a friend, leave with ten finished nails.",
    kind: "class",
    date: "2026-12-26",
    startTime: "18:30",
    endTime: "20:30",
    venue: "Bella Nails & Lash",
    address: "142 Orchard St, New York, NY",
    price: 40,
    ticketsLeft: 11,
    ticketsTotal: 18,
    cover: img("1632345031435-8727f6897d53", 1200, 800),
  },
  {
    id: "pe_taco_nye",
    placeId: "pl_brooklyn_taco",
    title: "Taco & Mezcal New Year's Party",
    description: "DJ from 9, a taco bar all night and a mezcal toast at midnight. Ticket includes two drinks.",
    kind: "party",
    date: "2026-12-31",
    startTime: "21:00",
    endTime: "01:00",
    venue: "Brooklyn Taco Co.",
    address: "301 Kent Ave, Brooklyn, NY",
    price: 55,
    ticketsLeft: 42,
    ticketsTotal: 120,
    cover: img("1492684223066-81342ee5ff30", 1200, 800),
  },
];

/** Codes that work at checkout: Tang Sushie's live promo codes and influencer referral codes. */
export const mockEventPromos: EventPromo[] = [
  ...mockPromoCodes.filter((c) => c.active).map((c) => ({ code: c.code, eventId: c.eventId, type: c.discountType, amount: c.amount })),
  ...mockEventInfluencers.filter((i) => i.status === "approved").map((i) => ({ code: i.code, eventId: i.eventId, type: "referral" as const, amount: 0, influencer: i.handle })),
  { code: "JAZZ10", eventId: "pe_velvet_jazz", type: "percent", amount: 10 },
];

// --- The demo customer ---------------------------------------------------------

const maya = mockCustomers.find((c) => c.id === "c_1")!;

export const mockCustomerProfile: CustomerProfile = {
  name: maya.name,
  email: maya.email,
  phone: maya.phone,
  birthday: "1996-12-04",
  city: "New York",
  language: "en",
};

export const mockMemberships: Membership[] = [
  {
    placeId: TANG,
    memberNo: "TS-004812",
    since: maya.joined,
    coins: maya.coins,
    expiring: { coins: 10, on: "Sep 12, 2027" },
    wallet: 110,
    history: [
      { id: "mm_t0", kind: "topup", amount: 110, date: "Dec 1", note: "Paid $100 · +$10 bonus" },
      ...mockCustomerCoinHistory
        .filter((e) => e.customerId === maya.id)
        .map((e) => ({ id: e.id, kind: e.kind, coins: e.coins, bill: e.bill, date: e.date, note: e.note ?? (e.branch ? `${mockBusiness.name} · ${e.branch}` : undefined) })),
    ],
  },
  {
    placeId: "pl_bella_nails",
    memberNo: "BN-001377",
    since: "Jun 2026",
    coins: 18,
    wallet: 0,
    history: [
      { id: "mm_b1", kind: "earn", coins: 5, bill: 65, date: "Nov 20" },
      { id: "mm_b2", kind: "earn", coins: 4, bill: 55, date: "Oct 29" },
      { id: "mm_b3", kind: "bonus", coins: 9, date: "Jun 14", note: "Welcome bonus" },
    ],
  },
  {
    placeId: "pl_lotus_spa",
    memberNo: "LD-000624",
    since: "Jan 2026",
    coins: 12,
    expiring: { coins: 5, on: "Dec 31, 2026" },
    wallet: 0,
    history: [
      { id: "mm_l1", kind: "earn", coins: 7, bill: 140, date: "Oct 4" },
      { id: "mm_l2", kind: "redeem", coins: 10, bill: 120, date: "Jul 19" },
      { id: "mm_l3", kind: "earn", coins: 6, bill: 120, date: "Jul 19" },
      { id: "mm_l4", kind: "earn", coins: 9, bill: 190, date: "Jan 3" },
    ],
  },
];

export const mockOwnedVouchers: OwnedVoucher[] = [
  {
    id: "ov_1",
    voucherId: "v_1",
    placeId: TANG,
    title: "$125 for $100 dinner voucher",
    value: 125,
    paid: 100,
    code: "SPK-V-7731-TS",
    status: "active",
    bought: "Nov 28",
    validUntil: "Feb 26, 2027",
    conditions: "Dinner only · not on Omakase Night",
  },
  {
    id: "ov_3",
    voucherId: "pv_lotus_1",
    placeId: "pl_lotus_spa",
    title: "Couples massage voucher",
    value: 280,
    paid: 230,
    code: "SPK-V-5512-LD",
    status: "active",
    bought: "Dec 5",
    validUntil: "Jun 3, 2027",
    conditions: "Weekdays only",
  },
  {
    id: "ov_4",
    voucherId: "pv_nonna_1",
    placeId: "pl_nonnas",
    title: "$50 for $40 dinner voucher",
    value: 50,
    paid: 40,
    code: "SPK-V-9034-NT",
    status: "active",
    bought: "Dec 11",
    validUntil: "Mar 11, 2027",
  },
  {
    id: "ov_2",
    voucherId: "pv_bella_2",
    placeId: "pl_bella_nails",
    title: "Free nail art on two nails",
    value: 10,
    paid: 0,
    code: "SPK-V-2290-BN",
    status: "redeemed",
    bought: "Oct 20",
    validUntil: "Nov 19, 2026",
    conditions: "With any gel manicure",
  },
  {
    id: "ov_5",
    voucherId: "pv_serenity_1",
    placeId: "pl_serenity_spa",
    title: "Free cold plunge session",
    value: 15,
    paid: 0,
    code: "SPK-V-4481-SS",
    status: "expired",
    bought: "Oct 2",
    validUntil: "Nov 1, 2026",
    conditions: "With a day pass",
  },
];

/** Three still to be claimed (two sent to Maya, one she sent) show on Activity; the claimed one is under View all. */
export const mockGiftCardsOwned: GiftCard[] = [
  { id: "gc_r1", placeId: "pl_lotus_spa", amount: 100, code: "LOTUS-GIFT-4421", direction: "received", person: "Jordan Lee", message: "Happy birthday! Go relax 💆", date: "Dec 4", status: "pending" },
  { id: "gc_r2", placeId: "pl_bella_nails", amount: 40, code: "BELLA-GIFT-2093", direction: "received", person: "Priya Shah", message: "Treat yourself before the holidays ✨", date: "Dec 12", status: "pending" },
  { id: "gc_s2", placeId: "pl_nonnas", amount: 75, code: "NONNA-GIFT-7716", direction: "sent", person: "Sofia Martinez", contact: "sofia.m@example.com", message: "Happy housewarming! Pasta night on me 🍝", date: "Dec 9", status: "pending" },
  { id: "gc_s1", placeId: TANG, amount: 50, code: "TANG-GIFT-1187", direction: "sent", person: "Alex Chen", contact: "alex.c@example.com", message: "Dinner's on me!", date: "Nov 21", status: "claimed" },
  { id: "gc_r3", placeId: "pl_jade_garden", amount: 30, code: "JADE-GIFT-5502", direction: "received", person: "Marcus Webb", message: "For the soup dumplings 🥟", date: "Dec 2", status: "claimed" },
  { id: "gc_r4", placeId: "pl_serenity_spa", amount: 60, code: "SRN-GIFT-9814", direction: "received", person: "Ava Thompson", message: "Go unwind before the holidays", date: "Nov 10", status: "redeemed" },
  { id: "gc_s3", placeId: "pl_velvet_room", amount: 40, code: "VLVT-GIFT-3360", direction: "sent", person: "Diego Ramirez", contact: "diego.r@example.com", message: "Drinks on me this round!", date: "Nov 2", status: "redeemed" },
];

/** Dated from today, so the demo always has some coming up and some past. */
export const mockBookings: Booking[] = [
  { id: "bk_1", placeId: TANG, date: localDay(2), time: "19:30", party: 4, status: "upcoming", pending: true, request: "Counter seats if possible", confirmation: "TS-R-5521" },
  { id: "bk_2", placeId: "pl_lotus_spa", date: localDay(4), time: "14:00", party: 1, status: "upcoming", request: "Deep tissue, 60 min", confirmation: "LD-R-0907" },
  { id: "bk_5", placeId: "pl_bella_nails", date: localDay(7), time: "11:30", party: 1, status: "upcoming", request: "Gel manicure", confirmation: "BN-R-2264" },
  { id: "bk_6", placeId: "pl_nonnas", date: localDay(12), time: "20:00", party: 2, status: "upcoming", request: "Window table", confirmation: "NT-R-3398" },
  { id: "bk_7", placeId: "pl_jade_garden", date: localDay(-9), time: "13:00", party: 3, status: "completed", confirmation: "JG-R-1450" },
  { id: "bk_3", placeId: "pl_nonnas", date: localDay(-25), time: "20:00", party: 2, status: "completed", confirmation: "NT-R-3310" },
  { id: "bk_4", placeId: "pl_velvet_room", date: localDay(-39), time: "21:00", party: 3, status: "cancelled", confirmation: "VR-R-1182" },
];

const mayaTicket = mockTickets.find((t) => t.holder === maya.name);

export const mockOwnedTickets: OwnedTicket[] = [
  ...(mayaTicket
    ? [
        {
          id: "ot_1",
          eventId: mayaTicket.eventId,
          qty: 1,
          paid: (mockEvents.find((e) => e.id === mayaTicket.eventId)?.ticketPrice ?? 0) - 10,
          promoCode: mayaTicket.promoCode,
          discount: 10,
          codes: [mayaTicket.code],
          status: mayaTicket.status,
          bought: mayaTicket.boughtAt ?? "Dec 7",
          email: maya.email,
        },
      ]
    : []),
  {
    id: "ot_2",
    eventId: "evt_4",
    qty: 2,
    paid: 110,
    codes: ["SPK-HRW-0410", "SPK-HRW-0411"],
    status: "used",
    bought: "Nov 2",
    email: maya.email,
  },
  {
    id: "ot_3",
    eventId: "evt_5",
    qty: 1,
    paid: 145,
    codes: ["SPK-NYE-5001"],
    status: "valid",
    bought: "Dec 15",
    email: maya.email,
  },
  {
    id: "ot_4",
    eventId: "evt_2",
    qty: 1,
    paid: 35,
    codes: ["SPK-SAK-0217"],
    status: "used",
    bought: "Dec 10",
    email: maya.email,
  },
  {
    id: "ot_5",
    eventId: "pe_bella_art",
    qty: 2,
    paid: 80,
    codes: ["SPK-BNA-9901", "SPK-BNA-9902"],
    status: "used",
    bought: "Dec 8",
    email: maya.email,
  },
  {
    id: "ot_6",
    eventId: "pe_taco_nye",
    qty: 2,
    paid: 110,
    codes: ["SPK-TNY-3301", "SPK-TNY-3302"],
    status: "valid",
    bought: "Dec 16",
    email: maya.email,
  },
  {
    id: "ot_7",
    eventId: "pe_nonna_pasta",
    qty: 1,
    paid: 75,
    codes: ["SPK-NPC-6604"],
    status: "valid",
    bought: "Dec 18",
    email: maya.email,
  },
  {
    id: "ot_8",
    eventId: "pe_lotus_soundbath",
    qty: 1,
    paid: 45,
    codes: ["SPK-LSB-7720"],
    status: "valid",
    bought: "Dec 14",
    email: maya.email,
  },
];

export const mockMemories: Memory[] = [
  { id: "me_1", placeId: TANG, uri: img("1579871494447-9811cf80d66c", 600, 600), by: "Jordan L.", date: "Dec 10" },
  { id: "me_2", placeId: TANG, uri: img("1617196034796-73dfa7b1fd56", 600, 600), by: maya.name, mine: true, date: "Dec 3" },
  { id: "me_3", placeId: TANG, uri: img("1615361200098-9e630ec29b4e", 600, 600), by: "Priya S.", date: "Nov 30" },
  { id: "me_4", placeId: TANG, uri: img("1553621042-f6e147245754", 600, 600), by: "Marcus W.", date: "Nov 26" },
  { id: "me_5", placeId: TANG, uri: img("1664477407933-dd42ed0c6c62", 600, 600), by: "Hannah K.", date: "Nov 22" },
  { id: "me_6", placeId: "pl_bella_nails", uri: img("1604654894610-df63bc536371", 600, 600), by: maya.name, mine: true, date: "Nov 20" },
  { id: "me_7", placeId: "pl_bella_nails", uri: img("1610992015732-2449b76344bc", 600, 600), by: "Lena O.", date: "Nov 18" },
  { id: "me_8", placeId: "pl_brooklyn_taco", uri: img("1565299585323-38d6b0865b47", 600, 600), by: "Diego R.", date: "Dec 6" },
  { id: "me_9", placeId: "pl_nonnas", uri: img("1555949258-eb67b1ef0ceb", 600, 600), by: maya.name, mine: true, date: "Nov 28" },
  { id: "me_10", placeId: "pl_lotus_spa", uri: img("1540555700478-4be289fbecef", 600, 600), by: "Ava T.", date: "Dec 1" },
  { id: "me_11", placeId: "pl_brooklyn_taco", uri: img("1599974579688-8dbdd335c77f", 600, 600), by: maya.name, mine: true, date: "Dec 6" },
  { id: "me_12", placeId: "pl_velvet_room", uri: img("1551024709-8f23befc6f87", 600, 600), by: maya.name, mine: true, date: "Nov 15" },
  { id: "me_13", placeId: "pl_velvet_room", uri: img("1572116469696-31de0f17cc34", 600, 600), by: "Marcus W.", date: "Nov 9" },
  { id: "me_14", placeId: "pl_jade_garden", uri: img("1529042410759-befb1204b468", 600, 600), by: "Hannah K.", date: "Dec 2" },
  { id: "me_15", placeId: "pl_serenity_spa", uri: img("1544161515-4ab6ce6db874", 600, 600), by: "Priya S.", date: "Nov 24" },
  { id: "me_16", placeId: "pl_glow_nail_bar", uri: img("1519014816548-bf5fe059798b", 600, 600), by: maya.name, mine: true, date: "Oct 30" },
  { id: "me_17", placeId: TANG, uri: img("1611143669185-af224c5e3252", 600, 600), by: "Sofia M.", date: "Dec 14" },
  { id: "me_18", placeId: TANG, uri: img("1562158070-6a1c8de50c30", 600, 600), by: maya.name, mine: true, date: "Dec 12" },
  { id: "me_19", placeId: TANG, uri: img("1584583570840-0a3d88497f56", 600, 600), by: "Alex Chen", date: "Dec 9" },
  { id: "me_20", placeId: TANG, uri: img("1546069901-ba9599a7e63c", 600, 600), by: "Lena O.", date: "Dec 5" },
  { id: "me_21", placeId: TANG, uri: img("1569718212165-3a8278d5f624", 600, 600), by: "Diego R.", date: "Nov 18" },
  { id: "me_22", placeId: TANG, uri: img("1611143669185-c3277e9c20c1", 600, 600), by: maya.name, mine: true, date: "Nov 8" },
  { id: "me_23", placeId: TANG, uri: img("1553621042-6c6c0062e9a4", 600, 600), by: maya.name, mine: true, date: "Oct 25" },
  { id: "me_24", placeId: TANG, uri: img("1611143669185-7d2a1a8fb6b1", 600, 600), by: maya.name, mine: true, date: "Oct 11" },
];

/** Businesses the demo customer follows, and posts / deals she has saved. */
export const mockFollowing = [TANG, "pl_bella_nails", "pl_lotus_spa", "pl_nonnas"];
/** In the order saved (oldest first): a mix of photos and reels across businesses. */
export const mockSavedPosts = ["pp_serenity_1", "bp_1", "pp_velvet_1", "bp_5", "pp_nonna_1", "pp_taco_reel", "pp_jade_1", "bp_2", "pp_lotus_1"];
export const mockSavedDeals = ["d_1", "pd_velvet_1"];

/** Check-ins the demo customer has made, per business. */
export const mockMyCheckIns: Record<string, number> = { [TANG]: 31, pl_bella_nails: 6, pl_lotus_spa: 4, pl_nonnas: 3 };

export const mockCustomerNotifications: CustomerNotification[] = [
  { id: "n_1", kind: "deal", title: "Sushi Happy Hour is on", detail: "Tang Sushie · $5 hand rolls until 6 PM", time: "12m ago", placeId: TANG, read: false },
  { id: "n_2", kind: "coins", title: "You earned 9 coins", detail: "Tang Sushie · on a $92 bill", time: "2h ago", placeId: TANG, read: false },
  { id: "n_3", kind: "ticket", title: "Omakase Night is tonight", detail: "Doors at 8 PM · your ticket is in Events", time: "5h ago", eventId: "evt_1", read: false },
  { id: "n_4", kind: "gift", title: "Jordan sent you a gift card", detail: "$100 at Lotus Day Spa", time: "Dec 4", placeId: "pl_lotus_spa", read: true },
  { id: "n_5", kind: "offer", title: "Free sake on Tuesdays", detail: "A members' offer at Tang Sushie", time: "Dec 2", placeId: TANG, read: true },
  { id: "n_6", kind: "booking", title: "Table confirmed", detail: `Tang Sushie · ${new Date(localDay(2) + "T12:00:00").toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })} at 7:30 PM, 4 guests`, time: "Dec 1", placeId: TANG, read: true },
];

// --- Chats ---------------------------------------------------------------------------------

/** The demo customer's chats with businesses, by place id (Tang Sushie's is about her booking). */
export const mockChats: Record<string, ChatMessage[]> = {
  [TANG]: [
    { id: "cm_1", from: "me", text: "Hi! Could we sit at the counter for our booking tomorrow?", at: "Yesterday 4:05 PM" },
    { id: "cm_2", from: "business", text: "Hi Maya, of course. Four counter seats are held for you at 7:30. See you then!", at: "Yesterday 4:18 PM" },
  ],
};
