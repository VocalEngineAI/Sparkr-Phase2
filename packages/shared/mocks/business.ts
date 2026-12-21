import type { Branch, Business, MenuSection, OpeningHours } from "../types";

/** Hosted sample photos (Unsplash), until uploads come with the backend. */
export const samplePhoto = (id: string, w = 900, h = 600) => `https://images.unsplash.com/photo-${id}?w=${w}&h=${h}&q=70&auto=format&fit=crop`;

export const mockBusiness: Business = {
  id: "biz_tang_sushie",
  name: "Tang Sushie",
  category: "restaurant",
  cuisine: "Japanese · Sushi",
  ownerName: "Kenny Moy",
  payoutsConnected: true,
  ownerFirstName: "Kenny",
  ownerEmail: "kenny@tangsushie.com",
  ownerPhone: "(917) 555-0132",
  address: "214 Grand St",
  city: "New York, NY 10013",
  phone: "(212) 555-0148",
  email: "hello@tangsushie.com",
  website: "tangsushie.com",
  description:
    "Neighbourhood omakase and hand rolls in Chinatown. Fish flown in daily, sake on tap, and a counter seat for every regular.",
  priceRange: "$$$",
  walletBalance: 1482.5,
  googleRating: 4.7,
  googleReviewCount: 386,
  memberCount: 1248,
  coinsOutstanding: 3920,
  logo: samplePhoto("1617196034796-73dfa7b1fd56", 400, 400),
  cover: samplePhoto("1553621042-f6e147245754", 1200, 800),
  photos: [samplePhoto("1579871494447-9811cf80d66c"), samplePhoto("1617196034796-73dfa7b1fd56"), samplePhoto("1615361200098-9e630ec29b4e"), samplePhoto("1664477407933-dd42ed0c6c62")],
};

/** The itemized form of Tang Sushie's menu; the business's own editor uploads it as photo
 *  pages instead (see `MENU_LABEL` in BusinessProfileScreen), but the customer app's Menu
 *  section needs structured items, so this is the one place that data lives. */
export const mockMenu: MenuSection[] = [
  {
    title: "Hand rolls",
    items: [
      { name: "Toro scallion", price: 9, tag: "Popular" },
      { name: "Spicy tuna", price: 7 },
      { name: "Yellowtail jalapeño", price: 8 },
      { name: "Torched salmon", price: 8, description: "Yuzu kosho, sesame" },
    ],
  },
  {
    title: "Omakase",
    items: [
      { name: "Chef's 12-piece", price: 85, description: "Counter only, fish flown in daily" },
      { name: "Chef's 18-piece", price: 125, tag: "Signature" },
    ],
  },
  {
    title: "Sake & drinks",
    items: [
      { name: "House sake (glass)", price: 9 },
      { name: "Niigata sake flight", price: 18, description: "Three pours" },
      { name: "Yuzu highball", price: 13 },
    ],
  },
];

export const mockBranches: Branch[] = [
  {
    id: "br_1",
    name: "Tang Sushie · Grand St",
    address: "214 Grand St, New York, NY",
    isMain: true,
    special: [
      { id: "sp_1", date: "2026-12-24", label: "Christmas Eve", closed: false, open: "5:00 PM", close: "9:00 PM" },
      { id: "sp_2", date: "2026-12-25", label: "Christmas Day", closed: true },
    ],
  },
  { id: "br_2", name: "Tang Sushie · Williamsburg", address: "88 Bedford Ave, Brooklyn, NY" },
];

export const mockOpeningHours: OpeningHours[] = [
  { day: "Monday", closed: true },
  { day: "Tuesday", open: "5:00 PM", close: "10:30 PM" },
  { day: "Wednesday", open: "5:00 PM", close: "10:30 PM" },
  { day: "Thursday", open: "5:00 PM", close: "10:30 PM" },
  { day: "Friday", open: "5:00 PM", close: "11:30 PM" },
  { day: "Saturday", open: "12:00 PM", close: "11:30 PM" },
  { day: "Sunday", open: "12:00 PM", close: "9:30 PM" },
];
