import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export type UserShowStatus =
  | "plan_to_watch"
  | "watchlist"
  | "watching"
  | "partly_watched"
  | "watched"
  | "dropped";

export type ProfileShowStatus = "watched" | "watching" | "partly_watched" | "watchlist";

export type UserShow = {
  tmdb_id: number;
  title: string;
  poster_path: string | null;
  status: string;
  episodes_watched: number;
  total_episodes: number | null;
  episode_runtime: number | null;
  rating: number | null;
  notify: boolean;
  seasons_logged: number[];
  episodes_logged: string[];
  review: string | null;
  favorite: boolean;
  /** User-chosen position in the profile Favorites list (1 = first). */
  favorite_rank: number | null;
  completed_at: string | null;
  watched_from: number | null;
  watched_to: number | null;
  updated_at: string;
};

/** A watch period: a single year (from === to) or a multi-year range. */
export type WatchPeriod = { from: number; to: number };

const SELECT =
  "tmdb_id, title, poster_path, status, episodes_watched, total_episodes, episode_runtime, rating, notify, seasons_logged, episodes_logged, review, favorite, favorite_rank, completed_at, watched_from, watched_to, updated_at";

export const USER_SHOWS_KEY = ["user_shows"] as const;

/** Profile All contains started/completed shows, never a future watch list. */
export function isInProfileAll(show: Pick<UserShow, "status">): boolean {
  return show.status === "watched" || show.status === "watching" ||
    show.status === "partly_watched" || show.status === "dropped";
}

export function useUserShows() {
  return useQuery({
    queryKey: USER_SHOWS_KEY,
    queryFn: async (): Promise<UserShow[]> => {
      const { data, error } = await supabase.from("user_shows").select(SELECT);
      if (error) throw error;
      return (data ?? []) as UserShow[];
    },
    staleTime: 1000 * 30,
  });
}

export function useUserShowMap() {
  const q = useUserShows();
  const map = new Map<number, UserShow>((q.data ?? []).map((s) => [s.tmdb_id, s]));
  return { map, ...q };
}

export function useInvalidateUserShows() {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: USER_SHOWS_KEY });
}

/**
 * Favorites in the order the user gave them: hand-ranked first (1, 2, 3…),
 * then anything never ranked, newest first.
 */
export function sortFavorites(rows: UserShow[]): UserShow[] {
  return rows
    .filter((r) => r.favorite)
    .sort((a, b) => {
      const ar = a.favorite_rank ?? null;
      const br = b.favorite_rank ?? null;
      if (ar != null && br != null && ar !== br) return ar - br;
      if (ar != null && br == null) return -1;
      if (ar == null && br != null) return 1;
      return +new Date(b.updated_at) - +new Date(a.updated_at);
    });
}

/** Persist the user's own Favorites order — first id in the array is number 1. */
export async function setFavoriteOrder(orderedIds: number[]) {
  const results = await Promise.all(
    orderedIds.map((tmdb_id, i) =>
      supabase
        .from("user_shows")
        .update({ favorite_rank: i + 1 } as never)
        .eq("tmdb_id", tmdb_id),
    ),
  );
  const failed = results.find((r) => r.error);
  if (failed?.error) throw failed.error;
}

export type ShowMeta = {
  tmdb_id: number;
  title: string;
  poster_path: string | null;
  total_episodes: number | null;
  episode_runtime?: number | null;
  /** First air year — used as the earliest selectable watch year. */
  first_air_year?: number | null;
};

/**
 * Human progress label. Always shows watched episodes against the series
 * total (plus which seasons are done) so "35 bölüm" can't read as
 * "the whole show is 35 episodes".
 */
export function progressLabel(s: UserShow): string | null {
  const total = s.total_episodes && s.total_episodes > 0 ? s.total_episodes : null;
  const eps = s.episodes_watched ?? 0;
  const seasons = s.seasons_logged ?? [];
  const counts = total ? `${eps}/${total} eps` : `${eps} eps`;
  if (s.status === "watched") return "Watched";
  if (s.status === "dropped") return `Dropped · ${counts}`;
  if (s.status === "partly_watched" || s.status === "watching") {
    const seasonPart =
      seasons.length > 0
        ? `${seasons.map((n) => `S${n}`).join(", ")} done · `
        : "";
    return `${seasonPart}${counts}`;
  }
  if (s.status === "watchlist") return "Listemde";
  return null;
}

