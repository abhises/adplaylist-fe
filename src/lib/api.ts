import type { BrandProfile } from "@/lib/brandProfile";
import { clearReferralCode, getReferralCode } from "@/lib/referral";

export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000";
// Where the sign-in token used to be kept, before sessions moved to an
// httpOnly cookie that page scripts can't read. Only read once, to move an
// existing sign-in over (see AuthProvider), then deleted.
const LEGACY_TOKEN_KEY = "adplaylist_token";

export type Ad = {
  id: string;
  title: string;
  format: string;
  variant: "overlay" | "lockup";
  eyebrow?: string;
  headline: string;
  sub?: string;
  cta?: string;
  badge?: string;
  description?: string;
  primaryText?: string;
  brandName?: string;
  creativeDescription?: string;
  tags?: string[];
  mediaType: "image" | "video";
  swatch: string;
  light?: boolean;
  category: string;
  // Every category the ad is in, `category` (the primary) first.
  categories?: string[];
  market: string;
  // Every market the ad runs in, `market` (the primary) first.
  markets?: string[];
  language: string;
  photo?: string;
  // A 600px WebP of photo for cards; missing until the server has made it.
  thumb?: string;
  platforms: string[];
  editable: boolean;
  // Only sent when the viewer's plan includes editable copies;
  // hasEditableCopy says whether one exists either way.
  canvaUrl?: string;
  hasEditableCopy?: boolean;
  // The Canva copy took extra work: shown with a "Premium" badge.
  premium?: boolean;
  // Sent when saving an ad (premium comes back on the response).
  canvaPremium?: boolean;
  // Copied from a real, running ad ("Live ad") rather than a concept.
  live?: boolean;
  // Sent when saving an ad (live comes back on the response).
  isLive?: boolean;
  dominantColor?: string;
  videoLength?: string;
  // A video ad's MP4 and pixel size (`photo` is then its cover). Only on the
  // ad's own page, not on library cards.
  video?: string;
  videoWidth?: number;
  videoHeight?: number;
  // Picked by an admin to show on the landing page: `featured` in the
  // library section; `heroPlatforms` lists the hero panel tabs (META,
  // Google, LinkedIn) it was picked for.
  featured?: boolean;
  heroPlatforms?: string[];
  createdAt: string;

  // SEO page fields (from the ad's CSV). The long-form ones are only sent
  // for a single ad, not in lists.
  slug?: string;
  subcategory?: string;
  adFormat?: string;
  onImageText?: string;
  seoTitle?: string;
  metaDescription?: string;
  pageHeadline?: string;
  introParagraph?: string;
  imageFileName?: string;
  imageAlt?: string;
  imageCaption?: string;
  content?: AdContent;
  // "YYYY-MM-DD". dateAdded falls back to when the ad was published.
  dateAdded?: string;
  dateUpdated?: string;
  author?: Author;
  reviewer?: Author;
  // Only sent when saving: which authors to credit, by slug.
  authorSlug?: string;
  reviewerSlug?: string;
};

export type RelatedAds = { prevAd: Ad | null; nextAd: Ad | null; related: Ad[] };

// The editorial sections of an ad's public page. Every part is optional.
export type AdContent = {
  takeaways?: { format?: string; bestFor?: string; hook?: string; reuse?: string };
  whyItWorks?: { title: string; text: string }[];
  targets?: string;
  copywriting?: string;
  visualDesign?: string;
  adaptSteps?: string[];
  platformTips?: string;
  headlineIdeas?: string[];
  collections?: string[];
  relatedGuides?: string[];
  popularSearches?: string[];
  // Ad slugs picked by hand; empty means similar ads are picked automatically.
  relatedAds?: string[];
};

// A curator credited on ad pages, with a public profile at /authors/<slug>.
export type Author = {
  id: number;
  slug: string;
  name: string;
  jobTitle?: string;
  credentials?: string;
  bio?: string;
  photoUrl?: string;
  linkedinUrl?: string;
  websiteUrl?: string;
  // How many ads they added; only on the author routes.
  adCount?: number;
};

export type AuthorInput = Omit<Author, "id" | "adCount" | "slug"> & { slug?: string };

// An enquiry from the landing page's "Talk to us" form, answered by email
// from Admin → Contact.
export type EnquiryStatus = "new" | "replied" | "closed";
export type ContactEnquiry = {
  id: number;
  name: string;
  email: string;
  company?: string;
  volume?: string;
  message: string;
  status: EnquiryStatus;
  createdAt: string;
  replyCount: number;
  // Only on a single enquiry.
  replies?: { id: number; subject: string; body: string; sentBy?: string; sentAt: string }[];
};

export type Role = "client" | "designer" | "editor" | "admin";

// The public price list, in USD.
// One price change from the pricing admin; old* are null on a plan's
// starting price.
export type PlanPriceChange = {
  id: number;
  plan: PlanId;
  volume: number;
  oldMonthly: number | null;
  oldYearly: number | null;
  monthly: number;
  yearly: number;
  oldCredits: number | null;
  credits: number;
  changedBy: string | null;
  changedAt: string;
};

