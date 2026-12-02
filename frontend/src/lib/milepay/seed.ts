// Demo data. The timeline is written in 2026 dates and shifted so that TEMPLATE_NOW lands on the
// moment the data is seeded: the demo always looks "current" (6 months of releases, the latest
// events a few hours ago). EditSide's contract #0042 keeps the homepage's numbers.
import { DB_VERSION } from "./constants";
import { append, defaultDeliverable, deliverableLabel } from "./engine";
import { taxFor } from "./tax";
import type {
  ChangeRequest,
  Contract,
  CountryCode,
  Deliverable,
  LedgerEvent,
  MilePayDB,
  Milestone,
  RequestLogEntry,
  Role,
  User,
  WorkType,
} from "./types";

/** The template's "now". Every template date is shifted by (seed time − this). */
const TEMPLATE_NOW = Date.parse("2026-12-01T09:00:00Z");

/** A demo account as shown on /signin (static: safe to render on the server). */
export interface DemoAccount {
  id: string;
  name: string;
  avatar?: string;
  /** The person behind the account ("Sara Collins, Head of production"). */
  contact?: string;
  email: string;
  role: Role;
  /** One line under the name on /signin. */
  blurb: string;
}

type SeedUser = Omit<User, "createdAt" | "onboarded" | "demo"> & { blurb: string };

const USERS: SeedUser[] = [
  // ---- freelancers ----
  {
    id: "es",
    name: "EditSide Studio",
    email: "hello@editside.example",
    role: "freelancer",
    country: "PK",
    city: "Lahore",
    workType: "video",
    teamSize: 4,
    pseb: "PSEB 21837",
    platforms: ["youtube", "instagram", "linkedin", "whatsapp"],
    payout: "bank",
    avatar: "/milepay/avatars/hamza-editside.webp",
    contact: { name: "Hamza Raza", title: "Studio lead", avatar: "/milepay/avatars/hamza-editside.webp" },
    team: [
      { name: "Hamza Raza", title: "Studio lead", avatar: "/milepay/avatars/hamza-editside.webp" },
      { name: "Mei Lin", title: "Colourist", avatar: "/milepay/avatars/mei.webp" },
      { name: "Noah Clarke", title: "Editor", avatar: "/milepay/avatars/noah.webp" },
      { name: "Priya Shah", title: "Motion designer", avatar: "/milepay/avatars/priya.webp" },
    ],
    blurb: "Video agency · Lahore · team of 4 · PSEB registered",
  },
  {
    id: "ak",
    name: "Ayesha Khan",
    email: "ayesha@ayeshakhan.example",
    role: "freelancer",
    country: "PK",
    city: "Karachi",
    workType: "designer",
    teamSize: 1,
    pseb: "PSEB 30412",
    platforms: ["behance", "dribbble", "linkedin", "instagram"],
    payout: "payoneer",
    avatar: "/milepay/avatars/ayesha-khan.webp",
    blurb: "UI/UX designer · Karachi · solo · PSEB registered",
  },
  {
    id: "ba",
    name: "Bilal Ahmed",
    email: "bilal@bilalahmed.example",
    role: "freelancer",
    country: "PK",
    city: "Islamabad",
    workType: "developer",
    teamSize: 1,
    pseb: "",
    platforms: ["github", "linkedin", "upwork"],
    payout: "jazzcash",
    avatar: "/milepay/avatars/bilal-ahmed.webp",
    blurb: "Full stack developer · Islamabad · solo · not PSEB registered",
  },
  {
    id: "hs",
    name: "Hira Siddiqui",
    email: "hira@hirawrites.example",
    role: "freelancer",
    country: "PK",
    city: "Lahore",
    workType: "writer",
    teamSize: 1,
    pseb: "PSEB 33190",
    platforms: ["upwork", "linkedin", "fiverr"],
    payout: "payoneer",
    avatar: "/milepay/avatars/hira-writer.webp",
    blurb: "Writer and translator · Lahore · solo · PSEB registered",
  },
  {
    id: "fq",
    name: "Faisal Qureshi",
    email: "faisal@faisalgrowth.example",
    role: "freelancer",
    country: "PK",
    city: "Karachi",
    workType: "marketer",
    teamSize: 1,
    pseb: "PSEB 34027",
    platforms: ["linkedin", "instagram", "facebook"],
    payout: "bank",
    avatar: "/milepay/avatars/faisal-marketer.webp",
    blurb: "Performance marketer · Karachi · solo · PSEB registered",
  },
  {
    id: "ma",
    name: "Maryam Ali",
    email: "maryam@maryamali.example",
    role: "freelancer",
    country: "PK",
    city: "Islamabad",
    workType: "photographer",
    teamSize: 1,
    pseb: "PSEB 35514",
    platforms: ["instagram", "behance", "whatsapp"],
    payout: "jazzcash",
    avatar: "/milepay/avatars/maryam-photo.webp",
    blurb: "Photographer · Islamabad · solo · PSEB registered",
  },
  // ---- clients ----
  { id: "nm", platforms: ["linkedin", "youtube"], name: "Northwind Media", email: "ops@northwind.example", role: "client", country: "US", city: "New York", hiresFor: ["video", "designer", "developer", "writer"], contact: { name: "Sara Collins", title: "Head of production", avatar: "/milepay/avatars/sara-northwind.webp" }, blurb: "YouTube network · USA · export" },
  { id: "ls", platforms: ["linkedin", "x"], name: "Lumen Studios", email: "team@lumen.example", role: "client", country: "GB", city: "London", hiresFor: ["video", "designer", "writer"], contact: { name: "James Hart", title: "Producer", avatar: "/milepay/avatars/james-lumen.webp" }, blurb: "Podcast studio · UK · export" },
  { id: "kt", platforms: ["instagram", "whatsapp"], name: "Karachi Threads", email: "hello@karachithreads.example", role: "client", country: "PK", city: "Karachi", hiresFor: ["video", "designer", "marketer", "photographer"], contact: { name: "Zara Malik", title: "Brand manager", avatar: "/milepay/avatars/zara-karachi-threads.webp" }, blurb: "Clothing brand · Pakistan · domestic" },
  { id: "bm", platforms: ["youtube", "linkedin"], name: "Brightside Media", email: "daniel@brightside.example", role: "client", country: "CA", city: "Toronto", hiresFor: ["video", "developer", "marketer"], contact: { name: "Daniel Brooks", title: "Head of content", avatar: "/milepay/avatars/daniel.webp" }, blurb: "Creator network · Canada · export" },
  { id: "fr", platforms: ["linkedin", "whatsapp"], name: "Falcon Ridge Properties", email: "projects@falconridge.example", role: "client", country: "AE", city: "Dubai", hiresFor: ["video", "designer", "developer", "photographer"], contact: { name: "Omar Haddad", title: "Digital lead", avatar: "/milepay/avatars/omar.webp" }, blurb: "Real estate · UAE · export" },
  { id: "nl", platforms: ["linkedin", "github"], name: "Nordlicht Software", email: "dev@nordlicht.example", role: "client", country: "DE", city: "Berlin", hiresFor: ["developer", "designer", "writer"], contact: { name: "Lena Vogel", title: "Engineering manager", avatar: "/milepay/avatars/lena.webp" }, blurb: "SaaS company · Germany · export" },
  { id: "cc", platforms: ["instagram", "whatsapp"], name: "Chai Collective", email: "team@chaicollective.example", role: "client", country: "PK", city: "Lahore", hiresFor: ["designer", "developer", "writer"], contact: { name: "Fatima Noor", title: "Operations", avatar: "/milepay/avatars/fatima.webp" }, blurb: "Café chain · Pakistan · domestic" },
];

