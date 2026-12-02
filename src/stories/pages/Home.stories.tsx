import type {Meta, StoryObj} from "@storybook/nextjs-vite";
import {mocked} from "storybook/test";
import Home from "@/app/page";
import {getNextUpcomingGame} from "@/lib/db/upcomingGame";
import fetchMatches from "@/lib/fetchMatches";
import {matchesDesc, session} from "@/stories/fixtures";
import {loggedIn} from "@/stories/mocks";
import {SparklineVariant, SparklineVariantContext} from "@/components/matches/MatchSparkline";

const meta = {
    title: "Pages/Matcher",
    component: Home,
    parameters: {
        layout: "fullscreen",
        appLayout: {session: null},
        nextjs: {navigation: {pathname: "/"}},
    },
} satisfies Meta<typeof Home>;

export default meta;
type Story = StoryObj<typeof meta>;

export const LoggedOut: Story = {};

export const LoggedIn: Story = loggedIn(session);

export const NoUpcomingGame: Story = {
    beforeEach() {
        mocked(getNextUpcomingGame).mockResolvedValue(null);
    },
};

export const SingleMatch: Story = {
    beforeEach() {
        mocked(fetchMatches).mockResolvedValue(matchesDesc.slice(0, 1));
    },
};

const with3D = (variant: SparklineVariant): Story => ({
    decorators: [(Story) => <SparklineVariantContext.Provider value={variant}><Story/></SparklineVariantContext.Provider>],
});

export const Ribbons3D: Story = {...with3D("ribbons"), name: "3D: Ribbons"};

export const Towers3D: Story = {...with3D("towers"), name: "3D: Towers"};

export const Orbit3D: Story = {...with3D("orbit"), name: "3D: Orbit"};
