import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import prisma from "@/app/lib/db";
import ProjectForm from "@/components/project/ProjectForm";
import DeleteProjectButton from "@/components/project/DeleteProjectButton";
import AcceptProjectButton from "@/components/project/AcceptProjectButton";
import Link from "next/link";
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

const HEX_CLIP =
  "polygon(25% 0%, 75% 0%, 100% 50%, 75% 100%, 25% 100%, 0% 50%)";

const STATUS_STYLES: Record<string, string> = {
  ACTIVE: "bg-[#E4EEF3] text-[#3D6478]",
  COMPLETED: "bg-[#E7ECE3] text-[#4C5C43]",
  ARCHIVED: "bg-[#F0EBE0] text-[#8A8073]",
  ON_HOLD: "bg-[#FCE9C9] text-[#8A5A00]",
};

export default async function PMDashboard() {
  const { userId } = await auth();

  if (!userId) redirect("/sign-in");

  const dbUser = await prisma.user.findUnique({ where: { id: userId } });
  if (!dbUser || (dbUser.role !== "PM" && dbUser.role !== "ADMIN")) {
    redirect("/");
  }

  // 1. Fetch Pending Projects handed off by Sales
  const pendingProjects = await prisma.project.findMany({
    where: {
      status: "PENDING_PM_APPROVAL",
      createdById: dbUser.id, // Only show projects assigned to THIS PM
    },
    include: {
      client: { select: { companyName: true, contactPerson: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  // 2. Fetch Active Projects
  const activeProjects = await prisma.project.findMany({
    where: { status: { not: "PENDING_PM_APPROVAL" } },
    orderBy: { createdAt: "desc" },
    include: {
      _count: { select: { tasks: true } },
    },
  });

  return (
    <div
      className={`${display.variable} ${body.variable} min-h-screen bg-[#FAF7F0] font-[family-name:var(--font-body)] relative overflow-hidden`}
    >
      <div
        aria-hidden
        className="pointer-events-none absolute -top-24 -right-24 w-[420px] h-[480px] opacity-[0.05]"
        style={{ clipPath: HEX_CLIP, background: "#2B2620" }}
      />

      <div className="relative max-w-6xl mx-auto p-4 lg:p-8">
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

        {/* --- INCOMING PIPELINE (SALES HANDOFFS) --- */}
        {pendingProjects.length > 0 && (
          <div className="mb-10 bg-amber-50 border border-amber-200 rounded-lg p-6 shadow-sm">
            <h2 className="text-xl font-bold text-amber-900 mb-4 flex items-center gap-2">
              <span>🚨</span> Incoming Project Proposals from Sales (
              {pendingProjects.length})
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {pendingProjects.map((proj) => (
                <div
                  key={proj.id}
                  className="bg-white p-5 rounded-lg border border-amber-200 shadow-sm flex flex-col justify-between"
                >
                  <div>
                    <h3 className="text-lg font-bold text-gray-900">
                      {proj.name}
                    </h3>
                    <p className="text-sm text-gray-500 mb-4">
                      {proj.description}
                    </p>

                    <div className="grid grid-cols-2 gap-2 text-sm mb-4">
                      <div className="bg-gray-50 p-2 rounded">
                        <span className="block text-xs text-gray-500 uppercase">
                          Client
                        </span>
                        <span className="font-semibold text-gray-900">
                          {proj.client?.companyName || "N/A"}
                        </span>
                      </div>
                      <div className="bg-gray-50 p-2 rounded">
                        <span className="block text-xs text-gray-500 uppercase">
                          Budget
                        </span>
                        <span className="font-semibold text-green-700">
                          ${proj.budget?.toLocaleString() || "0"}
                        </span>
                      </div>
                      <div className="bg-gray-50 p-2 rounded">
                        <span className="block text-xs text-gray-500 uppercase">
                          Start Date
                        </span>
                        <span className="font-medium text-gray-900">
                          {proj.startDate
                            ? new Date(proj.startDate).toLocaleDateString()
                            : "TBD"}
                        </span>
                      </div>
                      <div className="bg-gray-50 p-2 rounded">
                        <span className="block text-xs text-gray-500 uppercase">
                          Deadline
                        </span>
                        <span className="font-medium text-red-700">
                          {proj.deadline
                            ? new Date(proj.deadline).toLocaleDateString()
                            : "TBD"}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex justify-end gap-3 border-t border-gray-100 pt-4 mt-auto">
                    <DeleteProjectButton projectId={proj.id} />
                    <AcceptProjectButton projectId={proj.id} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-1">
            <div className="mb-6 flex items-center gap-3.5">
              <div className="relative w-11 h-12 shrink-0">
                <div
                  className="absolute inset-0 bg-gradient-to-br from-[#FBE3B8] to-[#F2A93B] flex items-center justify-center text-[#2B2620]"
                  style={{ clipPath: HEX_CLIP }}
                >
                  <svg viewBox="0 0 24 24" fill="none" className="w-6 h-6">
                    <path
                      d="M4 20V10m6 10V4m6 16v-7m6 7v-4"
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
                  PM Dashboard
                </h1>
              </div>
            </div>
            <p className="text-[#6B6459] mb-6">
              Create internal projects manually, or review incoming proposals
              from Sales.
            </p>
            <ProjectForm currentUserId={dbUser.id} />
          </div>

          <div className="lg:col-span-2">
            <div className="flex justify-between items-end mb-6">
              <h2 className="text-lg font-bold text-[#2B2620] font-[family-name:var(--font-display)]">
                Active Projects
              </h2>
              <Link
                href="/pm/tasks"
                className="text-sm bg-gradient-to-br from-[#F2A93B] to-[#E8720C] text-[#2B2620] font-semibold px-4 py-2 rounded hover:brightness-105 transition-all"
              >
                Go to task manager &rarr;
              </Link>
            </div>

            <div className="bg-white rounded-lg border border-[#EAE3D6] shadow-[0_8px_24px_-12px_rgba(43,38,32,0.1)] overflow-hidden">
              {activeProjects.length === 0 ? (
                <div className="p-8 text-center text-[#8A8073]">
                  No active projects found.
                </div>
              ) : (
                <ul className="divide-y divide-[#F0EBE0]">
                  {activeProjects.map((project) => (
                    <li
                      key={project.id}
                      className="p-6 hover:bg-[#FBF8F1] transition-colors"
                    >
                      <div className="flex justify-between items-start gap-4">
                        <div>
                          <h3 className="text-lg font-medium text-[#2B2620]">
                            {project.name}
                          </h3>
                          {project.description && (
                            <p className="text-[#8A8073] text-sm mt-1">
                              {project.description}
                            </p>
                          )}
                          <div className="mt-4 flex flex-wrap gap-3 text-xs font-medium">
                            <span
                              className={`px-2 py-1 rounded ${STATUS_STYLES[project.status] || "bg-[#F0EBE0] text-[#8A8073]"}`}
                            >
                              {project.status}
                            </span>
                            <span className="bg-[#F3EEE3] text-[#6B6459] px-2 py-1 rounded">
                              {project._count.tasks} tasks
                            </span>
                            {project.budget && (
                              <span className="bg-[#E7ECE3] text-[#4C5C43] px-2 py-1 rounded">
                                Budget: ${project.budget.toLocaleString()}
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="shrink-0">
                          <DeleteProjectButton projectId={project.id} />
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
