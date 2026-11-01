import type { SupabaseClient } from "@supabase/supabase-js";
import type { TextKey } from "@/lib/texts";
import type { Bet, BetResult } from "@/lib/types";

/**
 * De fem rättningarna, samma på alla enheter: Levande, Vinst, Förlust, Push
 * och Void. Push och Void ger båda insatsen tillbaka och sparas därför som
 * result = 'void' (payout, statistik och vyer är oförändrade); bets.is_push
 * skiljer dem åt i visningen.
 */
export type SettleChoice = "open" | "win" | "loss" | "push" | "void";

export const SETTLE_CHOICES: Array<{ value: SettleChoice; label: TextKey }> = [
  { value: "open", label: "spelbok.settle.open" },
  { value: "win", label: "spelbok.settle.win" },
  { value: "loss", label: "spelbok.settle.loss" },
  { value: "push", label: "spelbok.settle.push" },
  { value: "void", label: "spelbok.settle.void" },
];

export function settleChoiceOf(
  bet: Pick<Bet, "result"> & { is_push?: boolean | null }
): SettleChoice {
  switch (bet.result) {
    case "win":
    case "halfwin":
      return "win";
    case "loss":
    case "halfloss":
      return "loss";
    case "void":
      return bet.is_push ? "push" : "void";
    default:
      return "open";
  }
}

export function settleChoiceLabel(choice: SettleChoice): TextKey {
  return SETTLE_CHOICES.find((c) => c.value === choice)!.label;
}

/** Levande grå, Vinst grön, Förlust röd, Push ljusblå, Void gul. */
export function settleChoiceTone(choice: SettleChoice) {
  switch (choice) {
    case "win":
      return { bg: "bg-win/15", fg: "text-win", border: "border-win/40" };
    case "loss":
      return { bg: "bg-loss/15", fg: "text-loss", border: "border-loss/40" };
    case "push":
      return {
        bg: "bg-[var(--push-soft)]",
        fg: "text-push",
        border: "border-[var(--push-border)]",
      };
    case "void":
      return {
        bg: "bg-yellow/15",
        fg: "text-yellow",
        border: "border-yellow/40",
      };
    default:
      return {
        bg: "bg-panel-2",
        fg: "text-text-soft",
        border: "border-line-hover",
      };
  }
}

export function settleResult(choice: SettleChoice): BetResult {
  return choice === "push" ? "void" : choice;
}

/** Spelet som det ser ut efter rättningen — för den lokala visningen innan servern svarat. */
export function withSettleChoice<T extends Pick<Bet, "result">>(
  bet: T,
  choice: SettleChoice
): T & { is_push: boolean } {
  return { ...bet, result: settleResult(choice), is_push: choice === "push" };
}

/**
 * Sparar rättningen. Saknas kolumnen is_push (db/bet-push.sql inte körd)
 * sparas resultatet ändå, så att rättningen aldrig slutar fungera —
 * Push visas då som Void tills migreringen är körd.
 */
export async function saveSettleChoice(
  supabase: SupabaseClient,
  betId: string,
  choice: SettleChoice
) {
  const result = settleResult(choice);
  const base = {
    result,
    settled_at: result === "open" ? null : new Date().toISOString(),
    settled_by: result === "open" ? null : "user",
  };
  const { error } = await supabase
    .from("bets")
    .update({ ...base, is_push: choice === "push" })
    .eq("id", betId);
  if (error && /is_push/.test(error.message)) {
    return supabase.from("bets").update(base).eq("id", betId);
  }
  return { error };
}

/** Utfallet som spåras i GA4. null när rättningen ångras till Levande. */
export function settleChoiceOutcome(
  choice: SettleChoice
): "win" | "loss" | "push" | "void" | null {
  return choice === "open" ? null : choice;
}