export type PlanCatalog = {
  id: PlanId;
  name: string;
  trialCredits: number;
  maxBrands: number;
  maxSeats: number;
  turnaround: string | null;
  // volume is the tier's fixed id; credits is what it gives a month.
  tiers: { volume: number; monthly: number; yearly: number; credits: number }[];
}[];

// What each kind of request costs in credits (admins edit these).
export type CreditCosts = {
  image: number;
  video: number;
  imageRevision: number;
  videoRevision: number;
  // Each size beyond the first.
  extraSize: number;
  // The one-click requests on an ad's page.
  canvaEdit: number;
  similarDesign: number;
};

// Bonus credits for a referral, given when the referred account first pays
// (admins edit these).
export type ReferralRewards = {
  // To the referrer, when their friend pays for Pro or Agency.
  referrer: number;
  // To the referrer, when their friend pays for Starter.
  referrerStarter: number;
  // To the friend, on top of their first month's credits.
  friend: number;
};

// The price list: the plans, what requests cost and what a referral earns.
export type PriceCatalog = {
  plans: PlanCatalog;
  creditCosts: CreditCosts;
  referralRewards: ReferralRewards;
};

// pending: signed up, hasn't paid yet. waiting: they paid, and the
// referrer's credits arrive once the referrer is on an active paid plan.
// ineligible: they paid but a rule blocked the reward. reversed: the reward
// was taken back (refund, or by an admin). cancelled: stopped by an admin
// before it paid out.
export type ReferralStatus =
  | "pending"
  | "waiting"
  | "rewarded"
  | "ineligible"
  | "reversed"
  | "cancelled";

// The "Refer a friend" page: the account's link and who signed up with it.
export type ReferralSummary = {
  code: string;
  link: string;
  rewards: ReferralRewards;
  // The most referrals an account is rewarded for in a year.
  yearlyCap: number;
  // Whether bonus credits can land now (an active paid plan).
  canEarn: boolean;
  totals: { signedUp: number; rewarded: number; credits: number };
  referrals: {
    id: number;
    name: string;
    status: ReferralStatus;
    credits: number;
    createdAt: string;
    rewardedAt: string | null;
  }[];
};

type ReferralSide = {
  id: number;
  name: string;
  email: string | null;
  plan: string;
  status: string;
};

// A discount code customers type in at checkout, kept in Stripe.
export type PromoCode = {
  id: string;
  code: string;
  active: boolean;
  // One of these is set: a percentage, or a fixed amount in USD (only on
  // codes made in the Stripe Dashboard).
  percentOff: number | null;
  amountOff: number | null;
  // once: the first payment. repeating: every payment for `months` months.
  // forever: every payment.
  duration: "once" | "repeating" | "forever" | null;
  months: number | null;
  timesRedeemed: number;
  maxRedemptions: number | null;
  expiresAt: string | null;
  // Only for customers who have never paid before.
  firstTimeOnly: boolean;
  createdAt: string;
};

export type PromoCodeInput = {
  code: string;
  percentOff: number;
  duration: "once" | "repeating" | "forever";
  months?: number;
  maxRedemptions: number | null;
  // "YYYY-MM-DD", the last day it can be used.
  expiresOn: string | null;
  firstTimeOnly: boolean;
};

// One referral, for Admin → Referrals.
export type AdminReferral = {
  id: number;
  referrer: ReferralSide;
  referred: ReferralSide;
  status: ReferralStatus;
  note: string | null;
  referrerCredits: number;
  referredCredits: number;
  createdAt: string;
  rewardedAt: string | null;
};

export type CreditTotals = {
  received: number;
  used: number;
  expired: number;
  available: number;
};

export type CreditEntry = {
  id: number;
  reason:
    | "trial"
    | "refill"
    | "upgrade"
    | "spent"
    | "refunded"
    | "expired"
    | "adjustment"
    | "referral";
  delta: number;
  balance: number;
  note: string | null;
  createdAt: string;
};

// The subscription's next charge (e.g. when a trial ends).
export type UpcomingPayment = {
  date: string | null;
  amount: number;
  currency: string;
  description: string;
};

export type Payment = {
  id: string;
  number: string | null;
  date: string;
  description: string;
  reason: string | null;
  amount: number;
  amountPaid: number;
  currency: string;
  status: string | null;
  receiptUrl: string | null;
  pdfUrl: string | null;
  // Credits this payment granted (trial start, refill or upgrade).
  credits: number;
};

export type PlanId = "starter" | "pro" | "agency";
export type BillingCycle = "monthly" | "yearly";
export type AccountStatus = "trial" | "active" | "past_due" | "cancelled" | "expired";

export type Entitlements = {
  save: boolean;
  // Downloads without the watermark (paid plans); others get a watermarked copy.
  cleanDownload: boolean;
  editableCopies: boolean;
  requests: boolean;
  videoRequests: boolean;
  brandKit: boolean;
};

