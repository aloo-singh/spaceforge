import type { Metadata } from "next";
import { ThickWallsLab } from "@/components/rebuild/ThickWallsLab";

export const metadata: Metadata = {
  title: "Thick walls lab · [s]paceforge rebuild",
  description: "Milestone 1 checkpoint: draw clear rooms with mitred thick walls.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function RebuildWallsPage() {
  return <ThickWallsLab />;
}