/** Demo accounts for /signin, grouped by role in USERS order. */
export const DEMO_ACCOUNTS: DemoAccount[] = USERS.map(({ id, name, email, role, blurb, avatar, contact }) => ({
  id,
  name,
  email,
  role,
  blurb,
  avatar: avatar ?? contact?.avatar,
  contact: contact && contact.name !== name ? `${contact.name}${contact.title ? ", " + contact.title : ""}` : undefined,
}));

type SeedContract = Omit<Contract, "createdAt" | "type" | "status"> & { status?: Contract["status"] };

const CONTRACTS: SeedContract[] = [
  // EditSide Studio (video)
  { id: "c42", no: "0042", client: "nm", freelancer: "es", country: "US", workType: "video", revisions: 2, title: "YouTube documentary", createdBy: "es" },
  { id: "c39", no: "0039", client: "ls", freelancer: "es", country: "GB", workType: "video", revisions: 2, title: "Podcast season 3", createdBy: "es" },
  { id: "c45", no: "0045", client: "kt", freelancer: "es", country: "PK", workType: "video", revisions: 1, title: "Brand film", createdBy: "es" },
  { id: "c50", no: "0050", client: "bm", freelancer: "es", country: "CA", workType: "video", revisions: 2, title: "Channel relaunch edits", createdBy: "bm", status: "pending" },
  { id: "c31", no: "0031", client: "fr", freelancer: "es", country: "AE", workType: "video", revisions: 2, title: "Property video tours", createdBy: "es" },
  { id: "c34", no: "0034", client: "bm", freelancer: "es", country: "CA", workType: "video", revisions: 2, title: "Creator podcast edits", createdBy: "es" },
  { id: "c36", no: "0036", client: "kt", freelancer: "es", country: "PK", workType: "video", revisions: 1, title: "Eid campaign film", createdBy: "kt" },
  // Ayesha Khan (design)
  { id: "c80", no: "0040", client: "nm", freelancer: "ak", country: "US", workType: "designer", revisions: 2, title: "Channel and app design", createdBy: "nm" },
  { id: "c83", no: "0029", client: "nl", freelancer: "ak", country: "DE", workType: "designer", revisions: 2, title: "Booking app UI refresh", createdBy: "ak" },
  { id: "c21", no: "0021", client: "ls", freelancer: "ak", country: "GB", workType: "designer", revisions: 2, title: "Brand identity refresh", createdBy: "ak" },
  { id: "c24", no: "0024", client: "fr", freelancer: "ak", country: "AE", workType: "designer", revisions: 2, title: "Property app UI", createdBy: "fr" },
  { id: "c26", no: "0026", client: "kt", freelancer: "ak", country: "PK", workType: "designer", revisions: 1, title: "Lookbook design", createdBy: "ak" },
  { id: "c28", no: "0028", client: "cc", freelancer: "ak", country: "PK", workType: "designer", revisions: 2, title: "Menu and packaging", createdBy: "ak" },
  // Bilal Ahmed (development, not PSEB registered)
  { id: "c81", no: "0043", client: "nm", freelancer: "ba", country: "US", workType: "developer", revisions: 2, title: "Viewer app backend", createdBy: "ba" },
  { id: "c61", no: "0046", client: "nl", freelancer: "ba", country: "DE", workType: "developer", revisions: 2, title: "Booking dashboard", createdBy: "nl" },
  { id: "c58", no: "0038", client: "bm", freelancer: "ba", country: "CA", workType: "developer", revisions: 1, title: "Creator portal", createdBy: "ba" },
  { id: "c55", no: "0035", client: "cc", freelancer: "ba", country: "PK", workType: "developer", revisions: 2, title: "Ordering website", createdBy: "ba" },
  { id: "c63", no: "0049", client: "fr", freelancer: "ba", country: "AE", workType: "developer", revisions: 2, title: "Tenant portal", createdBy: "ba", status: "pending" },
  // Hira Siddiqui (writing and translation)
  { id: "c82", no: "0048", client: "nm", freelancer: "hs", country: "US", workType: "writer", revisions: 2, title: "Documentary scripts", createdBy: "hs" },
  { id: "c84", no: "0032", client: "nl", freelancer: "hs", country: "DE", workType: "writer", revisions: 1, title: "Help centre content", createdBy: "nl" },
  { id: "c71", no: "0041", client: "ls", freelancer: "hs", country: "GB", workType: "writer", revisions: 2, title: "Studio website copy", createdBy: "hs" },
  { id: "c72", no: "0033", client: "cc", freelancer: "hs", country: "PK", workType: "writer", revisions: 1, title: "Menu and brand story in English and Urdu", createdBy: "cc" },
  // Faisal Qureshi (marketing)
  { id: "c73", no: "0044", client: "kt", freelancer: "fq", country: "PK", workType: "marketer", revisions: 2, title: "Winter sale campaign", createdBy: "fq" },
  { id: "c74", no: "0047", client: "bm", freelancer: "fq", country: "CA", workType: "marketer", revisions: 2, title: "Channel growth campaign", createdBy: "bm" },
  // Maryam Ali (photography)
  { id: "c75", no: "0027", client: "fr", freelancer: "ma", country: "AE", workType: "photographer", revisions: 2, title: "Property listing shoots", createdBy: "fr" },
  { id: "c76", no: "0037", client: "kt", freelancer: "ma", country: "PK", workType: "photographer", revisions: 1, title: "Spring lookbook photos", createdBy: "ma" },
];

