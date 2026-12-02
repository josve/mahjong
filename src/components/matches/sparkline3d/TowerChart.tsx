"use client";

import React, {useRef} from "react";
import {Box} from "@mui/material";
import {
    averageDepth, clamp01, easeOutCubic, points, project, Projected, shade, useSceneTime, Vec3, VIEW_HEIGHT, VIEW_WIDTH,
} from "@/components/matches/sparkline3d/scene";
import {Chart3DProps, createWorld} from "@/components/matches/sparkline3d/world";

interface Face {
    readonly key: string;
    readonly corners: Projected[];
    readonly fill: string;
}

/**
 * Variant B, "towers": a 3D bar for every team after every round, like a city skyline. The bars
 * rise round by round and the camera then turns slowly around the skyline.
 */
export default function TowerChart({teams, label}: Chart3DProps) {
    const ref = useRef<SVGSVGElement>(null);
    const {time} = useSceneTime(ref);
    const world = createWorld(teams);
    const camera = {yaw: -0.45 + Math.sin(time * 0.4) * 0.35 * easeOutCubic((time - 1) / 2), pitch: 0.5};

    const width = (2 / Math.max(1, world.steps)) * 0.32;
    const depth = world.laneGap * 0.28;
    const boxes: {depth: number; faces: Face[]}[] = [];

    teams.forEach((team, i) => {
        for (let round = 1; round <= world.steps; round++) {
            const grow = easeOutCubic((time - round * 0.06 - (teams.length - 1 - i) * 0.05) / 0.55);
            if (grow <= 0) {
                continue;
            }
            const height = Math.max(0.01, world.y(team.history[round]) * grow);
            const cx = world.x(round) - (1 / Math.max(1, world.steps));
            const cz = world.z(i);
            const corner = (dx: number, top: boolean, dz: number): Vec3 =>
                ({x: cx + dx * width, y: top ? height : 0, z: cz + dz * depth});
            const quad = (...cs: Vec3[]) => cs.map(c => project(c, camera));

            const top = quad(corner(-1, true, -1), corner(1, true, -1), corner(1, true, 1), corner(-1, true, 1));
            const front = quad(corner(-1, false, -1), corner(1, false, -1), corner(1, true, -1), corner(-1, true, -1));
            const left = quad(corner(-1, false, -1), corner(-1, false, 1), corner(-1, true, 1), corner(-1, true, -1));
            const right = quad(corner(1, false, -1), corner(1, false, 1), corner(1, true, 1), corner(1, true, -1));
            const side = averageDepth(left) < averageDepth(right) ? left : right;
            const key = `${team.teamId}-${round}`;

            boxes.push({
                depth: averageDepth(top),
                faces: [
                    {key: `${key}-side`, corners: side, fill: shade(team.color, 0.62)},
                    {key: `${key}-front`, corners: front, fill: shade(team.color, 0.85)},
                    {key: `${key}-top`, corners: top, fill: shade(team.color, 1.25 + 0.15 * clamp01(1 - grow))},
                ],
            });
        }
    });
    boxes.sort((a, b) => b.depth - a.depth);

    const floor = [
        {x: -1.06, y: 0, z: -0.64}, {x: 1.02, y: 0, z: -0.64},
        {x: 1.02, y: 0, z: 0.64}, {x: -1.06, y: 0, z: 0.64},
    ].map(p => project(p, camera));

    return (
        <Box component="svg" ref={ref} viewBox={`0 0 ${VIEW_WIDTH} ${VIEW_HEIGHT}`}
             sx={{flex: 1, height: VIEW_HEIGHT, minWidth: 0, overflow: "visible"}} role="img" aria-label={label}>
            <polygon points={points(floor)} fill="#f3f4f6" stroke="#e2e4e8" strokeWidth={0.75}/>
            {boxes.flatMap(box => box.faces).map(face => (
                <polygon key={face.key} points={points(face.corners)} fill={face.fill}
                         stroke="rgba(255,255,255,0.55)" strokeWidth={0.35} strokeLinejoin="round"/>
            ))}
        </Box>
    );
}
