export interface OnlineSearchSettings {
  provider: "youtube" | "json";
  apiKey?: string;
  endpoint?: string;
  ignoreSsl?: boolean;
  karaokeOnly?: boolean;
}
type SearchConfig = { provider: "youtube"; apiKey: string } | { provider: "json"; endpoint: string };
export interface OnlineVideo {
  id: string;
  title: string;
  description: string;
  link: string;
  thumbnail: string;
  channel: string;
  duration: string;
}
interface YoutubeSearchResponse {
  items?: Array<{
    id?: { videoId?: string };
    snippet?: {
      title?: string;
      description?: string;
      liveBroadcastContent?: string;
      channelTitle?: string;
      thumbnails?: Partial<Record<"high" | "medium" | "default", { url?: string }>>;
    };
  }>;
  error?: { errors?: Array<{ reason?: string }> };
}

const videoIdPattern = /^[a-zA-Z0-9_-]{11}$/;
const queryPlaceholder = "{{query}}";

export function validateSearchSettings(settings: OnlineSearchSettings | null | undefined): SearchConfig {
  if (!settings) {
    throw new Error("SETTINGS_REQUIRED");
  }

  if (settings?.provider === "youtube") {
    const apiKey =
      typeof settings.apiKey === "string"
        ? settings.apiKey.trim()
        : "";
    if (!apiKey) throw new Error("API_KEY_REQUIRED");
    return { provider: "youtube", apiKey };
  }

  if (settings?.provider === "json") {
    const endpoint =
      typeof settings.endpoint === "string"
        ? settings.endpoint.trim()
        : "";
    if (!endpoint.includes(queryPlaceholder))
      throw new Error("QUERY_PLACEHOLDER_REQUIRED");
    if (!endpoint.split("#")[0].includes(queryPlaceholder))
      throw new Error("INVALID_ENDPOINT");
    let url;
    try {
      url = new URL(
        endpoint.replaceAll(
          queryPlaceholder,
          "karaose-query",
        ),
      );
    } catch {
      throw new Error("INVALID_ENDPOINT");
    }
    if (
      !["http:", "https:"].includes(url.protocol) ||
      url.username ||
      url.password ||
      url.host.includes("karaose-query") ||
      /\{\{.*?\}\}/.test(
        endpoint.replaceAll(queryPlaceholder, ""),
      )
    ) {
      throw new Error("INVALID_ENDPOINT");
    }
    return { provider: "json", endpoint };
  }
  throw new Error("PROVIDER_REQUIRED");
}

export function youtubeVideoId(link: unknown): string | null {
  if (typeof link !== "string") return null;
  try {
    const url = new URL(link);
    if (
      !["http:", "https:"].includes(url.protocol) ||
      url.username ||
      url.password
    )
      return null;
    const host = url.hostname.toLowerCase();
    let id: string | null | undefined;
    if (host === "youtu.be")
      id = url.pathname.split("/")[1];
    else if (
      [
        "youtube.com",
        "www.youtube.com",
        "m.youtube.com",
        "music.youtube.com",
        "www.youtube-nocookie.com",
        "youtube-nocookie.com",
      ].includes(host)
    ) {
      id =
        url.pathname === "/watch"
          ? url.searchParams.get("v")
          : /^\/(?:embed|shorts|live)\//.test(url.pathname)
            ? url.pathname.split("/")[2]
            : null;
    }
    return id && videoIdPattern.test(id) ? id : null;
  } catch {
    return null;
  }
}

const stringOf = (value: unknown) =>
  typeof value === "string" ? value.trim() : "";

function thumbnailUrl(value: unknown, id: string) {
  try {
    const url = new URL(stringOf(value));
    if (
      ["http:", "https:"].includes(url.protocol) &&
      !url.username &&
      !url.password
    )
      return url.href;
  } catch {
    /* Use YouTube's thumbnail when the endpoint omits one. */
  }
  return `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
}

function decodeTitle(value: unknown) {
  const named: Record<string, string> = {
    amp: "&",
    quot: '"',
    apos: "'",
    lt: "<",
    gt: ">",
  };
  return stringOf(value).replace(
    /&(#x[\da-f]+|#\d+|amp|quot|apos|lt|gt);/gi,
    (entity: string, name: string) => {
      if (name[0] !== "#")
        return named[name.toLowerCase()] ?? entity;
      const number =
        name[1].toLowerCase() === "x"
          ? parseInt(name.slice(2), 16)
          : Number(name.slice(1));
      return number > 0 && number <= 0x10ffff
        ? String.fromCodePoint(number)
        : entity;
    },
  );
}

export function parseJsonResults(data: unknown): OnlineVideo[] {
  if (!Array.isArray(data))
    throw new Error("INVALID_RESULTS");
  const results: OnlineVideo[] = [];
  const seen = new Set();
  for (const item of data) {
    if (!item || typeof item !== "object") continue;
    const id = youtubeVideoId(item.link);
    const title = stringOf(item.title);
    if (!id || !title || seen.has(id)) continue;
    seen.add(id);
    results.push({
      id,
      title,
      description: stringOf(item.description),
      link: `https://www.youtube.com/watch?v=${id}`,
      thumbnail: thumbnailUrl(item.thumbnail, id),
      channel: stringOf(item.channel),
      duration: stringOf(item.duration),
    });
    if (results.length === 50) break;
  }
  if (data.length && !results.length)
    throw new Error("INVALID_RESULTS");
  return results;
}