// The customer account (company) a client belongs to. Plan, status and
// credits are shared by everyone on it.
export type Account = {
  id: number;
  name: string;
  plan: PlanId;
  planName: string;
  creditVolume: number;
  // Credits a month the account's tier gives (admins can change it).
  creditsPerMonth: number;
  billingCycle: BillingCycle;
  status: AccountStatus;
  trialEndsAt: string | null;
  currentPeriodEnd: string | null;
  pastDueSince: string | null;
  graceEndsAt: string | null;
  credits: number;
  // The allowance this period's credits started from (trial or monthly).
  creditTotal: number;
  nextRefillAt: string | null;
  hasSubscription: boolean;
  // A trial owner who hasn't added a card yet: the trial starts at checkout.
  needsCard: boolean;
  // The owner deleted their account and came back: they must subscribe
  // (paid straight away, no trial) before using the app again.
  paymentRequired: boolean;
  // Cancelled during the free trial: ends at the trial's end, never charged.
  cancelledInTrial: boolean;
  maxBrands: number;
  maxSeats: number;
  turnaround: string | null;
  role: "owner" | "member";
  entitlements: Entitlements;
};

export type User = {
  id: number;
  email: string;
  fullName: string;
  role: Role;
  // Blog / brand page access: always both for admins; for editors, what an
  // admin granted; never for clients or designers.
  permissions: {
    blog: boolean;
    brandPages: boolean;
  };
  defaultLanguage: string;
  gridDensity: string;
  memberSince: string;
  emailPreferences: {
    onboarding: boolean;
    product: boolean;
    promotions: boolean;
    brand: boolean;
    newsletter: boolean;
  };
  // Null for Adplaylist staff.
  account: Account | null;
};

// The library's "Tell us about your brand" questionnaire.
export type OnboardingAnswers = {
  niche: string;
  product: string;
  brand: string;
  website: string;
  libraryType: "meta" | "google";
  libraryUrl: string;
  competitors: string[];
  completedAt: string | null;
  skippedAt: string | null;
  updatedAt: string;
};

export type OnboardingFields = Omit<
  OnboardingAnswers,
  "completedAt" | "skippedAt" | "updatedAt"
>;

export type AdminOnboardingAnswers = OnboardingAnswers & {
  id: number;
  user: { id: number; fullName: string; email: string };
};

export type AdminUser = {
  id: number;
  email: string;
  fullName: string;
  role: Role;
  canManageBlog: boolean;
  canManageBrandPages: boolean;
  createdAt: string;
  // The customer account they belong to; null for staff.
  billing: {
    company: string;
    plan: PlanId;
    creditVolume: number;
    billingCycle: BillingCycle;
    status: Account["status"];
    currentPeriodEnd?: string | null;
    // Active, cancelled-but-running or past due: they've paid for this period.
    paid: boolean;
    owner: boolean;
  } | null;
};

export type Permission = keyof User["permissions"];

export type TransactionRange = 30 | 90 | 365;

// Admin → Transactions: Stripe invoices across every customer.
export type AdminPayments = {
  days: TransactionRange;
  currency: string;
  totals: { revenue: number; payments: number; average: number };
  series: { date: string; revenue: number; payments: number }[];
  payments: {
    id: string;
    number: string | null;
    date: string;
    company?: string;
    email?: string;
    description: string;
    reason: string | null;
    amount: number;
    amountPaid: number;
    currency: string;
    status: string | null;
    receiptUrl: string | null;
  }[];
};

// Admin → Transactions: every account's credit movements.
export type AdminCredits = {
  days: TransactionRange;
  totals: { granted: number; used: number; expired: number; entries: number };
  series: { date: string; granted: number; used: number; expired: number }[];
  entries: {
    id: number;
    date: string;
    company: string;
    email?: string;
    reason: string;
    delta: number;
    balance: number;
    note?: string;
  }[];
};

export type NewUserInput = {
  fullName: string;
  email: string;
  password: string;
  role: Role;
  canManageBlog: boolean;
  canManageBrandPages: boolean;
};

export type CreativeRequest = {
  id: number;
  title: string;
  type: string;
  // Link to the ad the request is about.
  adUrl?: string;
  // Set on delivery: the finished creative's link and a note for the client.
  deliveredUrl?: string;
  deliveryNote?: string;
  // What was asked for; missing on older and one-click requests.
  media?: ("image" | "video")[];
  sizeNeeded?: string;
  // Sizes wanted beyond the first, each charged as an extra size.
  extraSizes?: number;
  // On a revision: the delivered request it asks to change.
  revisionOfId?: number;
  neededBy?: string;
  notes?: string;
  status: string;
  reason?: string;
  attachmentUrl?: string;
  attachmentName?: string;
  ad?: Ad;
  // Whether credits paid for it (a declined request's are refunded), and
  // how many.
  creditCharged?: boolean;
  creditCost?: number;
  // Only sent to staff: who raised it, and their company account.
  requester?: {
    id: number;
    fullName: string;
    email: string;
    role: Role;
    accountRole?: string;
    company?: { name: string; plan: string; status: string };
  };
  createdAt: string;
};

// An entry under the bell: for this person, or for their role (e.g. a new
// request for staff, a delivered request for the customer who asked).
export type AppNotification = {
  id: number;
  // e.g. request.created, request.delivered, contact.created, payment.received
  type: string;
  title: string;
  body?: string;
  // The page it opens.
  link?: string;
  requestId?: number;
  actor?: { fullName: string; email: string };
  read: boolean;
  createdAt: string;
};