/** [id, contract, n, title, amount, due (template date)] */
type SeedMilestone = [string, string, number, string, number, string];

const MILESTONES: SeedMilestone[] = [
  // #0042 Northwind (homepage numbers: M1 100k released, M2 150k submitted 2/2, M3 50k funded)
  ["m7", "c42", 1, "Thumbnail system", 50_000, "2026-11-03"],
  ["m1", "c42", 2, "Rough cut + script lock", 100_000, "2026-11-28"],
  ["m2", "c42", 3, "Final cut, colour, captions", 150_000, "2026-12-05"],
  ["m3", "c42", 4, "Shorts pack (5 clips)", 50_000, "2026-12-12"],
  // #0039 Lumen
  ["m6", "c39", 1, "Channel trailer", 80_000, "2026-11-15"],
  ["m5", "c39", 2, "Podcast edit, ep. 9 to 11", 150_000, "2026-11-24"],
  ["m4", "c39", 3, "Podcast edit, ep. 12 to 14", 250_000, "2026-12-10"],
  // #0045 Karachi Threads (domestic, draft)
  ["m8", "c45", 1, "Brand film, rough cut", 120_000, "2026-12-15"],
  // #0050 Brightside (pending invitation from the client)
  ["m9", "c50", 1, "Intro + channel trailer", 90_000, "2026-12-14"],
  ["m10", "c50", 2, "4 long edits", 240_000, "2027-01-10"],
  // EditSide history
  ["m40", "c31", 1, "Villa tour film", 60_000, "2026-06-20"],
  ["m41", "c31", 2, "Tower tour films 1 to 4", 160_000, "2026-07-18"],
  ["m42", "c31", 3, "Tower tour films 5 to 8", 160_000, "2026-08-22"],
  ["m43", "c34", 1, "Podcast edit, ep. 1 to 4", 120_000, "2026-08-05"],
  ["m44", "c34", 2, "Podcast edit, ep. 5 to 8", 120_000, "2026-09-09"],
  ["m45", "c34", 3, "Podcast edit, ep. 9 to 12", 120_000, "2026-10-07"],
  ["m46", "c36", 1, "Campaign film", 90_000, "2026-09-25"],
  ["m47", "c36", 2, "Cutdowns (3)", 40_000, "2026-10-14"],
  // Ayesha
  ["m80", "c80", 1, "Channel art and thumbnail templates", 60_000, "2026-10-24"],
  ["m81", "c80", 2, "App onboarding screens", 85_000, "2026-12-11"],
  ["m86", "c83", 1, "UX audit and wireframes", 90_000, "2026-09-20"],
  ["m87", "c83", 2, "High fidelity screens", 140_000, "2026-12-14"],
  ["m11", "c21", 1, "Logo system", 90_000, "2026-07-10"],
  ["m12", "c21", 2, "Brand guidelines", 70_000, "2026-08-14"],
  ["m13", "c21", 3, "Social media templates", 60_000, "2026-11-28"],
  ["m15", "c24", 1, "Wireframes", 120_000, "2026-09-18"],
  ["m16", "c24", 2, "Final screens", 180_000, "2026-11-15"],
  ["m17", "c24", 3, "Design system", 100_000, "2026-12-20"],
  ["m18", "c26", 1, "Autumn lookbook", 65_000, "2026-10-30"],
  ["m19", "c26", 2, "Winter lookbook", 75_000, "2026-12-08"],
  ["m20", "c28", 1, "Menu design", 45_000, "2026-06-25"],
  ["m21", "c28", 2, "Packaging set", 85_000, "2026-08-28"],
  ["m22", "c28", 3, "Shop signage", 35_000, "2026-11-08"],
  // Bilal
  ["m82", "c81", 1, "Viewer analytics API", 140_000, "2026-11-06"],
  ["m83", "c81", 2, "Checkout API and tests", 120_000, "2026-12-19"],
  ["m35", "c61", 1, "Discovery and tech plan", 80_000, "2026-08-30"],
  ["m23", "c61", 2, "API integration", 220_000, "2026-09-30"],
  ["m24", "c61", 3, "Admin panel", 260_000, "2026-11-30"],
  ["m25", "c61", 4, "Payments module", 300_000, "2026-12-18"],
  ["m26", "c58", 1, "Portal MVP", 250_000, "2026-06-30"],
  ["m27", "c58", 2, "Auth and roles", 150_000, "2026-08-12"],
  ["m28", "c58", 3, "Analytics page", 180_000, "2026-11-15"],
  ["m29", "c55", 1, "Ordering website", 200_000, "2026-07-22"],
  ["m30", "c55", 2, "Menu CMS", 90_000, "2026-11-12"],
  ["m31", "c55", 3, "Delivery tracking", 120_000, "2026-12-22"],
  ["m32", "c63", 1, "Tenant portal MVP", 280_000, "2027-01-05"],
  ["m33", "c63", 2, "Maintenance requests", 140_000, "2027-01-25"],
  // Hira
  ["m84", "c82", 1, "Episode 1 script", 50_000, "2026-11-10"],
  ["m85", "c82", 2, "Episodes 2 and 3 scripts", 80_000, "2026-12-09"],
  ["m88", "c84", 1, "20 help centre articles", 70_000, "2026-10-30"],
  ["m89", "c84", 2, "API guides", 55_000, "2026-12-18"],
  ["m71", "c71", 1, "Homepage and about copy", 60_000, "2026-10-20"],
  ["m72", "c71", 2, "Three case study articles", 75_000, "2026-12-04"],
  ["m73", "c72", 1, "Menu and brand story", 45_000, "2026-09-15"],
  // Faisal
  ["m74", "c73", 1, "Campaign plan and creatives", 90_000, "2026-10-28"],
  ["m75", "c73", 2, "Two week ad run and report", 120_000, "2026-12-03"],
  ["m76", "c74", 1, "Launch campaign", 150_000, "2026-12-20"],
  // Maryam
  ["m77", "c75", 1, "Villa shoot, 40 photos", 110_000, "2026-09-25"],
  ["m78", "c75", 2, "Apartment tower shoot", 130_000, "2026-12-02"],
  ["m79", "c76", 1, "Lookbook shoot, 60 photos", 95_000, "2026-12-15"],
];