/** Stable key for a single episode inside `episodes_logged`. */
export const epKey = (season: number, episode: number) => `${season}x${episode}`;

export function isEpisodeLogged(show: UserShow | undefined, season: number, episode: number) {
  return !!show?.episodes_logged?.includes(epKey(season, episode));
}

export function isSeasonLogged(
  show: UserShow | undefined,
  season: number,
  episodeCount: number,
) {
  if (!show || episodeCount <= 0) return false;
  for (let e = 1; e <= episodeCount; e++) {
    if (!show.episodes_logged?.includes(epKey(season, e))) return false;
  }
  return true;
}

/** How far back a watch still counts as "recent" on the profile. */
export const RECENT_WATCH_DAYS = 60;

/**
 * When the show was actually watched — not when its record was last edited.
 * The watch period the user picked wins; a period in a past year stays in
 * that year even if the entry was typed in today.
 */
export function watchDate(s: UserShow): Date | null {
  if (s.completed_at) return new Date(s.completed_at);
  const to = s.watched_to ?? s.watched_from;
  if (to != null) {
    const now = new Date();
    return to === now.getFullYear()
      ? new Date(s.updated_at)
      : new Date(Date.UTC(to, 11, 15, 12));
  }
  return new Date(s.updated_at);
}

/** True when the watch itself happened recently, not just the record edit. */
export function isRecentWatch(s: UserShow, days = RECENT_WATCH_DAYS) {
  const d = watchDate(s);
  if (!d || isNaN(+d)) return false;
  return Date.now() - d.getTime() <= days * 86_400_000;
}

async function currentUserId() {
  const { data } = await supabase.auth.getUser();
  if (!data.user) throw new Error("Not signed in");
  return data.user.id;
}

async function existing(tmdbId: number) {
  const { data } = await supabase
    .from("user_shows")
    .select(SELECT)
    .eq("tmdb_id", tmdbId)
    .maybeSingle();
  return (data ?? null) as UserShow | null;
}

async function save(row: Record<string, unknown>) {
  const user_id = await currentUserId();
  const { error } = await supabase
    .from("user_shows")
    .upsert({ ...row, user_id, updated_at: new Date().toISOString() } as never, {
      onConflict: "user_id,tmdb_id",
    });
  if (error) throw error;
}

/** Normalised period, falling back to whatever was stored before. */
export function resolvePeriod(period: WatchPeriod | undefined, prev: UserShow | null) {
  const from = period ? Math.min(period.from, period.to) : (prev?.watched_from ?? null);
  const to = period ? Math.max(period.from, period.to) : (prev?.watched_to ?? null);
  return { watched_from: from, watched_to: to };
}

/** Date used for `completed_at` — the last year of the watch period. */
function periodDate(period: WatchPeriod | undefined, prev: UserShow | null) {
  const { watched_to } = resolvePeriod(period, prev);
  if (!watched_to) return undefined;
  const now = new Date();
  return watched_to === now.getFullYear() ? now : new Date(Date.UTC(watched_to, 11, 15, 12));
}

function base(meta: ShowMeta, prev: UserShow | null, period?: WatchPeriod) {
  return {
    tmdb_id: meta.tmdb_id,
    title: meta.title,
    poster_path: meta.poster_path,
    total_episodes: meta.total_episodes ?? prev?.total_episodes ?? null,
    episode_runtime: meta.episode_runtime ?? prev?.episode_runtime ?? null,
    rating: prev?.rating ?? null,
    review: prev?.review ?? null,
    notify: prev?.notify ?? false,
    favorite: prev?.favorite ?? false,
    ...resolvePeriod(period, prev),
  };
}

