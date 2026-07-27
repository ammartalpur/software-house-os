// src/app/dev/board/page.tsx
import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import prisma from "@/app/lib/db";
import DevTaskBoard from "@/components/task/DevTaskBoard";
import { Space_Grotesk, Inter } from "next/font/google";

const display = Space_Grotesk({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-display",
});
const body = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-body",
});

// Same flat hexagon clip-path used across the portal, kept identical for brand consistency.
const HEX_CLIP =
  "polygon(25% 0%, 75% 0%, 100% 50%, 75% 100%, 25% 100%, 0% 50%)";

export default async function DeveloperBoardPage() {
  const { userId } = await auth();

  if (!userId) {
    redirect("/sign-in");
  }

  const dbUser = await prisma.user.findUnique({
    where: { id: userId },
  });

  if (!dbUser || !["DEV", "TESTER"].includes(dbUser.role)) {
    redirect("/");
  }

  const myTasks = await prisma.task.findMany({
    where: { assignedToId: dbUser.id },
    select: {
      id: true,
      title: true,
      description: true,
      priority: true,
      tags: true,
      projectId: true,
      createdAt: true, // NEW: Needed for calendar "Given Date"
      deadline: true, // NEW: Needed for calendar "Deadline Date"
      transferRequestedToId: true,
      history: {
        orderBy: { timestamp: "desc" },
        take: 1,
        select: {
          action: true,
        },
      },
    },
    orderBy: { updatedAt: "desc" },
  });

  const otherDevs = await prisma.user.findMany({
    where: { role: "DEV", id: { not: dbUser.id } },
    select: { id: true, name: true },
  });

  return (
    <div
      className={`${display.variable} ${body.variable} min-h-screen bg-[#FAF7F0] font-[family-name:var(--font-body)] relative overflow-hidden`}
    >
      {/* Faint watermark hexagon, purely decorative, matches the rest of the portal */}
      <div
        aria-hidden
        className="pointer-events-none absolute -top-24 -right-24 w-[420px] h-[480px] opacity-[0.05]"
        style={{ clipPath: HEX_CLIP, background: "#2B2620" }}
      />

      <div className="relative max-w-[1600px] mx-auto p-4 lg:p-8">
        {/* Breadcrumb back to the hub */}
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#8A8073] hover:text-[#E8720C] transition-colors mb-6"
        >
          <svg viewBox="0 0 16 16" fill="none" className="w-3.5 h-3.5">
            <path
              d="M13 8H3m0 0 4-4M3 8l4 4"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          Back to portal
        </Link>

        {/* Header */}
        <div className="flex items-center gap-3.5 mb-1">
          <div className="relative w-11 h-12 shrink-0">
            <div
              className="absolute inset-0 bg-gradient-to-br from-[#FBE3B8] to-[#F2A93B] flex items-center justify-center text-[#2B2620]"
              style={{ clipPath: HEX_CLIP }}
            >
              <svg viewBox="0 0 24 24" fill="none" className="w-6 h-6">
                <path
                  d="M9 4.5h6M8 4.5A2 2 0 0 1 10 3h4a2 2 0 0 1 2 1.5m-8 0A2 2 0 0 0 6 6.5V19a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V6.5a2 2 0 0 0-2-2M9 12.5l2 2 4-4.5"
                  stroke="currentColor"
                  strokeWidth="1.75"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
          </div>
          <div>
            <p className="text-[11px] font-semibold tracking-[0.16em] uppercase text-[#E8720C]">
              Fat Beehive · Management Portal
            </p>
            <h1 className="text-2xl font-bold text-[#2B2620] leading-tight font-[family-name:var(--font-display)]">
              Developer Workspace
            </h1>
          </div>
        </div>

        <p className="text-[#6B6459] mt-4 mb-8 max-w-xl">
          Manage your active tasks and upcoming deadlines.
        </p>

        <DevTaskBoard tasks={myTasks} devId={dbUser.id} otherDevs={otherDevs} />
      </div>
    </div>
  );
}
