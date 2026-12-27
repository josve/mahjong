import {useCallback, useEffect, useRef, useState} from "react";
import {MatchChartResponse} from "@/types/api";
import {Hand} from "@/types/db";

const RELOAD_INTERVAL_MS = 1000;

/** The hands as a string that only changes when a hand does, whatever order the rows came back in. */
function handsSignature(hands: readonly Hand[]): string {
  const sorted = [...hands].sort((a, b) => a.ROUND - b.ROUND || a.TEAM_ID.localeCompare(b.TEAM_ID));
  return JSON.stringify(sorted);
}

async function fetchMatchChart(matchId: string): Promise<MatchChartResponse> {
  const response = await fetch(`/api/matchChart?matchId=${encodeURIComponent(matchId)}`);
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}: ${await response.text()}`);
  }
  return response.json();
}

interface Options {
  readonly matchId: string;
  /** Whether to keep the match up to date while it is played. */
  readonly autoReload: boolean;
}

/** Loads a match for the chart. */
export function useMatchChart({matchId, autoReload}: Options) {
  const [data, setData] = useState<MatchChartResponse>();
  const [loadFailed, setLoadFailed] = useState(false);
  // The hands last shown, so polling notices corrected rounds as well as new ones.
  const shownHands = useRef<string>(undefined);

  const load = useCallback(async () => {
    setLoadFailed(false);
    try {
      const loaded = await fetchMatchChart(matchId);
      shownHands.current = handsSignature(loaded.hands);
      setData(loaded);
    } catch (error) {
      console.error("Error fetching match chart data:", error);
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
      try {
        const loaded = await fetchMatchChart(matchId);
        const signature = handsSignature(loaded.hands);
        if (signature !== shownHands.current) {
          shownHands.current = signature;
          setData(loaded);
        }
      } catch (error) {
        // Keep what is shown; the next reload may work.
        console.error("Error fetching match chart data:", error);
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
