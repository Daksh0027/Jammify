export interface LyricLine {
  time: number; // in seconds
  text: string;
}

export interface LyricsData {
  synced: boolean;
  lines: LyricLine[];
  plainText?: string;
}

/**
 * Parses LRC format lyrics string into an array of LyricLine objects.
 * Handles format: [mm:ss.xx] Text
 */
export function parseLRC(lrcText: string): LyricLine[] {
  if (!lrcText) return [];

  const lines = lrcText.split(/\r?\n/);
  const result: LyricLine[] = [];

  // Matches timestamps like [01:23.45] or [00:12] or [00:12.3] or [00:12.345]
  const timeRegex = /^\[(\d+):(\d+(?:\.\d+)?)\](.*)/;

  for (const line of lines) {
    const trimmed = line.trim();
    const match = trimmed.match(timeRegex);
    if (match) {
      const min = parseInt(match[1], 10);
      const sec = parseFloat(match[2]);
      const text = match[3].trim();
      const time = min * 60 + sec;
      result.push({ time, text });
    }
  }

  // Sort lines by timestamp chronologically
  return result.sort((a, b) => a.time - b.time);
}

/**
 * Fetches lyrics from LRCLIB, using multiple fallback matching strategies.
 */
export async function fetchLyrics(
  title: string,
  artist: string,
  album: string,
  duration: number
): Promise<LyricsData | null> {
  // Clean title: remove metadata tags that could mess up precise signature matches
  const cleanTitle = title
    .replace(/\(explicit\s*version\)/gi, "")
    .replace(/\(clean\s*version\)/gi, "")
    .replace(/\(explicit\)/gi, "")
    .replace(/\(clean\)/gi, "")
    .replace(/- explicit/gi, "")
    .replace(/\(feat\..*?\)/gi, "")
    .replace(/\(ft\..*?\)/gi, "")
    .trim();

  // Extract primary artist for initial searches
  const primaryArtist = artist.split(",")[0].trim();

  const buildUrl = (art: string, tit: string, alb: string) => {
    let url = `https://lrclib.net/api/get?artist_name=${encodeURIComponent(art)}&track_name=${encodeURIComponent(tit)}`;
    if (alb) {
      url += `&album_name=${encodeURIComponent(alb)}`;
    }
    if (duration > 0) {
      url += `&duration=${Math.round(duration)}`;
    }
    return url;
  };

  const attemptFetch = async (url: string) => {
    try {
      const response = await fetch(url, {
        headers: {
          "User-Agent": "Jammify/1.0.0 (https://github.com/DR4KEN/Jammify)"
        }
      });
      if (response.ok) {
        return await response.json();
      }
      return null;
    } catch (e) {
      console.warn("LRCLIB fetch failed for URL:", url, e);
      return null;
    }
  };

  // Try 1: Exact signature (primary artist + clean title + album + duration)
  let data = await attemptFetch(buildUrl(primaryArtist, cleanTitle, album));

  // Try 2: Primary artist + clean title + duration (omit album, in case of album name discrepancies)
  if (!data && album) {
    data = await attemptFetch(buildUrl(primaryArtist, cleanTitle, ""));
  }

  // Try 3: Full artist list + clean title + album + duration
  if (!data && artist !== primaryArtist) {
    data = await attemptFetch(buildUrl(artist, cleanTitle, album));
  }

  // Try 4: Full artist list + clean title + duration (omit album)
  if (!data && artist !== primaryArtist) {
    data = await attemptFetch(buildUrl(artist, cleanTitle, ""));
  }

  // Try 5: Query search endpoint and find closest duration match
  if (!data) {
    try {
      const searchQuery = `${primaryArtist} ${cleanTitle}`;
      const searchUrl = `https://lrclib.net/api/search?q=${encodeURIComponent(searchQuery)}`;
      const searchResponse = await fetch(searchUrl, {
        headers: {
          "User-Agent": "Jammify/1.0.0 (https://github.com/DR4KEN/Jammify)"
        }
      });
      if (searchResponse.ok) {
        const results = await searchResponse.json();
        if (Array.isArray(results) && results.length > 0) {
          // Find record with duration closest to target within 4 seconds
          let bestMatch = null;
          let minDiff = Infinity;
          for (const res of results) {
            const diff = Math.abs(res.duration - duration);
            if (diff < minDiff && diff <= 4) {
              minDiff = diff;
              bestMatch = res;
            }
          }
          if (bestMatch) {
            data = bestMatch;
          } else {
            // Fallback: take first search result if it exists
            data = results[0];
          }
        }
      }
    } catch (e) {
      console.warn("LRCLIB search fallback failed:", e);
    }
  }

  if (!data) return null;

  if (data.syncedLyrics) {
    const lines = parseLRC(data.syncedLyrics);
    if (lines.length > 0) {
      return {
        synced: true,
        lines,
        plainText: data.plainLyrics || undefined
      };
    }
  }

  if (data.plainLyrics) {
    return {
      synced: false,
      lines: [],
      plainText: data.plainLyrics
    };
  }

  return null;
}
