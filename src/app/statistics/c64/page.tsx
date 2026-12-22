import type {Metadata} from "next";
import fetchStatistics from "@/lib/fetchStatistics";
import C64StatisticsPage from "@/components/statistics/c64/C64StatisticsPage";

export const revalidate = 60;

// A hidden version of the statistics page: nothing links here, and search engines are told to stay away.
export const metadata: Metadata = {
    robots: {index: false, follow: false},
};

export default async function StatisticsC64Page() {
    const data = await fetchStatistics();
    return (
        <C64StatisticsPage data={data}/>
    );
}
