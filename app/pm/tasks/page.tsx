import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import prisma from "@/app/lib/db";
import TaskForm from "@/components/task/TaskForm";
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

export default async function PMTasksPage() {
  const { userId } = await auth();

  if (!userId) {
    redirect("/sign-in");
  }

  const dbUser = await prisma.user.findUnique({
    where: { id: userId },
    select: { role: true },
  });

  // 1. Define exactly who is allowed on this page
  const allowedRoles = ["ADMIN", "PM", "TEAM_LEAD"];

  // 2. If they don't exist OR their role is not in the list, kick them to the home page
  if (!dbUser || !allowedRoles.includes(dbUser.role)) {
    redirect("/");
  }

  // Fetch all eligible Team Leads
  const teamLeads = await prisma.user.findMany({
    where: { role: "TEAM_LEAD" },
    select: { id: true, name: true },
  });

  // NEW: Fetch all active projects for the dropdown
  const projects = await prisma.project.findMany({
    where: { status: "ACTIVE" },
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

      <div className="relative max-w-4xl mx-auto p-4 lg:p-8">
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
                  d="M12 5v14m-7-7h14"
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
              Task Creation Workspace
            </h1>
          </div>
        </div>

        <p className="text-[#6B6459] mt-4 mb-8 max-w-xl">
          Create new tasks and assign them to your team leads.
        </p>

        {/* Pass the projects to the form */}
        <TaskForm
          currentUserId={userId}
          currentUserRole="PM"
          teamLeads={teamLeads}
          projects={projects}
        />

        {teamLeads.length === 0 && (
          <div className="mt-4 p-4 bg-[#FCF3D9] text-[#8A5A00] rounded-lg border border-[#F2D9A8] max-w-2xl">
            <strong>Note:</strong> You currently have no users with the{" "}
            <code className="bg-white/60 px-1 py-0.5 rounded">TEAM_LEAD</code>{" "}
            role.
          </div>
        )}

        {projects.length === 0 && (
          <div className="mt-4 p-4 bg-[#F9E1DD] text-[#A13F2E] rounded-lg border border-[#F0C6BE] max-w-2xl">
            <strong>Warning:</strong> You have no active projects. Go to the PM
            dashboard to create a project first.
          </div>
        )}
      </div>
    </div>
  );
}