export type Feedback = {
  id: number;
  message: string;
  email?: string;
  screenshotUrl?: string;
  screenshotName?: string;
  pageUrl?: string;
  resolved: boolean;
  sender?: { fullName: string; email: string; role: Role };
  createdAt: string;
};

export type BlogPost = {
  id: number;
  slug: string;
  title: string;
  excerpt?: string;
  coverImageUrl?: string;
  // Left out of list responses.
  bodyHtml?: string;
  published: boolean;
  publishedAt?: string;
  createdAt: string;
  updatedAt: string;
};

export type BlogPostInput = {
  title: string;
  slug?: string;
  excerpt?: string;
  coverImageUrl?: string;
  bodyHtml?: string;
  published?: boolean;
};

export type Tag = {
  id: number;
  name: string;
};

export type BrandPage = {
  id: number;
  slug: string;
  brandName: string;
  heading: string;
  bodyHtml: string;
  // Set on pages made from a brand CSV, which are laid out from it instead
  // of from bodyHtml.
  profile?: BrandProfile;
  // The visitor isn't signed in and the link has no key: the profile's ads
  // came without their creatives.
  adsLocked?: boolean;
  // Staff only: goes on the link sent to the brand (/brands/slug?key=…).
  accessKey?: string;
  ctaLabel: string;
  published: boolean;
  createdAt: string;
  updatedAt: string;
};

export type BrandPageInput = {
  brandName: string;
  slug?: string;
  heading?: string;
  bodyHtml?: string;
  profile?: BrandProfile | null;
  ctaLabel?: string;
  published?: boolean;
};

// Takes the pre-cookie token out of localStorage, if this browser has one.
export function takeLegacyToken(): string | null {
  if (typeof window === "undefined") return null;
  try {
    const token = window.localStorage.getItem(LEGACY_TOKEN_KEY);
    window.localStorage.removeItem(LEGACY_TOKEN_KEY);
    return token;
  } catch {
    return null;
  }
}

class ApiError extends Error {
  status: number;
  // Set on a 402 when the plan doesn't allow the action, so callers can show
  // the upgrade prompt.
  upgrade: boolean;
  outOfCredits: boolean;
  // On a 409 for a taken ad slug: the ad that already has it.
  existingAd?: { id: string; title: string };
  constructor(
    status: number,
    message: string,
    flags: {
      upgrade?: boolean;
      outOfCredits?: boolean;
      existingAd?: { id: string; title: string };
    } = {}
  ) {
    super(message);
    this.status = status;
    this.upgrade = !!flags.upgrade;
    this.outOfCredits = !!flags.outOfCredits;
    this.existingAd = flags.existingAd;
  }
}

// The library's filters as saved in a preset. addedDays is relative ("last
// 7 days" from whenever the preset is applied).
export interface LibraryFilters {
  keyword?: string;
  mediaTypes?: string[];
  platforms?: string[];
  categories?: string[];
  country?: string;
  language?: string;
  addedDays?: number | null;
  formats?: string[];
  canva?: "" | "editable" | "non-editable";
  premium?: boolean;
  // "live": copied from real ads; "concept": made for the library.
  adType?: "" | "live" | "concept";
  lengths?: string[];
  colors?: string[];
  tags?: string[];
}

// One page of the library grid from the server (see libraryQuery below).
// Visitors get the preview instead: `ads` are the few shown and `locked`
// the blurred teaser. The facet counts are over the whole library.
export interface LibraryPage {
  ads: Ad[];
  locked?: Ad[];
  total: number;
  page: number;
  pageSize: number;
  facets: {
    total: number;
    image: number;
    video: number;
    premium: number;
    live: number;
    platforms: Record<string, number>;
    categories: Record<string, number>;
    formats: { name: string; count: number }[];
  };
}

// The query string for /api/ads/library: the filters, the page and the
// visit's shuffle seed.
export function libraryQuery(
  f: LibraryFilters,
  { page, pageSize, seed }: { page: number; pageSize: number; seed: number }
) {
  const params = new URLSearchParams();
  const add = (key: string, values?: string[]) => values?.forEach((v) => params.append(key, v));
  if (f.keyword) params.set("q", f.keyword);
  add("tag", f.tags);
  add("mediaType", f.mediaTypes);
  add("platform", f.platforms);
  add("category", f.categories);
  if (f.country) params.set("country", f.country);
  if (f.language) params.set("language", f.language);
  if (f.addedDays != null) params.set("addedDays", String(f.addedDays));
  add("format", f.formats);
  if (f.canva) params.set("canva", f.canva);
  if (f.premium) params.set("premium", "true");
  if (f.adType) params.set("adType", f.adType);
  add("length", f.lengths);
  add("color", f.colors);
  params.set("page", String(page));
  params.set("pageSize", String(pageSize));
  params.set("seed", String(seed));
  return params.toString();
}

// Name, address, country (ISO code) and VAT ID printed on invoices.
export interface BillingDetails {
  name: string;
  line1: string;
  line2: string;
  postalCode: string;
  city: string;
  country: string;
  vatId: string;
}

// The "Before you go" discount shown when deleting an account.
export interface CancelOffer {
  percent: number;
  months: number;
}

