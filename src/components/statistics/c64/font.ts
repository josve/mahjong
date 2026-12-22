import localFont from "next/font/local";

/** An 8x8 pixel font based on Sixtyfour, see fonts/OFL.txt. Every pixel is 1/8 em. */
export const eightBit = localFont({
    src: "./fonts/eight-bit.woff2",
    fallback: ["monospace"],
    adjustFontFallback: false,
});