/** Seasons whose every episode is present in `episodes_logged`. */
function derivedSeasons(keys: string[], episodeCountBySeason: Record<number, number>) {
  const out: number[] = [];
  for (const [s, count] of Object.entries(episodeCountBySeason)) {
    const season = Number(s);
    if (count <= 0) continue;
    let all = true;
    for (let e = 1; e <= count; e++) {
      if (!keys.includes(epKey(season, e))) {
        all = false;
        break;
      }
    }
    if (all) out.push(season);
  }
  return out.sort((a, b) => a - b);
}

/**
 * Persist an exact set of logged episodes. Status reflects real progress:
 * only a complete run (or the explicit "whole series" mark) counts as watched.
 */
async function persistEpisodes(
  meta: ShowMeta,
  keys: string[],
  episodeCountBySeason: Record<number, number>,
  period?: WatchPeriod,
) {
  const prev = await existing(meta.tmdb_id);
  const unique = Array.from(new Set(keys)).sort();
  const total = meta.total_episodes ?? prev?.total_episodes ?? null;
  const complete = total != null && total > 0 && unique.length >= total;
  const status = unique.length === 0
    ? prev?.status === "watchlist"
      ? "watchlist"
      : "watchlist"
    : complete
      ? "watched"
      : "partly_watched";

  await save({
    ...base(meta, prev, period),
    episodes_logged: unique,
    seasons_logged: derivedSeasons(unique, episodeCountBySeason),
    episodes_watched: unique.length,
    status,
    completed_at: complete
      ? (periodDate(period, prev)?.toISOString() ?? prev?.completed_at ?? new Date().toISOString())
      : null,
  });
}

/** Toggle a single episode on/off (tap again to un-mark). */
export async function toggleEpisode(
  meta: ShowMeta,
  season: number,
  episode: number,
  episodeCountBySeason: Record<number, number>,
  period?: WatchPeriod,
) {
  const prev = await existing(meta.tmdb_id);
  const key = epKey(season, episode);
  const current = prev?.episodes_logged ?? [];
  const next = current.includes(key)
    ? current.filter((k) => k !== key)
    : [...current, key];
  await persistEpisodes(meta, next, episodeCountBySeason, period);
  return !current.includes(key);
}

/** Toggle an entire season on/off. */
export async function toggleSeason(
  meta: ShowMeta,
  season: number,
  episodeCountBySeason: Record<number, number>,
  period?: WatchPeriod,
) {
  const prev = await existing(meta.tmdb_id);
  const count = episodeCountBySeason[season] ?? 0;
  const current = prev?.episodes_logged ?? [];
  const seasonKeys = Array.from({ length: count }, (_, i) => epKey(season, i + 1));
  const all = count > 0 && seasonKeys.every((k) => current.includes(k));
  const next = all
    ? current.filter((k) => !seasonKeys.includes(k))
    : [...current, ...seasonKeys];
  await persistEpisodes(meta, next, episodeCountBySeason, period);
  return !all;
}

/** Mark (or unmark) several seasons at once — used by drag-to-select. */
export async function setSeasonsLogged(
  meta: ShowMeta,
  seasons: number[],
  on: boolean,
  episodeCountBySeason: Record<number, number>,
  period?: WatchPeriod,
) {
  const prev = await existing(meta.tmdb_id);
  const keys = seasons.flatMap((s) =>
    Array.from({ length: episodeCountBySeason[s] ?? 0 }, (_, i) => epKey(s, i + 1)),
  );
  const current = prev?.episodes_logged ?? [];
  const next = on ? [...current, ...keys] : current.filter((k) => !keys.includes(k));
  await persistEpisodes(meta, next, episodeCountBySeason, period);
}

/**
 * Explicit "watched the entire series" mark, independent from episode logs.
 * Turning it off falls back to whatever episodes are still logged.
 */
export async function setWholeSeries(
  meta: ShowMeta,
  on: boolean,
  episodeCountBySeason: Record<number, number>,
  period?: WatchPeriod,
) {
  const prev = await existing(meta.tmdb_id);
  if (on) {
    const total = meta.total_episodes ?? prev?.total_episodes ?? 0;
    await save({
      ...base(meta, prev, period),
      episodes_logged: prev?.episodes_logged ?? [],
      seasons_logged: prev?.seasons_logged ?? [],
      episodes_watched: total,
      status: "watched",
      completed_at:
        periodDate(period, prev)?.toISOString() ?? prev?.completed_at ?? new Date().toISOString(),
    });
    return true;
  }
  await persistEpisodes(meta, prev?.episodes_logged ?? [], episodeCountBySeason, period);
  return false;
}

