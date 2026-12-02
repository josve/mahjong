import type {Meta, StoryObj} from "@storybook/nextjs-vite";
import MatchGridItemClient from "@/components/matches/MatchGridItemClient";
import {activeMatch, limitHandMatch, matches, oldMatch, teamAndPlayerColors, teamIdToName} from "@/stories/fixtures";
import {computeMatchRecords} from "@/lib/matchRecords";

const meta = {
    title: "Components/Matches/MatchGridItemClient",
    component: MatchGridItemClient,
    decorators: [(Story) => <div style={{maxWidth: 560}}><Story/></div>],
    args: {
        index: 10,
        match: oldMatch,
        idToName: teamIdToName,
        records: computeMatchRecords(matches),
        colors: teamAndPlayerColors,
    },
} satisfies Meta<typeof MatchGridItemClient>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Finished: Story = {};

export const Active: Story = {
    args: {index: 12, match: activeMatch},
};

export const WithLimitHand: Story = {
    args: {index: 11, match: limitHandMatch},
};

export const Ribbons3D: Story = {
    name: "3D: Ribbons",
    args: {sparklineVariant: "ribbons"},
};

export const Towers3D: Story = {
    name: "3D: Towers",
    args: {sparklineVariant: "towers"},
};

export const Orbit3D: Story = {
    name: "3D: Orbit",
    args: {sparklineVariant: "orbit"},
};
