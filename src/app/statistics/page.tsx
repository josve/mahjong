import React from "react";
import fetchStatistics from "@/lib/fetchStatistics";
import StatisticsPageClient from "@/components/statistics/StatisticsPageClient";

export const revalidate = 60;

export default async function StatisticsPage() {
    const data = await fetchStatistics();
    return (
        <StatisticsPageClient data={data}/>
    );
}
