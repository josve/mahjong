import React, {useEffect, useRef} from "react";
import {eightBit} from "./font";
import {C64} from "./palette";
import styles from "./c64.module.css";

const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Calls `frame` on every animation frame, or just once for those who prefer less motion. */
const animate = (frame: (milliseconds: number) => void) => {
    if (reducedMotion()) {
        frame(0);
        return () => undefined;
    }
    let id = requestAnimationFrame(function next(time) {
        frame(time);
        id = requestAnimationFrame(next);
    });
    return () => cancelAnimationFrame(id);
};

/** Sizes the canvas to its element in C64 pixels, and returns the scale. */
const fit = (canvas: HTMLCanvasElement) => {
    const scale = parseFloat(getComputedStyle(canvas).getPropertyValue("--pixel")) || 2;
    const width = Math.ceil(canvas.clientWidth / scale);
    const height = Math.ceil(canvas.clientHeight / scale);
    if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
    }
};

/** Calls `fit` now and when the element changes size. */
const keepFitted = (canvas: HTMLCanvasElement, redraw: () => void) => {
    const observer = new ResizeObserver(() => {
        fit(canvas);
        redraw();
    });
    fit(canvas);
    observer.observe(canvas);
    return () => observer.disconnect();
};

const STAR_COLORS = [C64.darkGrey, C64.grey, C64.white];

export function Starfield() {
    const ref = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        const canvas = ref.current!;
        const context = canvas.getContext("2d")!;
        const stars = Array.from({length: 90}, (_, i) => ({
            x: Math.random(), y: Math.random(), layer: i % STAR_COLORS.length,
        }));
        let lastTime = 0;
        const draw = (time: number) => {
            lastTime = time;
            context.clearRect(0, 0, canvas.width, canvas.height);
            for (const {x, y, layer} of stars) {
                // Brighter stars are closer and move faster.
                const position = (x * canvas.width + time / 1000 * (layer + 1) * 8) % canvas.width;
                context.fillStyle = STAR_COLORS[layer];
                context.fillRect(Math.floor(position), Math.floor(y * canvas.height), 1, 1);
            }
        };
        const stopFitting = keepFitted(canvas, () => draw(lastTime));
        const stop = animate(draw);
        return () => {
            stop();
            stopFitting();
        };
    }, []);

    return <canvas ref={ref} className={styles.stars} aria-hidden/>;
}

const SCROLL_SPEED = 45;
const SCROLL_COLORS = [
    C64.white, C64.white, C64.lightGreen, C64.lightGreen, C64.cyan, C64.cyan, C64.lightBlue, C64.lightBlue,
];

/** The scrolling text on a sine wave that every demo has to have. */
export function Scroller({text}: { readonly text: string }) {
    const ref = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        const canvas = ref.current!;
        const context = canvas.getContext("2d")!;
        const letters = Array.from(text.toLocaleUpperCase("sv-SE"));
        const font = `8px ${eightBit.style.fontFamily}`;
        const still = reducedMotion();
        let lastTime = 0;
        const draw = (time: number) => {
            lastTime = time;
            const {width, height} = canvas;
            const length = letters.length * 8;
            const offset = still ? 0 : width - Math.floor(time / 1000 * SCROLL_SPEED) % (width + length);
            context.globalCompositeOperation = "source-over";
            context.clearRect(0, 0, width, height);
            context.font = font;
            letters.forEach((letter, i) => {
                const x = offset + i * 8;
                if (x <= -8 || x >= width) {
                    return;
                }
                const y = 4 + Math.round(Math.sin(x / 18 + time / 400) * 3);
                SCROLL_COLORS.forEach((color, row) => {
                    context.save();
                    context.beginPath();
                    context.rect(x, y + row, 8, 1);
                    context.clip();
                    context.fillStyle = color;
                    context.fillText(letter, x, y + 7);
                    context.restore();
                });
            });
        };
        const stopFitting = keepFitted(canvas, () => draw(lastTime));
        const stop = animate(draw);
        document.fonts.load(font).then(() => still && draw(0));
        return () => {
            stop();
            stopFitting();
        };
    }, [text]);

    // The text only repeats what the page already says.
    return <canvas ref={ref} className={styles.scroller} aria-hidden/>;
}