/** Lifecycle of one milestone in template time. `subs[i]` is followed by `revs[i]` when present. */
interface Life {
  created: string;
  funded?: string;
  subs?: string[];
  revs?: [at: string, note: string][];
  released?: string;
  /** Override the submitted deliverable per version (1-based). */
  files?: Record<number, Partial<Deliverable>>;
}

const LIVES: Record<string, Life> = {
  // ---- EditSide ----
  m7: { created: "2026-10-28T09:00", funded: "2026-10-29T10:00", subs: ["2026-11-02T15:00"], released: "2026-11-03T11:00" },
  m1: {
    created: "2026-11-18T09:00",
    funded: "2026-11-19T10:00",
    subs: ["2026-11-25T16:00", "2026-11-27T16:00"],
    revs: [["2026-11-26T10:00", "Pacing in act one feels slow."]],
    released: "2026-11-28T12:00",
    files: { 1: { kind: "video", file: "rough_cut_v1.mp4", duration: "38:20" }, 2: { kind: "video", file: "rough_cut_v2.mp4", duration: "36:05" } },
  },
  m2: {
    created: "2026-11-18T09:01",
    funded: "2026-11-26T09:15",
    subs: ["2026-11-28T14:00", "2026-11-30T12:00", "2026-12-01T05:42"],
    revs: [
      ["2026-11-29T09:00", "Tighten the intro, it drags."],
      ["2026-11-30T20:00", "Warmer colour grade in act two."],
    ],
    files: {
      1: { kind: "video", file: "final_cut_v1.mp4", duration: "34:48" },
      2: { kind: "video", file: "final_cut_v2.mp4", duration: "34:12" },
      3: { kind: "video", file: "final_cut_v3.mp4", duration: "34:10" },
    },
  },
  m3: { created: "2026-11-18T09:02", funded: "2026-11-30T09:15" },
  m6: { created: "2026-11-05T09:00", funded: "2026-11-06T10:00", subs: ["2026-11-14T16:00"], released: "2026-11-15T12:00" },
  m5: {
    created: "2026-11-10T09:00",
    funded: "2026-11-11T10:00",
    subs: ["2026-11-20T16:00", "2026-11-22T16:00"],
    revs: [["2026-11-21T10:00", "Cut the long pause at 12:40."]],
    released: "2026-11-24T12:00",
  },
  m4: { created: "2026-11-25T09:00", funded: "2026-11-30T16:00" },
  m8: { created: "2026-11-29T11:00" },
  m9: { created: "2026-11-30T15:00" },
  m10: { created: "2026-11-30T15:00:01" },
  m40: { created: "2026-06-02T09:00", funded: "2026-06-03T10:00", subs: ["2026-06-18T15:00"], released: "2026-06-20T11:00" },
  m41: { created: "2026-06-02T09:01", funded: "2026-06-22T10:00", subs: ["2026-07-15T15:00"], released: "2026-07-18T11:00" },
  m42: {
    created: "2026-06-02T09:02",
    funded: "2026-07-20T10:00",
    subs: ["2026-08-16T15:00", "2026-08-20T15:00"],
    revs: [["2026-08-18T09:00", "Film 7 needs the floor plan shown earlier."]],
    released: "2026-08-22T11:00",
  },
  m43: { created: "2026-07-14T09:00", funded: "2026-07-15T10:00", subs: ["2026-08-03T15:00"], released: "2026-08-05T11:00" },
  m44: { created: "2026-07-14T09:01", funded: "2026-08-07T10:00", subs: ["2026-09-07T15:00"], released: "2026-09-09T11:00" },
  m45: { created: "2026-07-14T09:02", funded: "2026-09-10T10:00", subs: ["2026-10-05T15:00"], released: "2026-10-07T11:00" },
  m46: { created: "2026-09-02T09:00", funded: "2026-09-03T10:00", subs: ["2026-09-22T15:00"], released: "2026-09-25T11:00" },
  m47: { created: "2026-09-02T09:01", funded: "2026-09-26T10:00", subs: ["2026-10-12T15:00"], released: "2026-10-14T11:00" },
  // ---- Ayesha ----
  m80: { created: "2026-10-02T09:00", funded: "2026-10-03T10:00", subs: ["2026-10-22T15:00"], released: "2026-10-24T11:00" },
  m81: { created: "2026-10-02T09:01", funded: "2026-11-30T11:30" },
  m86: { created: "2026-08-24T09:00", funded: "2026-08-25T10:00", subs: ["2026-09-17T15:00"], released: "2026-09-20T11:00" },
  m87: { created: "2026-08-24T09:01", funded: "2026-11-24T10:00" },
  m11: { created: "2026-06-15T09:00", funded: "2026-06-16T10:00", subs: ["2026-07-08T15:00"], released: "2026-07-10T11:00" },
  m12: {
    created: "2026-06-15T09:01",
    funded: "2026-07-12T10:00",
    subs: ["2026-08-08T15:00", "2026-08-12T15:00"],
    revs: [["2026-08-10T09:00", "Add the do's and don'ts page for the logo."]],
    released: "2026-08-14T11:00",
  },
  m13: {
    created: "2026-11-12T09:00",
    funded: "2026-11-14T10:00",
    subs: ["2026-11-26T15:00", "2026-11-29T15:00"],
    revs: [["2026-11-27T10:00", "Make the headline font bigger on stories."]],
  },
  m15: { created: "2026-08-20T09:00", funded: "2026-08-21T10:00", subs: ["2026-09-15T15:00"], released: "2026-09-18T11:00" },
  m16: { created: "2026-08-20T09:01", funded: "2026-10-22T10:00", subs: ["2026-11-18T15:00"] },
  m17: { created: "2026-08-20T09:02" },
  m18: { created: "2026-10-01T09:00", funded: "2026-10-02T10:00", subs: ["2026-10-27T15:00"], released: "2026-10-30T11:00" },
  m19: { created: "2026-10-01T09:01", funded: "2026-11-20T10:00" },
  m20: { created: "2026-06-05T09:00", funded: "2026-06-06T10:00", subs: ["2026-06-23T15:00"], released: "2026-06-25T11:00" },
  m21: { created: "2026-06-05T09:01", funded: "2026-07-28T10:00", subs: ["2026-08-26T15:00"], released: "2026-08-28T11:00" },
  m22: { created: "2026-10-20T09:00", funded: "2026-10-21T10:00", subs: ["2026-11-06T15:00"], released: "2026-11-08T11:00" },
  // ---- Bilal ----
  m82: { created: "2026-10-06T09:00", funded: "2026-10-07T10:00", subs: ["2026-11-04T15:00"], released: "2026-11-06T11:00" },
  m83: { created: "2026-11-30T18:00" },
  m35: { created: "2026-08-10T09:00", funded: "2026-08-11T10:00", subs: ["2026-08-28T15:00"], released: "2026-08-30T11:00" },
  m23: { created: "2026-08-10T09:01", funded: "2026-09-01T10:00", subs: ["2026-09-27T15:00"], released: "2026-09-30T11:00" },
  m24: {
    created: "2026-08-10T09:02",
    funded: "2026-10-15T10:00",
    subs: ["2026-11-24T15:00", "2026-11-30T15:00"],
    revs: [["2026-11-26T10:00", "The export button times out on large files."]],
    files: {
      1: { kind: "developer", repo: "nordlicht/booking_admin", branch: "release/admin_v1", stagingUrl: "https://staging.nordlicht.example", notes: "Admin panel: bookings, refunds, exports." },
      2: { kind: "developer", repo: "nordlicht/booking_admin", branch: "release/admin_v2", stagingUrl: "https://staging.nordlicht.example", notes: "Exports stream in chunks; large files no longer time out." },
    },
  },
  m25: { created: "2026-08-10T09:03", funded: "2026-11-28T10:00" },
  m26: { created: "2026-06-01T09:00", funded: "2026-06-02T10:00", subs: ["2026-06-27T15:00"], released: "2026-06-30T11:00" },
  m27: { created: "2026-06-01T09:01", funded: "2026-07-05T10:00", subs: ["2026-08-10T15:00"], released: "2026-08-12T11:00" },
  m28: { created: "2026-10-25T09:00", funded: "2026-11-01T10:00" },
  m29: { created: "2026-06-20T09:00", funded: "2026-06-21T10:00", subs: ["2026-07-19T15:00"], released: "2026-07-22T11:00" },
  m30: { created: "2026-10-10T09:00", funded: "2026-10-12T10:00", subs: ["2026-11-10T15:00"], released: "2026-11-12T11:00" },
  m31: { created: "2026-11-27T09:00" },
  m32: { created: "2026-11-30T13:00" },
  m33: { created: "2026-11-30T13:00:01" },
  // ---- Hira ----
  m84: { created: "2026-10-20T09:00", funded: "2026-10-21T10:00", subs: ["2026-11-08T15:00"], released: "2026-11-10T11:00" },
  m85: {
    created: "2026-10-20T09:01",
    funded: "2026-11-11T10:00",
    subs: ["2026-11-26T15:00", "2026-12-01T07:00"],
    revs: [["2026-11-27T10:00", "Add a source for every claim in act two."]],
  },
  m88: { created: "2026-09-25T09:00", funded: "2026-09-26T10:00", subs: ["2026-10-27T15:00"], released: "2026-10-30T11:00" },
  m89: { created: "2026-11-29T10:00" },
  m71: { created: "2026-09-28T09:00", funded: "2026-09-29T10:00", subs: ["2026-10-17T15:00"], released: "2026-10-20T11:00" },
  m72: {
    created: "2026-09-28T09:01",
    funded: "2026-11-02T10:00",
    subs: ["2026-11-25T15:00", "2026-11-30T15:00"],
    revs: [["2026-11-27T10:00", "Shorter intros, and add the client quotes."]],
  },
  m73: { created: "2026-08-25T09:00", funded: "2026-08-26T10:00", subs: ["2026-09-12T15:00"], released: "2026-09-15T11:00" },
  // ---- Faisal ----
  m74: { created: "2026-10-05T09:00", funded: "2026-10-06T10:00", subs: ["2026-10-25T15:00"], released: "2026-10-28T11:00" },
  m75: { created: "2026-10-05T09:01", funded: "2026-11-10T10:00", subs: ["2026-11-29T15:00"] },
  m76: { created: "2026-11-24T09:00", funded: "2026-11-26T10:00" },
  // ---- Maryam ----
  m77: { created: "2026-09-01T09:00", funded: "2026-09-02T10:00", subs: ["2026-09-22T15:00"], released: "2026-09-25T11:00" },
  m78: { created: "2026-09-01T09:01", funded: "2026-11-05T10:00", subs: ["2026-11-28T15:00"] },
  m79: { created: "2026-11-27T09:00" },
};

