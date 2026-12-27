import {useCallback, useEffect, useRef, useState} from "react";
import {MatchChartResponse} from "@/types/api";
import {Hand} from "@/types/db";

const RELOAD_INTERVAL_MS = 1000;

/** The hands as a string that only changes when a hand does, whatever order the rows came back in. */
function handsSignature(hands: readonly Hand[]): string {
  const sorted = [...hands].sort((a, b) => a.ROUND - b.ROUND || a.TEAM_ID.localeCompare(b.TEAM_ID));
  return JSON.stringify(sorted);
}

async function fetchMatchChart(matchId: string): Promise<MatchChartResponse | null> {
  try {
    const response = await fetch(`/api/matchChart?matchId=${matchId}`);
    if (!response.ok) {
      console.error(`Error fetching match chart data: HTTP ${response.status}`, await response.text());
      return null;
    }
    return await response.json();
  } catch (error) {
    console.error("Error fetching match chart data:", error);
    return null;
  }
}

/** Loads a match for the chart, and with autoReload keeps it up to date while the match is played. */
export function useMatchChart(matchId: string, autoReload: boolean) {
  const [data, setData] = useState<MatchChartResponse | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  // The hands last shown, so polling notices corrected rounds as well as new ones.
  const shownHands = useRef<string | null>(null);

  const load = useCallback(async () => {
    setLoadFailed(false);
    const loaded = await fetchMatchChart(matchId);
    if (loaded) {
      shownHands.current = handsSignature(loaded.hands);
      setData(loaded);
    } else {
      setLoadFailed(true);
    }
  }, [matchId]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!autoReload) {
      return;
    }
    const reload = async () => {
      const loaded = await fetchMatchChart(matchId);
      const signature = loaded && handsSignature(loaded.hands);
      if (loaded && signature !== shownHands.current) {
        shownHands.current = signature;
        setData(loaded);
      }
    };
    const interval = setInterval(() => {
      void reload();
    }, RELOAD_INTERVAL_MS);
    return () => {
      clearInterval(interval);
    };
  }, [autoReload, matchId]);

  return {data, loadFailed, load};
}
