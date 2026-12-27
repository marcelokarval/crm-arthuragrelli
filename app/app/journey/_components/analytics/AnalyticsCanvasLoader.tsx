"use client";
import dynamic from "next/dynamic";
import type { ComponentProps } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import type { AnalyticsCanvas as Canvas } from "./AnalyticsCanvas";
const AnalyticsCanvas = dynamic(
  () => import("./AnalyticsCanvas").then((module) => module.AnalyticsCanvas),
  { ssr: false, loading: () => <Skeleton className="h-[560px] w-full" /> },
);
export function AnalyticsCanvasLoader(props: ComponentProps<typeof Canvas>) {
  return <AnalyticsCanvas {...props} />;
}
