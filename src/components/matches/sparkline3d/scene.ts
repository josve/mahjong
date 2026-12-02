"use client";

import {RefObject, useEffect, useState} from "react";

/** A point in the chart's world: x along the rounds, y the score, z the team lanes (all roughly -1..1). */
export interface Vec3 {
    readonly x: number;
    readonly y: number;
    readonly z: number;
}

export interface Camera {
    /** Rotation around the vertical axis, in radians. */
    readonly yaw: number;
    /** Tilt downwards towards the floor, in radians. */
    readonly pitch: number;
}

export interface Projected {
    readonly x: number;
    readonly y: number;
    /** Distance from the camera after rotation; larger is further away. Used for painter's sorting. */
    readonly depth: number;
}

export const VIEW_WIDTH = 240;
export const VIEW_HEIGHT = 120;
const FOCAL = 4.2;
const SCALE_X = 108;
const SCALE_Y = 84;
const CENTER_Y = 74;

/** Rotates the point with the camera and projects it with a simple perspective onto the SVG viewBox. */
export function project(point: Vec3, camera: Camera): Projected {
    const cosY = Math.cos(camera.yaw);
    const sinY = Math.sin(camera.yaw);
    const x1 = point.x * cosY + point.z * sinY;
    const z1 = -point.x * sinY + point.z * cosY;

    const cosP = Math.cos(camera.pitch);
    const sinP = Math.sin(camera.pitch);
    // The camera sits above the floor looking down, so far points (large z) rise on screen.
    const y2 = point.y * cosP + z1 * sinP;
    const z2 = -point.y * sinP + z1 * cosP;

    const scale = FOCAL / (FOCAL + z2);
    return {
        x: VIEW_WIDTH / 2 + x1 * scale * SCALE_X,
        y: CENTER_Y - y2 * scale * SCALE_Y,
        depth: z2,
    };
}

export function points(projected: readonly Projected[]): string {
    return projected.map(p => `${p.x.toFixed(2)},${p.y.toFixed(2)}`).join(" ");
}

export function averageDepth(projected: readonly Projected[]): number {
    return projected.reduce((sum, p) => sum + p.depth, 0) / projected.length;
}

export const clamp01 = (value: number) => Math.min(1, Math.max(0, value));
export const easeOutCubic = (value: number) => 1 - Math.pow(1 - clamp01(value), 3);

/** Darkens (factor < 1) or lightens (factor > 1) an `rgb(...)` or `#rrggbb` color. */
export function shade(color: string, factor: number): string {
    let rgb: number[];
    const match = /rgb\((\d+),\s*(\d+),\s*(\d+)\)/.exec(color);
    if (match) {
        rgb = [Number(match[1]), Number(match[2]), Number(match[3])];
    } else {
        const hex = color.replace("#", "");
        rgb = [0, 2, 4].map(i => parseInt(hex.slice(i, i + 2), 16) || 0);
    }
    const out = rgb.map(c => factor <= 1 ? c * factor : c + (255 - c) * (factor - 1));
    return `rgb(${out.map(c => Math.round(Math.min(255, Math.max(0, c)))).join(", ")})`;
}

/** Time used when animations are turned off: intros are finished and the camera is at rest. */
export const STATIC_TIME = 1000;

/**
 * Seconds the chart has been visible on screen. It only advances while the element is in view, so
 * the intro plays when the card is scrolled to and off-screen cards cost nothing. With reduced
 * motion it is fixed at {@link STATIC_TIME}.
 */
export function useSceneTime(ref: RefObject<Element | null>): {time: number; animated: boolean} {
    const [time, setTime] = useState(0);
    const [animated, setAnimated] = useState(true);

    useEffect(() => {
        const element = ref.current;
        if (!element || typeof window === "undefined") {
            return;
        }
        if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches || typeof IntersectionObserver === "undefined") {
            setAnimated(false);
            setTime(STATIC_TIME);
            return;
        }

        let frame = 0;
        let visible = false;
        let last = 0;
        let elapsed = 0;
        const tick = (now: number) => {
            // Cap the step so a background tab does not jump the animation forward.
            elapsed += Math.min(0.05, (now - last) / 1000);
            last = now;
            setTime(elapsed);
            frame = requestAnimationFrame(tick);
        };
        const observer = new IntersectionObserver(([entry]) => {
            if (entry.isIntersecting && !visible) {
                visible = true;
                last = performance.now();
                frame = requestAnimationFrame(tick);
            } else if (!entry.isIntersecting && visible) {
                visible = false;
                cancelAnimationFrame(frame);
            }
        });
        observer.observe(element);
        return () => {
            observer.disconnect();
            cancelAnimationFrame(frame);
        };
    }, [ref]);

    return {time, animated};
}
