import { RAIL_STATIONS, type RailStation } from '@/lib/stationsData';

export const TIER_RANK: Record<RailStation['tier'], number> = {
  hub: 0,
  major: 1,
  local: 2,
};

const STATION_SUFFIX_RE = /(?:[站駅역]|\s+(?:station|stn)\.?)$/iu;
const COMPACT_STRIP_RE = /[\s\-_·・　]+/gu;
const EXPLICIT_PATH_SEP_RE =
  /^(.+?)\s*(?:->|→|➡|⇒|至|到|—|--|\s+-\s+|\s+to\s+)\s*(.+)$/iu;

export function normalizeStationToken(raw: string): string {
  return raw.trim().toLowerCase().replace(STATION_SUFFIX_RE, '').trim();
}

export function normalizeCompact(raw: string): string {
  return raw.toLowerCase().replace(COMPACT_STRIP_RE, '');
}

export function getStationCandidates(
  st: RailStation,
  localizedStations?: Record<string, string> | null
): string[] {
  const list: string[] = [st.name, st.ja, st.id, st.id.replace(/-/g, ' ')];
  const locName = localizedStations?.[st.id];
  if (locName) list.push(locName);
  if (st.aliases) {
    for (const alias of st.aliases) {
      if (alias) list.push(alias);
    }
  }
  return list;
}

function isExactCandidateMatch(
  candidate: string,
  token: string,
  compact: string
): boolean {
  const norm = normalizeStationToken(candidate);
  if (!norm) return false;
  if (norm === token) return true;
  if (!compact) return false;
  return normalizeCompact(norm) === compact;
}

function scoreStationCandidateMatch(
  st: RailStation,
  token: string,
  compact: string,
  localizedStations?: Record<string, string> | null
): { exact: boolean; prefix: boolean } | null {
  const candidates = getStationCandidates(st, localizedStations);
  let exact = false;
  let prefix = false;
  let matched = false;

  for (const c of candidates) {
    const norm = normalizeStationToken(c);
    if (!norm) continue;
    const normCompact = normalizeCompact(norm);
    if (norm === token || (compact.length > 0 && normCompact === compact)) {
      exact = true;
      prefix = true;
      matched = true;
      break;
    }
    if (
      norm.includes(token) ||
      (compact.length > 0 && normCompact.includes(compact))
    ) {
      matched = true;
      if (
        norm.startsWith(token) ||
        (compact.length > 0 && normCompact.startsWith(compact))
      ) {
        prefix = true;
      }
    }
  }

  return matched ? { exact, prefix } : null;
}

export function findBestStationMatch(
  rawToken: string,
  localizedStations?: Record<string, string> | null,
  stations: readonly RailStation[] = RAIL_STATIONS
): RailStation | null {
  const token = normalizeStationToken(rawToken);
  const compact = normalizeCompact(token);
  if (!token) return null;

  const exact = stations
    .filter((st) =>
      getStationCandidates(st, localizedStations).some((c) =>
        isExactCandidateMatch(c, token, compact)
      )
    )
    .sort((a, b) => TIER_RANK[a.tier] - TIER_RANK[b.tier] || a.id.localeCompare(b.id));
  if (exact.length > 0) return exact[0];

  if (compact.length < 2) return null;

  const partial = stations
    .map((st) => {
      const score = scoreStationCandidateMatch(st, token, compact, localizedStations);
      return score ? { st, prefix: score.prefix } : null;
    })
    .filter((entry): entry is { st: RailStation; prefix: boolean } => entry !== null)
    .sort(
      (a, b) =>
        Number(b.prefix) - Number(a.prefix) ||
        TIER_RANK[a.st.tier] - TIER_RANK[b.st.tier] ||
        a.st.id.localeCompare(b.st.id)
    );

  return partial[0]?.st ?? null;
}