/** Save the user's own rating. Rating alone never implies a full watch. */
export async function rateShow(meta: ShowMeta, rating: number | null, period?: WatchPeriod) {
  const prev = await existing(meta.tmdb_id);
  await save({
    ...base(meta, prev, period),
    rating,
    episodes_logged: prev?.episodes_logged ?? [],
    seasons_logged: prev?.seasons_logged ?? [],
    episodes_watched: prev?.episodes_watched ?? 0,
    status: prev?.status ?? "watchlist",
    completed_at:
      prev?.completed_at ?? ((periodDate(period, prev)?.toISOString() ?? null)),
  });
}

/** Save (or clear) the user's written review, optionally with a rating. */
export async function saveReview(
  meta: ShowMeta,
  review: string | null,
  rating?: number | null,
  period?: WatchPeriod,
) {
  const prev = await existing(meta.tmdb_id);
  await save({
    ...base(meta, prev, period),
    review: review && review.trim().length > 0 ? review.trim() : null,
    rating: rating === undefined ? (prev?.rating ?? null) : rating,
    episodes_logged: prev?.episodes_logged ?? [],
    seasons_logged: prev?.seasons_logged ?? [],
    episodes_watched: prev?.episodes_watched ?? 0,
    status: prev?.status ?? "watchlist",
    completed_at: prev?.completed_at ?? null,
  });
}

/** Mark the entire show as completed (used by the quick log dialog). */
export async function logWholeShow(meta: ShowMeta, _seasonCount: number, period?: WatchPeriod) {
  await setWholeSeries(meta, true, {}, period);
}

/** Log every episode of a season (additive; used by the quick log dialog). */
export async function logSeason(
  meta: ShowMeta,
  season: number,
  episodeCountBySeason: Record<number, number>,
  period?: WatchPeriod,
) {
  const prev = await existing(meta.tmdb_id);
  const count = episodeCountBySeason[season] ?? 0;
  const keys = [
    ...(prev?.episodes_logged ?? []),
    ...Array.from({ length: count }, (_, i) => epKey(season, i + 1)),
  ];
  await persistEpisodes(meta, keys, episodeCountBySeason, period);
}

/** Log a single episode by count: bumps partial progress only. */
export async function logEpisode(meta: ShowMeta, count = 1, period?: WatchPeriod) {
  const prev = await existing(meta.tmdb_id);
  const total = meta.total_episodes ?? prev?.total_episodes ?? null;
  const episodes = Math.min((prev?.episodes_watched ?? 0) + count, total ?? Infinity);
  const complete = total != null && episodes >= total;
  await save({
    ...base(meta, prev, period),
    episodes_logged: prev?.episodes_logged ?? [],
    seasons_logged: prev?.seasons_logged ?? [],
    episodes_watched: episodes,
    status: complete ? "watched" : "partly_watched",
    completed_at: complete
      ? (periodDate(period, prev)?.toISOString() ?? prev?.completed_at ?? new Date().toISOString())
      : null,
  });
}

/** Set an exact watched-episode count (e.g. "sadece 1 bölüm izledim"). */
export async function setEpisodeCount(
  meta: ShowMeta,
  count: number,
  period?: WatchPeriod,
  dropped = false,
) {
  const prev = await existing(meta.tmdb_id);
  const total = meta.total_episodes ?? prev?.total_episodes ?? null;
  const episodes = Math.max(0, Math.min(count, total ?? Infinity));
  const complete = total != null && total > 0 && episodes >= total;
  await save({
    ...base(meta, prev, period),
    episodes_logged: prev?.episodes_logged ?? [],
    seasons_logged: prev?.seasons_logged ?? [],
    episodes_watched: episodes,
    status: dropped ? "dropped" : complete ? "watched" : episodes > 0 ? "partly_watched" : "watchlist",
    completed_at: complete && !dropped
      ? (periodDate(period, prev)?.toISOString() ?? prev?.completed_at ?? new Date().toISOString())
      : null,
  });
}

