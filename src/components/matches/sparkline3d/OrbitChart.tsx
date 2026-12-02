"use client";

import React, {useId, useRef} from "react";
import {Box} from "@mui/material";
import {
    averageDepth, easeOutCubic, points, project, useSceneTime, VIEW_HEIGHT, VIEW_WIDTH,
} from "@/components/matches/sparkline3d/scene";
import {Chart3DProps, createWorld} from "@/components/matches/sparkline3d/world";

const LOOP_SECONDS = 4.5;

/**
 * Variant C, "orbit": the score lines float over a grid floor with a translucent plane at the
 * starting score. The camera orbits gently and a glowing marker replays each team's game.
 */
export default function OrbitChart({teams, startingScore, label}: Chart3DProps) {
    const ref = useRef<SVGSVGElement>(null);
    const glowId = useId();
    const {time, animated} = useSceneTime(ref);
    const world = createWorld(teams);
    const settle = easeOutCubic(time / 2.5);
    const camera = {
        yaw: -0.35 + Math.sin(time * 0.45) * 0.6 * settle,
        pitch: 0.42 + Math.sin(time * 0.31) * 0.1 * settle,
    };
    const progress = easeOutCubic(time / 1.4);

    const grid: {key: string; a: {x: number; y: number}; b: {x: number; y: number}}[] = [];
    const gridStep = Math.max(1, Math.ceil(world.steps / 10));
    for (let round = 0; round <= world.steps; round += gridStep) {
        const a = project({x: world.x(round), y: 0, z: -0.65}, camera);
        const b = project({x: world.x(round), y: 0, z: 0.65}, camera);
        grid.push({key: `x${round}`, a, b});
    }
    teams.forEach((_, i) => {
        const a = project({x: -1, y: 0, z: world.z(i)}, camera);
        const b = project({x: 1, y: 0, z: world.z(i)}, camera);
        grid.push({key: `z${i}`, a, b});
    });

    const level = world.y(startingScore);
    const plane = [
        {x: -1, y: level, z: -0.65}, {x: 1, y: level, z: -0.65},
        {x: 1, y: level, z: 0.65}, {x: -1, y: level, z: 0.65},
    ].map(p => project(p, camera));

    const lines = teams.map((team, i) => {
        const line = world.line(i, progress);
        const projected = line.map(p => project(p, camera));
        const drops = line.map(p => [project(p, camera), project({...p, y: 0}, camera)]);
        // The marker replays the game along the line, each team slightly out of phase.
        const replay = animated ? ((time - 1.4) / LOOP_SECONDS + i * 0.08) % 1 : 1;
        const marker = progress >= 1 && replay >= 0
            ? project(world.line(i, replay).at(-1)!, camera)
            : projected.at(-1);
        return {team, i, projected, drops, marker, depth: averageDepth(projected)};
    }).sort((a, b) => b.depth - a.depth);

    return (
        <Box component="svg" ref={ref} viewBox={`0 0 ${VIEW_WIDTH} ${VIEW_HEIGHT}`}
             sx={{flex: 1, height: VIEW_HEIGHT, minWidth: 0, overflow: "visible"}} role="img" aria-label={label}>
            <defs>
                <filter id={glowId} x="-100%" y="-100%" width="300%" height="300%">
                    <feGaussianBlur stdDeviation="2"/>
                </filter>
            </defs>
            {grid.map(({key, a, b}) => (
                <line key={key} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#e1e3e8" strokeWidth={0.75}/>
            ))}
            <polygon points={points(plane)} fill="#9aa3b5" fillOpacity={0.08}
                     stroke="#b5bccb" strokeDasharray="3 3" strokeWidth={0.75}/>
            {lines.map(({team, i, projected, drops, marker}) => (
                <g key={team.teamId}>
                    {drops.map(([top, bottom], round) => (
                        <line key={round} x1={top.x} y1={top.y} x2={bottom.x} y2={bottom.y}
                              stroke={team.color} strokeOpacity={0.18} strokeWidth={0.75}/>
                    ))}
                    {projected.length > 1 && (
                        <polyline points={points(projected)} fill="none" stroke={team.color}
                                  strokeWidth={i === 0 ? 2.75 : 1.6} strokeLinejoin="round" strokeLinecap="round"/>
                    )}
                    {marker && (
                        <>
                            <circle cx={marker.x} cy={marker.y} r={5} fill={team.color} opacity={0.55} filter={`url(#${glowId})`}/>
                            <circle cx={marker.x} cy={marker.y} r={2.4} fill="#fff" stroke={team.color} strokeWidth={1.5}/>
                        </>
                    )}
                </g>
            ))}
        </Box>
    );
}
