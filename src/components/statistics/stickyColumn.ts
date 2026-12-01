import {SxProps, Theme} from "@mui/material/styles";

/**
 * Styles for a table column (usually the player name) that stays visible while the other
 * columns are scrolled horizontally. `scrolled` shows an edge to mark that the table is scrolled.
 */
export const stickyColumn = (scrolled: boolean): SxProps<Theme> => ({
    position: "sticky",
    left: 0,
    zIndex: 2,
    backgroundColor: "var(--background-color)",
    whiteSpace: "nowrap",
    // Borders and box shadows are not painted on sticky cells in a collapsed table,
    // so the edge shown while scrolled is drawn with a pseudo-element instead.
    "&::after": {
        content: '""',
        position: "absolute",
        top: 0,
        right: -8,
        bottom: 0,
        width: 8,
        pointerEvents: "none",
        borderLeft: "1px solid rgba(224, 224, 224, 1)",
        background: "linear-gradient(to right, rgba(0, 0, 0, 0.12), transparent)",
        opacity: scrolled ? 1 : 0,
        transition: "opacity 0.2s",
    },
});
