import {Box, Typography} from "@mui/material";
import {useTranslations} from "next-intl";
import {ScoreLine} from "@/lib/handScore";

interface Props {
    readonly lines: readonly ScoreLine[];
    readonly unit: "points" | "multiplier";
}

/** The lines of the calculation, with their points ("10p") or multiplier ("2X"). */
export default function ScoreLines({lines, unit}: Props) {
    const t = useTranslations("scoreCalculator");
    return lines.map(({text, value}) => (
        <Box key={text} className="score-calculator-row-small">
            <Typography variant="h6">{t(text)}</Typography>
            <div className="score">
                {unit === "points" ? t("points", {score: value}) : t("multiplier", {value})}
            </div>
        </Box>
    ));
}
