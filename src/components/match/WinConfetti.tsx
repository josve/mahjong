import React, {useEffect, useRef, useState} from "react";
import Confetti from "react-confetti";
import {Hand, TeamIdToPlayerIds} from "@/types/db";

interface Props {
  readonly hands: readonly Hand[];
  readonly playerId: string | undefined;
  readonly teamIdToPlayerIds: TeamIdToPlayerIds;
  /** Whether the latest round was just registered when the page loads, and not already seen. */
  readonly celebrateLatestOnLoad: boolean;
}

/** Fires confetti when a round arrives that the logged in player won. */
export default function WinConfetti({hands, playerId, teamIdToPlayerIds, celebrateLatestOnLoad}: Props) {
  // How many times confetti has been fired; 0 means none yet.
  const [burst, setBurst] = useState(0);
  // The latest round already celebrated or shown when the page loaded.
  const latestRoundSeen = useRef<number | null>(null);

  useEffect(() => {
    const latestRound = Math.max(0, ...hands.map((hand) => hand.ROUND));
    // Celebrate a round once, when it arrives; a corrected round is not a new win.
    latestRoundSeen.current ??= celebrateLatestOnLoad ? latestRound - 1 : latestRound;
    if (latestRound <= latestRoundSeen.current) {
      return;
    }
    latestRoundSeen.current = latestRound;

    const winner = hands.find((hand) => hand.ROUND === latestRound && hand.IS_WINNER)?.TEAM_ID;
    const winners = winner ? [winner, ...new Map(Object.entries(teamIdToPlayerIds)).get(winner) ?? []] : [];
    if (playerId && winners.some((id) => String(id) === String(playerId))) {
      setBurst((current) => current + 1);
    }
  }, [hands, playerId, teamIdToPlayerIds, celebrateLatestOnLoad]);

  // A new key starts a fresh burst, also when the same team wins again.
  return burst > 0 && <Confetti key={burst} recycle={false}/>;
}