// One pass through "Delete account", for Admin → Cancellations.
export interface CancellationFeedback {
  id: number;
  userId: number | null;
  userName: string;
  userEmail: string;
  accountName: string | null;
  plan: string | null;
  offerPercent: number | null;
  // "discount": took the offer and stayed; "deactivated": deleted the
  // account; "returned": signed in again afterwards (reactivated).
  outcome: "discount" | "deactivated" | "returned";
  reason: string | null;
  details: string | null;
  createdAt: string;
}

// A customer who signed up, for Admin → Sign-ups.
export interface AdminSignup {
  id: number;
  fullName: string;
  email: string;
  signedUpWith: "email" | "google";
  createdAt: string;
  deactivatedAt: string | null;
  // A card is saved in Stripe (the free trial has started), or once was.
  cardAdded: boolean;
  company: string | null;
  plan: string | null;
  creditVolume: number;
  billingCycle: string | null;
  status: string | null;
  trialEndsAt: string | null;
  currentPeriodEnd: string | null;
  paymentRequired: boolean;
}

export interface SavedFilter {
  id: number;
  name: string;
  filters: LibraryFilters;
  isDefault: boolean;
}

async function request<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string> | undefined),
  };

  // The sign-in session is an httpOnly cookie for the API's domain.
  const res = await fetch(`${API_URL}${path}`, { ...options, headers, credentials: "include" });

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new ApiError(res.status, body.error ?? "Request failed", body);
  }
  // Some calls answer with nothing (204). Anything else that isn't complete
  // JSON is a failure, not an empty answer: a response cut off halfway used
  // to come back as {} and crash the page using it.
  const text = await res.text();
  return (text ? JSON.parse(text) : {}) as T;
}

