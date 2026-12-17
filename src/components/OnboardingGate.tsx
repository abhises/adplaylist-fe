"use client";

import { usePathname } from "next/navigation";
import OnboardingPopup from "@/components/OnboardingQuestionnaire";
import { mustSubscribe, needsCard, useAuth } from "@/lib/AuthProvider";

// Pages where the questionnaire never pops up: signing in or up, and the
// profile page, which has the same questions inline.
const HIDDEN = ["/login", "/signup", "/profile"];

// Shows the "Tell us about your brand" questionnaire on whichever page a
// signed-in client is on, not just the library: people who go straight to
// an ad or to Requests would otherwise never see it. It waits while the
// owner still has to add a card, so it doesn't get in the way of starting
// the trial, and comes up right after (on the billing page they return to).
export default function OnboardingGate() {
  const { user } = useAuth();
  const pathname = usePathname();

  if (!user || user.role !== "client") return null;
  if (needsCard(user) || mustSubscribe(user)) return null;
  if (HIDDEN.some((p) => pathname === p || pathname.startsWith(`${p}/`))) return null;

  return <OnboardingPopup user={user} />;
}