/** Mark as dropped, keeping whatever progress exists (min 1 episode). */
export async function setDropped(meta: ShowMeta, on: boolean, period?: WatchPeriod) {
  const prev = await existing(meta.tmdb_id);
  if (!on) {
    await setEpisodeCount(meta, prev?.episodes_watched ?? 0, period, false);
    return false;
  }
  await setEpisodeCount(meta, Math.max(1, prev?.episodes_watched ?? 0), period, true);
  return true;
}

/** Add to / remove from watchlist. `notify` opts into new season/episode alerts. */

export async function setWatchlist(meta: ShowMeta, notify: boolean, period?: WatchPeriod) {
  const prev = await existing(meta.tmdb_id);
  await save({
    ...base(meta, prev, period),
    notify,
    episodes_logged: prev?.episodes_logged ?? [],
    seasons_logged: prev?.seasons_logged ?? [],
    episodes_watched: prev?.episodes_watched ?? 0,
    status:
      prev?.status === "watched" || prev?.status === "watching" || prev?.status === "partly_watched"
        ? prev.status
        : "watchlist",
    completed_at: prev?.completed_at ?? null,
  });
}

/** Explicit profile category assignment updates the unique existing show entry. */
export async function assignShowCategory(
  meta: ShowMeta,
  status: ProfileShowStatus,
  period?: WatchPeriod,
) {
  const prev = await existing(meta.tmdb_id);
  await save({
    ...base(meta, prev, period),
    status,
    episodes_logged: prev?.episodes_logged ?? [],
    seasons_logged: prev?.seasons_logged ?? [],
    episodes_watched: status === "watched"
      ? (meta.total_episodes ?? prev?.total_episodes ?? prev?.episodes_watched ?? 0)
      : (prev?.episodes_watched ?? 0),
    completed_at: status === "watched"
      ? (periodDate(period, prev)?.toISOString() ?? prev?.completed_at ?? null)
      : null,
  });
}

/** User-controlled favorite flag. Never inferred from ratings. */
export async function setFavorite(meta: ShowMeta, favorite: boolean, period?: WatchPeriod) {
  const prev = await existing(meta.tmdb_id);
  await save({
    ...base(meta, prev, period),
    favorite,
    // Un-favoriting drops the show out of the order so re-adding it starts
    // at the end instead of resurrecting an old position.
    favorite_rank: favorite ? (prev?.favorite_rank ?? null) : null,
    episodes_logged: prev?.episodes_logged ?? [],
    seasons_logged: prev?.seasons_logged ?? [],
    episodes_watched: prev?.episodes_watched ?? 0,
    status: prev?.status ?? "watchlist",
    completed_at: prev?.completed_at ?? null,
  });
  return favorite;
}

export async function removeShow(tmdbId: number) {
  const { error } = await supabase.from("user_shows").delete().eq("tmdb_id", tmdbId);
  if (error) throw error;
}

export async function setNotify(tmdbId: number, notify: boolean) {
  const { error } = await supabase
    .from("user_shows")
    .update({ notify, updated_at: new Date().toISOString() })
    .eq("tmdb_id", tmdbId);
  if (error) throw error;
}

/** Persist just the watch period for an already-tracked show. `null` clears it. */
export async function setWatchPeriod(tmdbId: number, period: WatchPeriod | null) {
  const watched_from = period ? Math.min(period.from, period.to) : null;
  const watched_to = period ? Math.max(period.from, period.to) : null;
  const { data: prev } = await supabase
    .from("user_shows")
    .select("completed_at")
    .eq("tmdb_id", tmdbId)
    .maybeSingle();
  const patch: Record<string, unknown> = { watched_from, watched_to, updated_at: new Date().toISOString() };
  if (period && prev?.completed_at) {
    const now = new Date();
    const to = Math.max(period.from, period.to);
    patch.completed_at = (to === now.getFullYear() ? now : new Date(Date.UTC(to, 11, 15, 12))).toISOString();
  }
  const { error } = await supabase.from("user_shows").update(patch as never).eq("tmdb_id", tmdbId);
  if (error) throw error;
}