export const api = {
  getBilling: () => request<{ account: Account | null }>("/api/billing"),

  startCheckout: (plan: PlanId, volume: number, cycle: BillingCycle) =>
    request<{ url: string }>("/api/billing/checkout", {
      method: "POST",
      body: JSON.stringify({ plan, volume, cycle }),
    }),

  completeCheckout: (sessionId: string) =>
    request<{ account: Account }>("/api/billing/checkout/return", {
      method: "POST",
      body: JSON.stringify({ sessionId }),
    }),

  getPlans: () => request<PriceCatalog>("/api/plans"),

  updatePlanPrices: (
    changes: { plan: PlanId; volume: number; monthly: number; yearly: number; credits: number }[]
  ) =>
    request<PriceCatalog>("/api/admin/plan-prices", {
      method: "PUT",
      body: JSON.stringify({ changes }),
    }),

  // What requests cost, what each plan's trial gets and what a referral
  // earns; only what's sent changes.
  updateCreditSettings: (changes: {
    costs?: Partial<CreditCosts>;
    trialCredits?: Partial<Record<PlanId, number>>;
    referralRewards?: Partial<ReferralRewards>;
  }) =>
    request<PriceCatalog>("/api/admin/credit-settings", {
      method: "PUT",
      body: JSON.stringify(changes),
    }),

  getPlanPriceHistory: () =>
    request<{ history: PlanPriceChange[] }>("/api/admin/plan-prices/history"),

  getCreditHistory: () =>
    request<{ totals: CreditTotals | null; entries: CreditEntry[] }>("/api/billing/credits"),

  getPayments: () =>
    request<{ upcoming: UpcomingPayment | null; payments: Payment[] }>("/api/billing/payments"),

  // Null until the account has a Stripe customer (a plan was chosen).
  getBillingDetails: () =>
    request<{ details: BillingDetails | null }>("/api/billing/details"),

  saveBillingDetails: (details: BillingDetails) =>
    request<{ details: BillingDetails }>("/api/billing/details", {
      method: "PUT",
      body: JSON.stringify(details),
    }),

  // The Adplaylist-branded PDF of one invoice, saved as a file.
  downloadInvoicePdf: async (invoiceId: string, fileName: string) => {
    const res = await fetch(`${API_URL}/api/billing/payments/${encodeURIComponent(invoiceId)}/pdf`, {
      credentials: "include",
    });
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      throw new ApiError(res.status, body.error ?? "Download failed", body);
    }
    const url = URL.createObjectURL(await res.blob());
    const link = document.createElement("a");
    link.href = url;
    link.download = fileName;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  },

  startPlanNow: () =>
    request<{ account: Account }>("/api/billing/start-now", { method: "POST" }),

  syncBilling: () =>
    request<{ account: Account | null }>("/api/billing/sync", { method: "POST" }),

  openBillingPortal: () =>
    request<{ url: string }>("/api/billing/portal", { method: "POST" }),

  // welcomeBack: they'd deleted their account, and signing in reactivated it.
  login: (email: string, password: string) =>
    request<{ user: User; welcomeBack?: boolean }>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),

  register: (
    fullName: string,
    email: string,
    password: string,
    role: Exclude<Role, "admin">
  ) =>
    request<{ user: User }>("/api/auth/register", {
      method: "POST",
      // With the code of the referral link they arrived through, if any.
      body: JSON.stringify({ fullName, email, password, role, referralCode: getReferralCode() }),
    }).then((res) => {
      clearReferralCode();
      return res;
    }),

  // Signing in with Google also signs up, so it carries the referral code too.
  loginWithGoogle: (credential: string) =>
    request<{ user: User; welcomeBack?: boolean }>("/api/auth/google", {
      method: "POST",
      body: JSON.stringify({ credential, referralCode: getReferralCode() }),
    }).then((res) => {
      clearReferralCode();
      return res;
    }),

  // Null for staff, who have no customer account to refer from.
  getReferrals: () => request<{ referral: ReferralSummary | null }>("/api/referrals"),

  // Whether a referral link's code is real, and what the friend gets.
  checkReferralCode: (code: string) =>
    request<{ valid: boolean; friendCredits: number }>(
      `/api/referrals/check/${encodeURIComponent(code)}`
    ),

  getPromoCodes: () => request<{ promoCodes: PromoCode[] }>("/api/admin/promo-codes"),

  createPromoCode: (data: PromoCodeInput) =>
    request<{ promoCode: PromoCode }>("/api/admin/promo-codes", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  // Off: the code stops working at checkout (subscriptions already using it
  // keep their discount).
  setPromoCodeActive: (id: string, active: boolean) =>
    request<{ promoCode: PromoCode }>(`/api/admin/promo-codes/${encodeURIComponent(id)}`, {
      method: "PUT",
      body: JSON.stringify({ active }),
    }),

  getAdminReferrals: () => request<{ referrals: AdminReferral[] }>("/api/referrals/admin"),

  // Cancels a referral that hasn't paid out, or takes a rewarded one's
  // credits back from both sides.
  reverseReferral: (id: number) =>
    request<{ reversed: boolean }>(`/api/referrals/admin/${id}/reverse`, { method: "POST" }),

  me: () => request<{ user: User }>("/api/auth/me"),

  // Who's signed in on this browser (null for a visitor).
  session: () => request<{ user: User | null }>("/api/auth/session"),

  // Moves a sign-in from before sessions used a cookie over to the cookie.
  migrateSession: (legacyToken: string) =>
    request<{ user: User | null }>("/api/auth/session/migrate", {
      method: "POST",
      headers: { Authorization: `Bearer ${legacyToken}` },
    }),

  logout: () => request<void>("/api/auth/logout", { method: "POST" }),

  // Signs out every device, this one included.
  logoutEverywhere: () => request<void>("/api/auth/logout-all", { method: "POST" }),

  // The other ads an ad's page links to, picked by the server. Card fields
  // only. Never load the whole library for this: it's several MB per page
  // view and ran the website out of memory.
  getRelatedAds: (id: string) =>
    request<RelatedAds>(`/api/ads/${id}/related`, { cache: "no-store" }),

  // Never cached, on the server or in the browser, so an ad that was just
  // added, edited or deleted shows on the very next load.
  getLibraryPage: (query: string, init?: RequestInit) =>
    request<LibraryPage>(`/api/ads/library?${query}`, { cache: "no-store", ...init }),

  getAds: (params?: Record<string, string>) => {
    const qs = params ? `?${new URLSearchParams(params).toString()}` : "";
    return request<{ ads: Ad[]; total?: number }>(`/api/ads${qs}`);
  },

  getAd: (id: string) => request<{ ad: Ad }>(`/api/ads/${id}`),

  // The creative's download link: clean for staff and paid plans,
  // watermarked otherwise.
  getAdDownload: (id: string) =>
    request<{ url: string; watermarked: boolean; fileName?: string; video?: boolean }>(
      `/api/ads/${id}/download`
    ),

  createAd: (data: Partial<Ad>) =>
    request<{ ad: Ad }>("/api/ads", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  updateAd: (id: string, data: Partial<Ad>) =>
    request<{ ad: Ad }>(`/api/ads/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),

  setAdHomeSection: (
    id: string,
    data: { featured?: boolean; heroPlatforms?: string[] }
  ) =>
    request<{ ad: Ad }>(`/api/ads/${id}/home-section`, {
      method: "PATCH",
      body: JSON.stringify(data),
    }),

  deleteAd: (id: string) =>
    request<void>(`/api/ads/${id}`, { method: "DELETE" }),

  uploadFile: async (
    file: File,
    dims?: { width: number; height: number }
  ) => {
    // The API issues a short-lived signed URL and the browser uploads
    // straight to Supabase Storage with it — the file bytes never pass
    // through our own server, which sidesteps a proxy in front of the API
    // (inherited from its original PHP hosting) that corrupts
    // multipart/form-data request bodies.
    const { signedUrl, url } = await request<{
      path: string;
      token: string;
      signedUrl: string;
      url: string;
    }>("/api/uploads/sign", {
      method: "POST",
      body: JSON.stringify({ filename: file.name, contentType: file.type }),
    });

    const putRes = await fetch(signedUrl, {
      method: "PUT",
      headers: { "Content-Type": file.type },
      body: file,
    });
    if (!putRes.ok) {
      throw new ApiError(putRes.status, "Upload failed");
    }

    return { url, width: dims?.width, height: dims?.height };
  },

  getSaved: () => request<{ ads: Ad[] }>("/api/saved"),

  saveAd: (id: string) =>
    request<{ saved: boolean }>(`/api/saved/${id}`, { method: "POST" }),

  unsaveAd: (id: string) =>
    request<{ saved: boolean }>(`/api/saved/${id}`, { method: "DELETE" }),

  getCancelOffer: () => request<{ offer: CancelOffer | null }>("/api/cancellation/offer"),

  acceptCancelOffer: () =>
    request<{ offer: CancelOffer }>("/api/cancellation/offer/accept", { method: "POST" }),

  // Cancels the subscription (for the owner) and deactivates the account.
  deleteAccount: (data: { reason: string; details: string }) =>
    request<{ deactivated: boolean }>("/api/cancellation/delete", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  getCancellationFeedback: () =>
    request<{ feedback: CancellationFeedback[] }>("/api/cancellation/feedback"),

  getSavedFilters: () => request<{ filters: SavedFilter[] }>("/api/saved-filters"),

  createSavedFilter: (data: { name: string; filters: LibraryFilters; isDefault?: boolean }) =>
    request<{ filter: SavedFilter }>("/api/saved-filters", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  updateSavedFilter: (id: number, data: { name?: string; isDefault?: boolean }) =>
    request<{ filter: SavedFilter }>(`/api/saved-filters/${id}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    }),

  deleteSavedFilter: (id: number) =>
    request<{ deleted: boolean }>(`/api/saved-filters/${id}`, { method: "DELETE" }),

  getRequests: () => request<{ requests: CreativeRequest[] }>("/api/requests"),

  // "Request Canva Edit" on an ad with no Canva copy; costs a client credits.
  // alreadyRequested: an open request for it existed, so nothing was charged.
  requestCanvaEdit: (adId: string) =>
    request<{ request: CreativeRequest; alreadyRequested: boolean }>("/api/requests/canva", {
      method: "POST",
      body: JSON.stringify({ adId }),
    }),

  // "Request a similar design" on a live ad; costs credits, like any request.
  requestSimilarDesign: (adId: string) =>
    request<{ request: CreativeRequest; alreadyRequested: boolean }>("/api/requests/similar", {
      method: "POST",
      body: JSON.stringify({ adId }),
    }),

  // Asks for changes to a delivered request; costs a revision's credits.
  requestRevision: (
    id: number,
    data: { notes: string; attachmentUrl?: string; attachmentName?: string }
  ) =>
    request<{ request: CreativeRequest }>(`/api/requests/${id}/revision`, {
      method: "POST",
      body: JSON.stringify(data),
    }),

  createRequest: (data: {
    title: string;
    adUrl: string;
    media?: ("image" | "video")[];
    sizeNeeded?: string;
    extraSizes?: number;
    neededBy?: string;
    notes?: string;
    attachmentUrl?: string;
    attachmentName?: string;
  }) =>
    request<{ request: CreativeRequest }>("/api/requests", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  getAdminPayments: (days: TransactionRange) =>
    request<AdminPayments>(`/api/admin/transactions/payments?days=${days}`),

  getAdminCredits: (days: TransactionRange) =>
    request<AdminCredits>(`/api/admin/transactions/credits?days=${days}`),

  getNotifications: () =>
    request<{ notifications: AppNotification[]; unread: number }>("/api/notifications"),

  markNotificationRead: (id: number) =>
    request<{ ok: true }>(`/api/notifications/${id}/read`, { method: "POST" }),

  markAllNotificationsRead: () =>
    request<{ ok: true }>("/api/notifications/read-all", { method: "POST" }),

  getRequestsQueue: () =>
    request<{ requests: CreativeRequest[] }>("/api/requests/queue"),

  deliverRequest: (id: number, deliveredUrl: string, note?: string) =>
    request<{ request: CreativeRequest }>(`/api/requests/${id}/deliver`, {
      method: "POST",
      body: JSON.stringify({ deliveredUrl, note: note || undefined }),
    }),

  declineRequest: (id: number, reason: string) =>
    request<{ request: CreativeRequest }>(`/api/requests/${id}/decline`, {
      method: "POST",
      body: JSON.stringify({ reason }),
    }),

  // Public: the landing page's "Talk to us" form for custom volumes.
  sendContact: (data: {
    name: string;
    email: string;
    company?: string;
    volume?: string;
    message: string;
    website?: string;
    source?: "brand-page";
  }) =>
    request<{ ok: true }>("/api/contact", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  sendFeedback: (data: {
    message: string;
    email?: string;
    screenshotUrl?: string;
    screenshotName?: string;
    pageUrl?: string;
  }) =>
    request<{ feedback: Feedback }>("/api/feedback", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  getFeedback: () => request<{ feedback: Feedback[] }>("/api/feedback"),

  setFeedbackResolved: (id: number, resolved: boolean) =>
    request<{ feedback: Feedback }>(`/api/feedback/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ resolved }),
    }),

  deleteFeedback: (id: number) =>
    request<void>(`/api/feedback/${id}`, { method: "DELETE" }),

  getProfile: () => request<{ user: User }>("/api/profile"),

  updateProfile: (data: Partial<User> & { fullName?: string }) =>
    request<{ user: User }>("/api/profile", {
      method: "PUT",
      body: JSON.stringify(data),
    }),

  getOnboarding: () =>
    request<{ answers: OnboardingAnswers | null }>("/api/profile/onboarding"),

  // Only the fields passed are changed.
  saveOnboarding: (
    data: Partial<OnboardingFields> & { action?: "complete" | "skip" }
  ) =>
    request<{ answers: OnboardingAnswers }>("/api/profile/onboarding", {
      method: "PUT",
      body: JSON.stringify(data),
    }),

  getAllOnboarding: () =>
    request<{ answers: AdminOnboardingAnswers[] }>("/api/admin/onboarding"),

  getUsers: () => request<{ users: AdminUser[] }>("/api/admin/users"),

  getSignups: () => request<{ signups: AdminSignup[] }>("/api/admin/signups"),

  createUser: (data: NewUserInput) =>
    request<{ user: AdminUser }>("/api/admin/users", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  updateUser: (
    id: number,
    data: {
      fullName: string;
      email: string;
      canManageBlog: boolean;
      canManageBrandPages: boolean;
    }
  ) =>
    request<{ user: AdminUser }>(`/api/admin/users/${id}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    }),

  updateUserRole: (id: number, role: Role) =>
    request<{ user: AdminUser }>(`/api/admin/users/${id}/role`, {
      method: "PATCH",
      body: JSON.stringify({ role }),
    }),

  deleteUser: (id: number) =>
    request<void>(`/api/admin/users/${id}`, { method: "DELETE" }),

  getPublicBrandPage: (slug: string, key?: string) =>
    request<{ page: BrandPage }>(
      `/api/brand-pages/public/${encodeURIComponent(slug)}${
        key ? `?key=${encodeURIComponent(key)}` : ""
      }`
    ),

  getTags: () => request<{ tags: Tag[] }>("/api/tags"),

  createTag: (name: string) =>
    request<{ tag: Tag }>("/api/tags", {
      method: "POST",
      body: JSON.stringify({ name }),
    }),

  // Renaming or deleting a tag changes the ads that carry it.
  renameTag: (id: number, name: string) =>
    request<{ tag: Tag }>(`/api/tags/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ name }),
    }),

  deleteTag: (id: number) =>
    request<void>(`/api/tags/${id}`, { method: "DELETE" }),

  getBrandPages: () => request<{ pages: BrandPage[] }>("/api/brand-pages"),

  getBrandPage: (id: number) =>
    request<{ page: BrandPage }>(`/api/brand-pages/${id}`),

  createBrandPage: (data: BrandPageInput) =>
    request<{ page: BrandPage }>("/api/brand-pages", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  updateBrandPage: (id: number, data: BrandPageInput) =>
    request<{ page: BrandPage }>(`/api/brand-pages/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),

  deleteBrandPage: (id: number) =>
    request<void>(`/api/brand-pages/${id}`, { method: "DELETE" }),

  getPublicBlogPosts: () =>
    request<{ posts: BlogPost[] }>("/api/blog-posts/public"),

  getPublicBlogPost: (slug: string) =>
    request<{ post: BlogPost }>(
      `/api/blog-posts/public/${encodeURIComponent(slug)}`
    ),

  getBlogPosts: () => request<{ posts: BlogPost[] }>("/api/blog-posts"),

  getBlogPost: (id: number) =>
    request<{ post: BlogPost }>(`/api/blog-posts/${id}`),

  createBlogPost: (data: BlogPostInput) =>
    request<{ post: BlogPost }>("/api/blog-posts", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  updateBlogPost: (id: number, data: BlogPostInput) =>
    request<{ post: BlogPost }>(`/api/blog-posts/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),

  deleteBlogPost: (id: number) =>
    request<void>(`/api/blog-posts/${id}`, { method: "DELETE" }),

  getEnquiries: () =>
    request<{ enquiries: ContactEnquiry[]; mailConfigured: boolean }>("/api/contact"),

  getEnquiry: (id: number) => request<{ enquiry: ContactEnquiry }>(`/api/contact/${id}`),

  replyToEnquiry: (id: number, data: { subject: string; body: string }) =>
    request<{ enquiry: ContactEnquiry }>(`/api/contact/${id}/reply`, {
      method: "POST",
      body: JSON.stringify(data),
    }),

  setEnquiryStatus: (id: number, status: EnquiryStatus) =>
    request<{ ok: true }>(`/api/contact/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    }),

  deleteEnquiry: (id: number) => request<void>(`/api/contact/${id}`, { method: "DELETE" }),

  getAuthors: () => request<{ authors: Author[] }>("/api/authors"),

  getAuthor: (slug: string) =>
    request<{ author: Author; ads: Ad[] }>(
      `/api/authors/${encodeURIComponent(slug)}`
    ),

  createAuthor: (data: AuthorInput) =>
    request<{ author: Author }>("/api/authors", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  updateAuthor: (id: number, data: AuthorInput) =>
    request<{ author: Author }>(`/api/authors/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),

  deleteAuthor: (id: number) =>
    request<void>(`/api/authors/${id}`, { method: "DELETE" }),
};

export { ApiError };