export function parseYoutubeApiResults(data: YoutubeSearchResponse): OnlineVideo[] {
  if (!Array.isArray(data?.items))
    throw new Error("INVALID_RESULTS");
  return parseJsonResults(
    data.items
      .filter(
        (item) =>
          !["live", "upcoming"].includes(
            item?.snippet?.liveBroadcastContent ?? "",
          ),
      )
      .map((item) => ({
        title: decodeTitle(item?.snippet?.title),
        description: item?.snippet?.description,
        link: `https://www.youtube.com/watch?v=${item?.id?.videoId ?? ""}`,
        thumbnail:
          item?.snippet?.thumbnails?.high?.url ??
          item?.snippet?.thumbnails?.medium?.url ??
          item?.snippet?.thumbnails?.default?.url,
        channel: item?.snippet?.channelTitle,
      })),
  );
}

export function buildSearchRequest(settings: OnlineSearchSettings, term: string) {
  const config = validateSearchSettings(settings);
  if (
    typeof term !== "string" ||
    !term.trim() ||
    term.trim().length > 160
  )
    throw new Error("INVALID_QUERY");
  const query = term.trim().replace(/\s+/g, " ");
  const karaokeOnly = settings.karaokeOnly !== false;
  if (config.provider === "json") {
    let url = config.endpoint.replaceAll(
      queryPlaceholder,
      encodeURIComponent(query),
    );
    try {
      const parsed = new URL(url);
      if (
        parsed.pathname.includes("/youtube/video") &&
        !parsed.searchParams.has("karaokeOnly")
      ) {
        parsed.searchParams.set(
          "karaokeOnly",
          String(karaokeOnly),
        );
        url = parsed.href;
      }
    } catch {
      /* Leave custom URL untouched if parsing fails. */
    }
    return {
      provider: "json",
      query,
      url,
    };
  }
  const searchQuery =
    karaokeOnly && !/\bkaraoke\b/i.test(query)
      ? `${query} karaoke`
      : query;
  const url = new URL(
    "https://www.googleapis.com/youtube/v3/search",
  );
  url.search = new URLSearchParams({
    part: "snippet",
    type: "video",
    maxResults: "20",
    q: searchQuery,
    videoEmbeddable: "true",
    videoSyndicated: "true",
    key: config.apiKey,
  }).toString();
  return {
    provider: "youtube",
    query: searchQuery,
    url: url.href,
  };
}

export async function searchOnlineKaraoke(
  settings: OnlineSearchSettings,
  term: string,
  { fetcher = globalThis.fetch, signal }: { fetcher?: typeof fetch; signal?: AbortSignal } = {},
) {
  const request = buildSearchRequest(settings, term);
  const controller = new AbortController();
  let timedOut = false;
  const abort = () => controller.abort();

  if (signal?.aborted) {
    abort();
  }
  signal?.addEventListener("abort", abort, { once: true });

  const timeout = setTimeout(() => {
    timedOut = true;
    abort();
  }, 20000);

  try {
    const response = await fetcher(request.url, {
      headers: { Accept: "application/json" },
      signal: controller.signal,
    });
    let data: YoutubeSearchResponse;
    try {
      data = await response.json();
    } catch {
      throw new Error(
        response.ok ? "INVALID_JSON" : "SEARCH_FAILED",
      );
    }
    if (!response.ok) {
      if (request.provider === "youtube") {
        const reasons =
          data?.error?.errors?.map(
            (error) => error.reason,
          ) ?? [];
        if (
          reasons.some((reason) =>
            [
              "quotaExceeded",
              "dailyLimitExceeded",
              "rateLimitExceeded",
            ].includes(reason ?? ""),
          )
        )
          throw new Error("API_QUOTA_EXCEEDED");
        if (
          response.status === 400 ||
          response.status === 401 ||
          response.status === 403
        )
          throw new Error("API_KEY_REJECTED");
      }
      throw new Error("SEARCH_FAILED");
    }
    const videos =
      request.provider === "youtube"
        ? parseYoutubeApiResults(data)
        : parseJsonResults(data);
    return { query: request.query, videos };
  } catch (error) {
    if (timedOut) throw new Error("SEARCH_TIMEOUT");
    if (signal?.aborted)
      throw new Error("SEARCH_CANCELLED");
    if (
      [
        "INVALID_JSON",
        "INVALID_RESULTS",
        "API_QUOTA_EXCEEDED",
        "API_KEY_REJECTED",
        "SEARCH_FAILED",
      ].includes(error instanceof Error ? error.message : "")
    )
      throw error;
    throw new Error("SEARCH_FAILED");
  } finally {
    clearTimeout(timeout);
    signal?.removeEventListener("abort", abort);
  }
}
