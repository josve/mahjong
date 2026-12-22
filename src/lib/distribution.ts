import {PlayerData} from "@/lib/statistics";

export interface Distribution {
    data: PlayerData;
    count: number;
    min: number;
    q1: number;
    median: number;
    q3: number;
    max: number;
    mean: number;
    /** Whisker ends: the most extreme values within 1.5 IQR of the box. */
    low: number;
    high: number;
    /** Values outside the whiskers, as [value, number of times]. */
    outliers: [number, number][];
}

/** Quantile with linear interpolation of a sorted array. */
const quantile = (sorted: number[], q: number) => {
    const position = (sorted.length - 1) * q;
    const lower = Math.floor(position);
    const upper = Math.ceil(position);
    return sorted[lower] + (sorted[upper] - sorted[lower]) * (position - lower);
};

export const distribution = (data: PlayerData, values: number[]): Distribution | undefined => {
    if (values.length === 0) {
        return undefined;
    }
    const sorted = [...values].sort((a, b) => a - b);
    const q1 = quantile(sorted, 0.25);
    const q3 = quantile(sorted, 0.75);
    const iqr = q3 - q1;
    const lowLimit = q1 - 1.5 * iqr;
    const highLimit = q3 + 1.5 * iqr;
    const inside = sorted.filter(value => value >= lowLimit && value <= highLimit);

    const outlierCounts = new Map<number, number>();
    for (const value of sorted) {
        if (value < lowLimit || value > highLimit) {
            outlierCounts.set(value, (outlierCounts.get(value) ?? 0) + 1);
        }
    }

    return {
        data,
        count: sorted.length,
        min: sorted[0],
        q1,
        median: quantile(sorted, 0.5),
        q3,
        max: sorted[sorted.length - 1],
        mean: sorted.reduce((sum, value) => sum + value, 0) / sorted.length,
        low: inside[0],
        high: inside[inside.length - 1],
        outliers: Array.from(outlierCounts.entries()),
    };
};
