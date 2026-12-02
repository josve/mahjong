"use client";

import React, {useRef} from "react";
import {Box} from "@mui/material";
import {
    averageDepth, easeOutCubic, points, project, useSceneTime, VIEW_HEIGHT, VIEW_WIDTH,
} from "@/components/matches/sparkline3d/scene";
import {Chart3DProps, createWorld} from "@/components/matches/sparkline3d/world";

/**
 * Variant A, "ribbons": every team's score is an extruded ribbon standing in its own lane. The
 * ribbons sweep in from the first round and the camera then sways slowly from side to side.
 */
export default function RibbonChart({teams, startingScore, label}: Chart3DProps) {
    const ref = useRef<SVGSVGElement>(null);
    const {time} = useSceneTime(ref);
    const world = createWorld(teams);
    const camera = {yaw: -0.5 + Math.sin(time * 0.5) * 0.28 * easeOutCubic(time / 2), pitch: 0.4};
    const progress = easeOutCubic(time / 1.6);

    const floor = [
        {x: -1.08, y: 0, z: -0.62}, {x: 1.08, y: 0, z: -0.62},
        {x: 1.08, y: 0, z: 0.62}, {x: -1.08, y: 0, z: 0.62},
    ].map(p => project(p, camera));
    const startLevel = world.y(startingScore);
    const startLine = [{x: -1.08, y: startLevel, z: 0.62}, {x: 1.08, y: startLevel, z: 0.62}].map(p => project(p, camera));

    const ribbons = teams.map((team, i) => {
        const top = world.line(i, progress).map(p => project(p, camera));
        const bottom = world.line(i, progress).map(p => project({...p, y: 0}, camera)).reverse();
        return {team, i, top, area: [...top, ...bottom], depth: averageDepth(top)};
    }).sort((a, b) => b.depth - a.depth);

    return (
        <Box component="svg" ref={ref} viewBox={`0 0 ${VIEW_WIDTH} ${VIEW_HEIGHT}`}
             sx={{flex: 1, height: VIEW_HEIGHT, minWidth: 0, overflow: "visible"}} role="img" aria-label={label}>
            <polygon points={points(floor)} fill="#f3f4f6" stroke="#e2e4e8" strokeWidth={0.75}/>
            <polyline points={points(startLine)} fill="none" stroke="#c8c8c8" strokeDasharray="3 3" strokeWidth={0.75}/>
            {ribbons.map(({team, i, top, area}) => top.length > 1 && (
                <g key={team.teamId}>
                    <polygon points={points(area)} fill={team.color} fillOpacity={0.22}
                             stroke={team.color} strokeOpacity={0.35} strokeWidth={0.5} strokeLinejoin="round"/>
                    <polyline points={points(top)} fill="none" stroke={team.color} strokeWidth={i === 0 ? 2.75 : 1.6}
                              strokeLinejoin="round" strokeLinecap="round"/>
                </g>
            ))}
        </Box>
    );
}
