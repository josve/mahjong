import {escapeRichText} from "@/lib/formatting";

/**
 * Category-axis label config showing each name in its row's colour, followed by a count.
 * `colors[index]` and `counts[index]` belong to the row at that index.
 */
export function nameCountAxisLabel(colors: string[], counts: string[]) {
    return {
        fontSize: 13,
        formatter: (name: string, index: number) => `{p${index}|${escapeRichText(name)}} {count|${counts[index]}}`,
        rich: {
            ...Object.fromEntries(colors.map((color, index) =>
                [`p${index}`, {color, fontSize: 13, fontWeight: "bold"}])),
            count: {color: "#888", fontSize: 12},
        },
    };
}