function isExactStationMatch(
  rawToken: string,
  localizedStations?: Record<string, string> | null,
  stations: readonly RailStation[] = RAIL_STATIONS
): RailStation | null {
  const token = normalizeStationToken(rawToken);
  const compact = normalizeCompact(token);
  if (!token) return null;
  const matches = stations
    .filter((st) =>
      getStationCandidates(st, localizedStations).some((c) =>
        isExactCandidateMatch(c, token, compact)
      )
    )
    .sort((a, b) => TIER_RANK[a.tier] - TIER_RANK[b.tier] || a.id.localeCompare(b.id));
  return matches[0] ?? null;
}

function trySplitPair(
  raw: string,
  boundaryRegex: RegExp,
  localizedStations?: Record<string, string> | null,
  stations: readonly RailStation[] = RAIL_STATIONS
): { from: RailStation; to: RailStation } | null {
  let best: { from: RailStation; to: RailStation; exactScore: number } | null = null;
  let match: RegExpExecArray | null;
  const flags = boundaryRegex.flags.includes('g')
    ? boundaryRegex.flags
    : `${boundaryRegex.flags}g`;
  const re = new RegExp(boundaryRegex.source, flags);

  while ((match = re.exec(raw)) !== null) {
    const left = raw.slice(0, match.index).trim();
    const right = raw.slice(match.index + match[0].length).trim();
    if (!left || !right) continue;

    const fromExact = isExactStationMatch(left, localizedStations, stations);
    const toExact = isExactStationMatch(right, localizedStations, stations);
    const from = fromExact ?? findBestStationMatch(left, localizedStations, stations);
    const to = toExact ?? findBestStationMatch(right, localizedStations, stations);

    if (from && to && from.id !== to.id) {
      const exactScore = (fromExact ? 1 : 0) + (toExact ? 1 : 0);
      if (!best || exactScore > best.exactScore) {
        best = { from, to, exactScore };
        if (exactScore === 2) break;
      }
    }
  }

  return best ? { from: best.from, to: best.to } : null;
}

export function parseTwoStationQuery(
  rawQuery: string,
  localizedStations?: Record<string, string> | null,
  stations: readonly RailStation[] = RAIL_STATIONS
): { from: RailStation; to: RailStation } | null {
  const trimmed = rawQuery.trim();
  if (!trimmed) return null;

  // 1. Explicit directional separators first so hyphenated names like "shin-osaka -> tokyo" stay intact.
  const explicit = trimmed.match(EXPLICIT_PATH_SEP_RE);
  if (explicit) {
    const from = findBestStationMatch(explicit[1], localizedStations, stations);
    const to = findBestStationMatch(explicit[2], localizedStations, stations);
    if (from && to && from.id !== to.id) {
      return { from, to };
    }
  }

  // If the entire query is an exact single-station match (e.g. "Shin-Osaka" or "신오사카"), do not split.
  if (isExactStationMatch(trimmed, localizedStations, stations)) {
    return null;
  }

  // 2. Whitespace boundary split (prefer pairs where both sides match exactly).
  const bySpace = trySplitPair(trimmed, /\s+/u, localizedStations, stations);
  if (bySpace) return bySpace;

  // 3. Bare single-hyphen split (e.g. "tokyo-kyoto"), only when not a single exact station.
  if (trimmed.includes('-')) {
    const byHyphen = trySplitPair(trimmed, /-/u, localizedStations, stations);
    if (byHyphen) return byHyphen;
  }

  return null;
}

export function matchStations(
  rawQuery: string,
  localizedStations?: Record<string, string> | null,
  limit = 8,
  stations: readonly RailStation[] = RAIL_STATIONS
): RailStation[] {
  const token = normalizeStationToken(rawQuery);
  const compact = normalizeCompact(token);
  if (!token) return [];

  return stations
    .map((st) => {
      const score = scoreStationCandidateMatch(st, token, compact, localizedStations);
      return score ? { st, ...score } : null;
    })
    .filter((entry): entry is { st: RailStation; exact: boolean; prefix: boolean } => entry !== null)
    .sort(
      (a, b) =>
        Number(b.exact) - Number(a.exact) ||
        Number(b.prefix) - Number(a.prefix) ||
        TIER_RANK[a.st.tier] - TIER_RANK[b.st.tier] ||
        a.st.id.localeCompare(b.st.id)
    )
    .slice(0, limit)
    .map((entry) => entry.st);
}
