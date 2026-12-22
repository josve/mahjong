import type {Meta, StoryObj} from "@storybook/nextjs-vite";
import C64StatisticsPage from "@/components/statistics/c64/C64StatisticsPage";
import {statisticsResponse} from "@/stories/fixtures";

const meta = {
    title: "Components/Statistics/C64StatisticsPage",
    component: C64StatisticsPage,
    args: {data: statisticsResponse},
    parameters: {
        layout: "fullscreen",
        appLayout: {session: null},
        nextjs: {navigation: {pathname: "/statistics/c64"}},
    },
} satisfies Meta<typeof C64StatisticsPage>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const NoMatches: Story = {
    args: {data: {...statisticsResponse, matches: []}},
};