/** Change requests, disputes and the quoted milestone, in template time. */
const EXTRA = {
  // EditSide: a new-scope request on M2, waiting for EditSide's quote.
  crTrailer: { id: "cr1", milestone: "m2", by: "nm", at: "2026-12-01T08:10", note: "Also add a 60 second trailer for socials." },
  // Ayesha: a new-scope request on the social templates, already quoted (Lumen has to fund it).
  crAnimated: {
    id: "cr2",
    milestone: "m13",
    by: "ls",
    at: "2026-11-29T18:00",
    note: "Also add animated versions for Reels.",
    quotedAt: "2026-11-30T10:00",
    amount: 40_000,
    newMilestone: ["m14", "c21", 4, "Animated story templates", 40_000, "2026-12-16"] as SeedMilestone,
  },
  // Ayesha raised a dispute: submitted work not reviewed for 9 days.
  disputeAyesha: { milestone: "m16", by: "ak", at: "2026-11-27T11:00", note: "Submitted on Nov 18. No review or reply since." },
  // Brightside raised a dispute: funded, no delivery.
  disputeBilal: { milestone: "m28", by: "bm", at: "2026-11-25T09:30", note: "Promised by Nov 15. No build or update since funding." },
};

/** Small deterministic PRNG for request-log timings. */
function prng(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Build a fresh database. `now` is the seed time in ms (pass Date.now() on the client).
 * Deterministic for a given `now`.
 */
export function createSeed(now: number): MilePayDB {
  const offset = now - TEMPLATE_NOW;
  const at = (template: string) => new Date(Date.parse(template.length <= 16 ? template + ":00Z" : template + "Z") + offset).toISOString();
  const day = (template: string) => at(template + "T12:00").slice(0, 10);

  const db: MilePayDB = {
    version: DB_VERSION,
    seededAt: new Date(now).toISOString(),
    users: {},
    contracts: [],
    milestones: [],
    changeRequests: [],
    taxRecords: [],
    ledger: [],
    requests: [],
    drafts: {},
    inboxReadAt: {},
    seq: 100,
    nextNo: 51,
  };

  for (const { blurb: _blurb, ...u } of USERS) {
    void _blurb;
    // A company's face is its contact's photo (as on LoopAI's client table).
    db.users[u.id] = { ...u, avatar: u.avatar ?? u.contact?.avatar, onboarded: true, demo: true, createdAt: at("2026-05-20T09:00") };
  }

  const pseb = (id: string) => !!db.users[id]?.pseb;
  for (const c of CONTRACTS) {
    const type = c.country === "PK" ? "domestic" : pseb(c.freelancer) ? "export" : "export_unregistered";
    db.contracts.push({ ...c, status: c.status ?? "active", type, createdAt: "" });
  }

  const allMilestones = [...MILESTONES, EXTRA.crAnimated.newMilestone];
  for (const [id, contract, n, title, amount, due] of allMilestones) {
    db.milestones.push({ id, contract, n, title, amount, state: "draft", rev: 0, version: 0, due: day(due) });
  }

  // ---- build the event list (template times), then replay it in time order ----
  type Ev = { at: string; m: string; event: LedgerEvent; actor: string; amount: number; data: Record<string, unknown> };
  const events: Ev[] = [];
  const add = (t: string, m: string, event: LedgerEvent, actor: string, amount = 0, data: Record<string, unknown> = {}) =>
    events.push({ at: at(t), m, event, actor, amount, data });

  const milestone = (id: string) => db.milestones.find((m) => m.id === id)!;
  const contractOf = (m: Milestone) => db.contracts.find((c) => c.id === m.contract)!;

  for (const [id, life] of Object.entries(LIVES)) {
    const m = milestone(id);
    const c = contractOf(m);
    add(life.created, id, "created", c.createdBy, m.amount);
    if (life.funded) add(life.funded, id, "funded", c.client, m.amount);
    (life.subs ?? []).forEach((t, i) => {
      const version = i + 1;
      const deliverable = { ...defaultDeliverable(c.workType, version, m.title), ...(life.files?.[version] ?? {}) } as Deliverable;
      add(t, id, "submitted", c.freelancer, 0, { file: deliverableLabel(deliverable), version, deliverable });
      const rev = life.revs?.[i];
      if (rev) add(rev[0], id, "revision_requested", c.client, 0, { note: rev[1], used: `${i + 1}/${c.revisions}` });
    });
    if (life.released) {
      add(life.released, id, "approved", c.client);
      const t = taxFor(c.type, m.amount);
      add(life.released + ":05", id, "released", "system", m.amount, { tax: t.tax, net: t.net, type: c.type });
    }
  }

  const { crTrailer, crAnimated, disputeAyesha, disputeBilal } = EXTRA;
  add(crTrailer.at, crTrailer.milestone, "change_request_opened", crTrailer.by, 0, { note: crTrailer.note, reason: "new_scope", cr: crTrailer.id });
  add(crAnimated.at, crAnimated.milestone, "change_request_opened", crAnimated.by, 0, { note: crAnimated.note, reason: "new_scope", cr: crAnimated.id });
  add(crAnimated.quotedAt, crAnimated.newMilestone[0], "change_request_quoted", "ak", crAnimated.amount, { from: crAnimated.milestone, cr: crAnimated.id });
  for (const d of [disputeAyesha, disputeBilal]) add(d.at, d.milestone, "dispute_raised", d.by, 0, { note: d.note });

  events.sort((a, b) => a.at.localeCompare(b.at));

  for (const e of events) {
    const m = milestone(e.m);
    const c = contractOf(m);
    if (!c.createdAt || e.at < c.createdAt) c.createdAt = e.at;
    const { deliverable, ...data } = e.data as { deliverable?: Deliverable } & Record<string, unknown>;
    const entry = append(db, e.m, e.event, e.actor, e.amount, data, e.at);
    switch (e.event) {
      case "funded":
        m.state = "funded";
        m.fundedAt = e.at;
        break;
      case "submitted":
        m.state = "submitted";
        m.version += 1;
        m.submittedAt = e.at;
        m.deliverable = deliverable;
        break;
      case "revision_requested":
        m.state = "funded";
        m.rev += 1;
        break;
      case "approved":
        m.state = "approved";
        break;
      case "released":
        m.state = "released";
        m.releasedAt = e.at;
        db.taxRecords.push({ milestone: m.id, ...taxFor(c.type, m.amount), at: e.at, entry: entry.id });
        break;
      case "dispute_raised":
        m.disputed = true;
        m.disputeNote = String(data.note ?? "");
        m.disputedBy = e.actor;
        m.disputedAt = e.at;
        break;
      case "change_request_opened": {
        const cr: ChangeRequest = { id: String(data.cr), milestone: m.id, note: String(data.note), status: "awaiting_quote", reason: "new_scope", at: e.at };
        db.changeRequests.push(cr);
        break;
      }
      case "change_request_quoted": {
        const cr = db.changeRequests.find((x) => x.id === data.cr)!;
        cr.status = "quoted";
        cr.amount = e.amount;
        cr.newMilestone = m.id;
        m.fromCr = cr.id;
        break;
      }
      default:
        break;
    }
  }

  // A few requests so the feed isn't empty.
  const rand = prng(42);
  const req = (t: string, actor: string, method: string, path: string, status: number, code: string, stop: number, note: string): RequestLogEntry => ({
    id: ++db.seq,
    at: at(t),
    actor,
    method,
    path,
    status,
    code,
    stop,
    ms: 8 + Math.floor(rand() * 40),
    note,
  });
  db.requests = [
    req("2026-11-30T20:00:02", "client:northwind", "POST", "/milestones/m2/revision", 200, "ok", 6, "Revision 2 of 2"),
    req("2026-12-01T05:39:30", "client:northwind", "GET", "/tax/m2", 200, "ok", 5, "export · 0.25% · PKR 375"),
    req("2026-12-01T05:42:51", "freelancer:editside", "POST", "/milestones/m2/submit", 200, "ok", 6, "final_cut_v3.mp4"),
    req("2026-12-01T08:10:04", "client:northwind", "POST", "/milestones/m2/revision", 202, "new_scope", 4, "New scope found: sent to the freelancer to price"),
  ];

  return db;
}

/** Demo users' country codes, for quick lookups without a db (e.g. static pages). */
export const DEMO_COUNTRY: Record<string, CountryCode> = Object.fromEntries(USERS.map((u) => [u.id, u.country]));
export type { WorkType };
