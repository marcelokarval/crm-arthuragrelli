"use client";

import dynamic from "next/dynamic";

import { Skeleton } from "@/components/ui/skeleton";
import type { JourneyReadModel } from "@/lib/agrelli/journey/read-model";

const JourneyGraph = dynamic(() => import("./JourneyGraph").then((module) => module.JourneyGraph), {
  ssr: false,
  loading: () => <Skeleton className="h-[560px] min-h-[480px] w-full rounded-lg" />,
});

export function JourneyGraphLoader({ model }: { model: JourneyReadModel }) {
  return <JourneyGraph model={model} />;
}
