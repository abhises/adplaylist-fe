"use client";

import { useEffect, useState } from "react";
import AppHeader from "@/components/AppHeader";
import Pagination, { usePagination } from "@/components/Pagination";
import Spinner from "@/components/Spinner";
import { api, type AdminSignup } from "@/lib/api";
import { useRequireRole } from "@/lib/AuthProvider";
import { PLAN_NAMES } from "@/lib/plans";

function day(iso: string) {
  return new Date(iso).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function when(iso: string) {
  return new Date(iso).toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

const FILTERS = [
  { value: "all", label: "All" },
  { value: "card", label: "Card added" },
  { value: "nocard", label: "No card" },
] as const;
type Filter = (typeof FILTERS)[number]["value"];

const th = "py-2 pr-4 text-left text-xs font-medium tracking-[0.08em] text-ink-muted uppercase";
const td = "py-3 pr-4 align-top text-sm";

function planLabel(s: AdminSignup) {
  if (!s.plan) return "—";
  const name = PLAN_NAMES[s.plan as keyof typeof PLAN_NAMES] ?? s.plan;
  return s.creditVolume ? `${name} ${s.creditVolume}` : name;
}

// Where the customer is now, in a few words.
function stage(s: AdminSignup): { text: string; detail?: string; tone: "good" | "wait" | "off" } {
  if (s.deactivatedAt) return { text: "Deleted account", detail: day(s.deactivatedAt), tone: "off" };
  if (!s.cardAdded) {
    return s.paymentRequired
      ? { text: "Must subscribe", detail: "Rejoined, no new trial", tone: "wait" }
      : { text: "Stopped at card page", tone: "wait" };
  }
  switch (s.status) {
    case "trial":
      return {
        text: "In free trial",
        detail: s.trialEndsAt ? `First charge ${day(s.trialEndsAt)}` : undefined,
        tone: "good",
      };
    case "active":
      return {
        text: "Paying",
        detail: s.currentPeriodEnd ? `Renews ${day(s.currentPeriodEnd)}` : undefined,
        tone: "good",
      };
    case "past_due":
      return { text: "Payment failed", tone: "wait" };
    case "cancelled":
      return {
        text: "Cancelled",
        detail: s.currentPeriodEnd ? `Ends ${day(s.currentPeriodEnd)}` : undefined,
        tone: "off",
      };
    default:
      return { text: s.status ? s.status[0].toUpperCase() + s.status.slice(1) : "—", tone: "off" };
  }
}

// Every customer who signed up, and whether they've added card details.
// The free trial starts only once a card is saved in Stripe Checkout, so
// "No card" are people who signed up and stopped at the billing page.
export default function AdminSignupsPage() {
  const { user, ready } = useRequireRole(["admin"]);
  const [rows, setRows] = useState<AdminSignup[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>("all");

  useEffect(() => {
    if (!user) return;
    api
      .getSignups()
      .then(({ signups }) => setRows(signups))
      .catch(() => {
        setError("Couldn't load sign-ups.");
        setRows([]);
      });
  }, [user]);

  const all = rows ?? [];
  const withCard = all.filter((r) => r.cardAdded).length;
  const shown = all.filter(
    (r) => filter === "all" || (filter === "card" ? r.cardAdded : !r.cardAdded)
  );
  const pagination = usePagination(shown.length, "adplaylist_signups_page_size");

  if (!ready || !user) return null;

  const stats = [
    { label: "Signed up", value: all.length },
    { label: "Card added", value: withCard },
    { label: "No card", value: all.length - withCard },
    {
      label: "Added a card",
      value: all.length ? `${Math.round((withCard / all.length) * 100)}%` : "—",
    },
  ];

  return (
    <div className="flex min-h-screen flex-col">
      <AppHeader />
      <main className="flex-1 px-4 py-8 sm:px-10">
        <h1 className="text-3xl font-extrabold text-ink">Sign-ups</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Every customer who created an account, and whether they added card details. The
          7-day free trial only starts once a card is saved, so &ldquo;No card&rdquo; means
          they signed up but stopped at the billing page.
        </p>

        {rows === null ? (
          <div className="mt-8 flex items-center gap-2 text-sm text-ink-muted">
            <Spinner />
            Loading…
          </div>
        ) : (
          <>
            {error && <p className="mt-6 text-sm text-brand">{error}</p>}

            <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {stats.map((s) => (
                <div key={s.label} className="border border-border px-4 py-3">
                  <p className="text-xs tracking-[0.08em] text-ink-muted uppercase">{s.label}</p>
                  <p className="mt-1 text-2xl font-extrabold text-ink tabular-nums">{s.value}</p>
                </div>
              ))}
            </div>

            <div className="mt-6 flex flex-wrap gap-1.5">
              {FILTERS.map((f) => (
                <button
                  key={f.value}
                  type="button"
                  onClick={() => setFilter(f.value)}
                  className={`border px-3 py-1.5 text-xs font-bold ${
                    filter === f.value
                      ? "border-brand/30 bg-brand/10 text-brand"
                      : "border-border text-ink hover:bg-surface-2"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            {shown.length === 0 ? (
              <p className="mt-8 text-sm text-ink-muted">Nobody here yet.</p>
            ) : (
              <>
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full min-w-[760px] border-t border-ink/15">
                    <thead>
                      <tr className="border-b border-ink/15">
                        <th className={th}>Signed up</th>
                        <th className={th}>Who</th>
                        <th className={th}>Card</th>
                        <th className={th}>Plan</th>
                        <th className={th}>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {shown.slice(pagination.start, pagination.end).map((r) => {
                        const st = stage(r);
                        return (
                          <tr key={r.id} className="border-b border-ink/10">
                            <td className={`${td} whitespace-nowrap text-ink-muted`}>
                              {when(r.createdAt)}
                              <p className="text-xs">
                                with {r.signedUpWith === "google" ? "Google" : "email"}
                              </p>
                            </td>
                            <td className={td}>
                              <p className="font-bold text-ink">{r.fullName}</p>
                              <p className="text-xs text-ink-muted">{r.email}</p>
                              {r.company && r.company !== r.fullName && (
                                <p className="text-xs text-ink-muted">{r.company}</p>
                              )}
                            </td>
                            <td className={`${td} whitespace-nowrap`}>
                              {r.cardAdded ? (
                                <span className="bg-emerald-600/15 px-2 py-0.5 text-xs font-bold text-emerald-700 dark:text-emerald-400">
                                  Card added
                                </span>
                              ) : (
                                <span className="bg-brand px-2 py-0.5 text-xs font-bold text-brand-foreground">
                                  No card
                                </span>
                              )}
                            </td>
                            <td className={`${td} whitespace-nowrap text-ink`}>
                              {planLabel(r)}
                              {r.cardAdded && r.billingCycle && (
                                <p className="text-xs text-ink-muted capitalize">
                                  {r.billingCycle}
                                </p>
                              )}
                            </td>
                            <td className={`${td} whitespace-nowrap`}>
                              <p
                                className={
                                  st.tone === "good"
                                    ? "font-bold text-ink"
                                    : st.tone === "wait"
                                      ? "font-bold text-brand"
                                      : "text-ink-muted"
                                }
                              >
                                {st.text}
                              </p>
                              {st.detail && <p className="text-xs text-ink-muted">{st.detail}</p>}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                <Pagination {...pagination.props} />
              </>
            )}
          </>
        )}
      </main>
    </div>
  );
}
