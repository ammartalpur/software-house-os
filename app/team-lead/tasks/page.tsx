import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import prisma from "@/app/lib/db";
import TaskForm from "@/components/task/TaskForm";
import AssignTaskList from "@/components/task/AssignTaskList";
import TransferApprovalQueue from "@/components/task/TaskApprovalQueue"; // <-- Import the Queue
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

function SectionIcon({ children }: { children: React.ReactNode }) {
  return (
    <div
      className="w-9 h-10 shrink-0 flex items-center justify-center text-[#2B2620] bg-gradient-to-br from-[#FBE3B8] to-[#F2A93B]"
      style={{ clipPath: HEX_CLIP }}
    >
      {children}
    </div>
  );
}

export default async function TeamLeadTasksPage() {
  const { userId } = await auth();

  if (!userId) {
    redirect("/sign-in");
  }

  // 1. Check role in DB
  const dbUser = await prisma.user.findUnique({
    where: { id: userId },
  });

  if (
    !dbUser ||
    (dbUser.role !== "TEAM_LEAD" &&
      dbUser.role !== "PM" &&
      dbUser.role !== "ADMIN")
  ) {
    redirect("/");
  }

  // 2. Fetch Devs and Projects
  const devs = await prisma.user.findMany({
    where: { role: { in: ["DEV", "TESTER"] } },
    select: { id: true, name: true },
  });

  const projects = await prisma.project.findMany({
    where: { status: "ACTIVE" },
    select: { id: true, name: true },
  });

  // 3. Fetch ALL tasks managed by this Team Lead, ordered by Deadline
  const teamTasks = await prisma.task.findMany({
    where: {
      teamLeadId: dbUser.id,
    },
    select: {
      id: true,
      title: true,
      description: true,
      priority: true,
      tags: true,
      deadline: true,
      assignedToId: true,
      assignedTo: { select: { name: true } },
      createdBy: { select: { name: true, role: true } },
    },
    orderBy: {
      deadline: { sort: "asc", nulls: "last" },
    },
  });

  // 4. Fetch tasks that want to be transferred
  const pendingTransfers = await prisma.task.findMany({
    where: {
      transferRequestedToId: { not: null },
      teamLeadId: dbUser.id,
    },
    include: {
      assignedTo: { select: { name: true } },
      transferRequestedTo: { select: { name: true } },
      history: { orderBy: { timestamp: "desc" }, take: 1 },
    },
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

      <div className="relative max-w-7xl mx-auto p-4 lg:p-8">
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
              Team Lead Command Center
            </h1>
          </div>
        </div>

        <p className="text-[#6B6459] mt-4 mb-8 max-w-xl">
          Manage task assignments, review transfer requests, and generate new
          tickets.
        </p>

        {/* TOP PRIORITY: The Transfer Queue spans the full width at the top */}
        {/* Note: This component returns null and hides itself if there are 0 requests! */}
        <TransferApprovalQueue
          pendingTransfers={pendingTransfers}
          teamLeadId={dbUser.id}
        />

        {/* Split Layout: Asymmetric 12-column grid for better spacing */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left Column (Wider - 7 columns): The Full Task Board */}
          <div className="lg:col-span-7 xl:col-span-8 flex flex-col">
            <div className="mb-4 flex items-center gap-3">
              <SectionIcon>
                <svg viewBox="0 0 24 24" fill="none" className="w-5 h-5">
                  <path
                    d="M9 4.5h6M8 4.5A2 2 0 0 1 10 3h4a2 2 0 0 1 2 1.5m-8 0A2 2 0 0 0 6 6.5V19a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V6.5a2 2 0 0 0-2-2M9 12.5l2 2 4-4.5"
                    stroke="currentColor"
                    strokeWidth="1.75"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </SectionIcon>
              <div>
                <h2 className="text-lg font-bold text-[#2B2620] font-[family-name:var(--font-display)]">
                  Active Team Board
                </h2>
                <p className="text-sm text-[#8A8073]">
                  Monitor and assign all tasks, sorted by nearest deadline.
                </p>
              </div>
            </div>

            <div className="flex-1 bg-white rounded-lg border border-[#EAE3D6] shadow-[0_8px_24px_-12px_rgba(43,38,32,0.12)] overflow-hidden">
              <AssignTaskList
                tasks={teamTasks}
                devs={devs}
                teamLeadId={dbUser.id}
              />
            </div>
          </div>

          {/* Right Column (Narrower - 5 columns): Create brand new tasks */}
          <div className="lg:col-span-5 xl:col-span-4 flex flex-col">
            <div className="mb-4 flex items-center gap-3">
              <SectionIcon>
                <svg viewBox="0 0 24 24" fill="none" className="w-5 h-5">
                  <path
                    d="M12 5v14m-7-7h14"
                    stroke="currentColor"
                    strokeWidth="1.75"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </SectionIcon>
              <div>
                <h2 className="text-lg font-bold text-[#2B2620] font-[family-name:var(--font-display)]">
                  Create New Ticket
                </h2>
                <p className="text-sm text-[#8A8073]">
                  Add a task directly into the pipeline.
                </p>
              </div>
            </div>

            {/* Kept TaskForm exact logic, it will naturally expand to fit this column */}
            <TaskForm
              currentUserId={dbUser.id}
              currentUserRole="TEAM_LEAD"
              devs={devs}
              projects={projects}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
