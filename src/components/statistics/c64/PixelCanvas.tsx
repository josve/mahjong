import React, {useEffect, useRef, useState} from "react";
import {eightBit} from "./font";
import styles from "./c64.module.css";

export const CHAR = 8;

/** Draws in whole C64 pixels; the canvas is scaled up without smoothing. */
export interface Pen {
    width: number;
    height: number;
    rect: (x: number, y: number, width: number, height: number, color: string) => void;
    line: (x0: number, y0: number, x1: number, y1: number, color: string, thickness?: number) => void;
    dots: (x: number, y: number, width: number, gap: number, color: string) => void;
    disc: (x: number, y: number, radius: number, color: string) => void;
    text: (text: string, x: number, y: number, color: string) => void;
}

const createPen = (context: CanvasRenderingContext2D, width: number, height: number): Pen => {
    const rect: Pen["rect"] = (x, y, w, h, color) => {
        context.fillStyle = color;
        context.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
    };
    return {
        width,
        height,
        rect,
        line: (x0, y0, x1, y1, color, thickness = 2) => {
            const steps = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
            for (let i = 0; i <= steps; i++) {
                rect(x0 + (x1 - x0) * i / steps, y0 + (y1 - y0) * i / steps, thickness, thickness, color);
            }
        },
        dots: (x, y, w, gap, color) => {
            for (let i = 0; i < w; i += gap) {
                rect(x + i, y, 1, 1, color);
            }
        },
        disc: (x, y, radius, color) => {
            for (let row = -radius; row <= radius; row++) {
                const half = Math.floor(Math.sqrt(radius * radius + radius * 0.6 - row * row));
                rect(Math.round(x) - half, Math.round(y) + row, half * 2 + 1, 1, color);
            }
        },
        text: (text, x, y, color) => {
            context.font = `${CHAR}px ${eightBit.style.fontFamily}`;
            context.fillStyle = color;
            context.fillText(text.toLocaleUpperCase("sv-SE"), Math.round(x), Math.round(y) + 7);
        },
    };
};

interface Props {
    /** Height in C64 pixels. */
    readonly height: number;
    readonly draw: (pen: Pen) => void;
    readonly label: string;
    /** Pointer position in C64 pixels, or null when the pointer leaves. */
    readonly onPoint?: (point: { x: number, y: number, width: number } | null) => void;
}

export default function PixelCanvas({height, draw, label, onPoint}: Props) {
    const wrapper = useRef<HTMLDivElement>(null);
    const canvas = useRef<HTMLCanvasElement>(null);
    const [size, setSize] = useState({width: 0, scale: 1});
    const [fontLoaded, setFontLoaded] = useState(false);

    useEffect(() => {
        const element = wrapper.current!;
        const measure = () => {
            const scale = parseFloat(getComputedStyle(element).getPropertyValue("--pixel")) || 2;
            setSize({width: Math.floor(element.clientWidth / scale), scale});
        };
        measure();
        const observer = new ResizeObserver(measure);
        observer.observe(element);
        return () => observer.disconnect();
    }, []);

    useEffect(() => {
        // The canvas is not redrawn by itself when a web font arrives.
        let active = true;
        document.fonts.load(`${CHAR}px ${eightBit.style.fontFamily}`).finally(() => active && setFontLoaded(true));
        return () => {
            active = false;
        };
    }, []);

    useEffect(() => {
        const context = canvas.current?.getContext("2d");
        if (!context || size.width === 0) {
            return;
        }
        context.clearRect(0, 0, size.width, height);
        draw(createPen(context, size.width, height));
    }, [draw, size, height, fontLoaded]);

    const handlePointer = (event: React.PointerEvent<HTMLCanvasElement>) => {
        const box = event.currentTarget.getBoundingClientRect();
        onPoint?.({
            x: (event.clientX - box.left) / size.scale,
            y: (event.clientY - box.top) / size.scale,
            width: size.width,
        });
    };

    return (
        <div ref={wrapper}>
            <canvas
                ref={canvas}
                role="img"
                aria-label={label}
                className={styles.canvas}
                width={size.width}
                height={height}
                style={{width: size.width * size.scale, height: height * size.scale}}
                onPointerMove={handlePointer}
                onPointerDown={handlePointer}
                onPointerLeave={(event) => event.pointerType === "mouse" && onPoint?.(null)}
            />
        </div>
    );
}
