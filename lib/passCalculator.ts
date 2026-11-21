import { JR_PASSES, JrPass } from '@/data/jr_passes';
import { FARE_LEG_BY_ID } from '@/data/fare_legs';
import { TripState, legFare } from '@/hooks/useTrip';

/** One pass bought for a run of consecutive trip days */
export interface PassWindow {
  pass: JrPass;
  days: number;
  /** First and last trip day the pass is valid (1-based, inclusive) */
  start: number;
  end: number;
  /** Price for the whole party */
  price: number;
  /** Ticket money this pass avoids, minus its price */
  savings: number;
}

export interface LegResult {
  uid: string;
  /** What the party pays for this ride under the plan */
  cost: number;
  fullCost: number;
  /** Pass the ride is taken on, if any */
  passId: string | null;
  partial: boolean;
}

export interface Plan {
  windows: PassWindow[];
  total: number;
  savings: number;
  legs: LegResult[];
}

export interface PassComparison {
  /** Buying every ticket separately */
  baseline: number;
  /** Cheapest way first; the no-pass plan is included when nothing beats it */
  plans: Plan[];
  /** Best window for each pass that covers at least one ride, for the per-pass list */
  perPass: { pass: JrPass; best: PassWindow | null; coveredRides: number }[];
}

/** Children (6–11) pay half, rounded down to 10 yen like JR child fares */
const childPrice = (adult: number) => Math.floor(adult / 2 / 10) * 10;
const partyPrice = (adult: number, s: Pick<TripState, 'adults' | 'children'>) =>
  adult * s.adults + childPrice(adult) * s.children;

/** Party cost of one ride while holding a given pass (null = pass doesn't apply) */
function costWithPass(legId: string | undefined, passId: string, s: TripState): number | null {
  const leg = legId ? FARE_LEG_BY_ID[legId] : undefined;
  if (!leg) return null;
  if (leg.covered.includes(passId)) return 0;
  const extra = leg.partial?.[passId];
  return extra != null ? partyPrice(extra, s) : null;
}

export function comparePasses(s: TripState): PassComparison {
  const fullCosts = s.legs.map((l) => partyPrice(legFare(l), s));
  const baseline = fullCosts.reduce((a, b) => a + b, 0);
  const travellers = s.adults + s.children;

  const windows: PassWindow[] = [];
  const perPass: PassComparison['perPass'] = [];

  for (const pass of JR_PASSES) {
    const rideCosts = s.legs.map((l) => costWithPass(l.legId, pass.id, s));
    const coveredRides = rideCosts.filter((c) => c !== null).length;
    let best: PassWindow | null = null;

    if (coveredRides > 0 && travellers > 0) {
      for (const v of pass.variants) {
        const lastStart = Math.max(1, s.days - v.days + 1);
        for (let start = 1; start <= lastStart; start++) {
          const end = start + v.days - 1;
          let avoided = 0;
          s.legs.forEach((l, i) => {
            const c = rideCosts[i];
            if (c !== null && l.day >= start && l.day <= end) avoided += Math.max(0, fullCosts[i] - c);
          });
          const price = partyPrice(v.adult, s);
          const w: PassWindow = { pass, days: v.days, start, end, price, savings: avoided - price };
          windows.push(w);
          if (!best || w.savings > best.savings) best = w;
        }
      }
    }
    perPass.push({ pass, best, coveredRides });
  }

  // Windows on disjoint days save independently, so a plan's saving is the sum.
  // Only windows that save money on their own can be part of a better plan.
  const useful = windows.filter((w) => w.savings > 0).sort((a, b) => b.savings - a.savings);
  const candidates: PassWindow[][] = useful.map((w) => [w]);
  for (let i = 0; i < useful.length; i++) {
    for (let j = i + 1; j < useful.length; j++) {
      const a = useful[i], b = useful[j];
      if (a.end < b.start || b.end < a.start) candidates.push(a.start < b.start ? [a, b] : [b, a]);
    }
  }

  // Exact weighted interval scheduling DP so 3+ disjoint regional pass combinations are also found
  if (useful.length >= 3) {
    const byInterval = new Map<string, PassWindow>();
    for (const w of useful) {
      const key = `${w.start}-${w.end}`;
      const prev = byInterval.get(key);
      if (!prev || w.savings > prev.savings) byInterval.set(key, w);
    }
    const sorted = Array.from(byInterval.values()).sort((a, b) => a.end - b.end || a.start - b.start);
    const n = sorted.length;
    const dp = new Array<number>(n + 1).fill(0);
    const take = new Array<boolean>(n).fill(false);
    const prevIdx = new Array<number>(n).fill(0);
    for (let i = 0; i < n; i++) {
      // Binary search last window ending strictly before sorted[i].start
      let lo = 0, hi = i - 1, p = -1;
      while (lo <= hi) {
        const mid = (lo + hi) >> 1;
        if (sorted[mid].end < sorted[i].start) { p = mid; lo = mid + 1; }
        else hi = mid - 1;
      }
      prevIdx[i] = p + 1;
      const withCur = sorted[i].savings + dp[p + 1];
      if (withCur > dp[i]) {
        dp[i + 1] = withCur;
        take[i] = true;
      } else {
        dp[i + 1] = dp[i];
      }
    }
    const optimal: PassWindow[] = [];
    for (let i = n - 1; i >= 0; ) {
      if (take[i]) {
        optimal.push(sorted[i]);
        i = prevIdx[i] - 1;
      } else {
        i--;
      }
    }
    if (optimal.length >= 2) candidates.push(optimal.reverse());
  }

  const toPlan = (ws: PassWindow[]): Plan => {
    const legs = s.legs.map((l, i): LegResult => {
      const w = ws.find((w) => l.day >= w.start && l.day <= w.end);
      const c = w ? costWithPass(l.legId, w.pass.id, s) : null;
      return c === null || !w
        ? { uid: l.uid, cost: fullCosts[i], fullCost: fullCosts[i], passId: null, partial: false }
        : { uid: l.uid, cost: c, fullCost: fullCosts[i], passId: w.pass.id, partial: c > 0 };
    });
    const savings = ws.reduce((a, w) => a + w.savings, 0);
    return { windows: ws, total: baseline - savings, savings, legs };
  };

  const ranked = candidates
    .map((ws) => ({ ws, savings: ws.reduce((a, w) => a + w.savings, 0) }))
    .sort((a, b) => b.savings - a.savings || a.ws.length - b.ws.length);

  // Keep one plan per set of passes (the best windows for it), top few only
  const seen = new Set<string>();
  const plans: Plan[] = [];
  for (const { ws } of ranked) {
    const key = ws.map((w) => `${w.pass.id}:${w.days}`).join('+');
    if (seen.has(key)) continue;
    seen.add(key);
    plans.push(toPlan(ws));
    if (plans.length >= 4) break;
  }
  plans.push(toPlan([]));

  perPass.sort((a, b) => (b.best?.savings ?? -Infinity) - (a.best?.savings ?? -Infinity));
  return { baseline, plans, perPass };
}
