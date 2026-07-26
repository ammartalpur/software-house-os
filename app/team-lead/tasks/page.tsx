import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import prisma from "@/app/lib/db";
import TaskForm from "@/components/task/TaskForm";
import AssignTaskList from "@/components/task/AssignTaskList";
import TransferApprovalQueue from "@/components/task/TaskApprovalQueue"; // <-- Import the Queue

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
    <div className="min-h-screen bg-gray-50 p-4 lg:p-8">
      {/* Expanded to max-w-7xl for a wider, more professional workspace */}
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8 border-b border-gray-200 pb-5">
          <h1 className="text-3xl font-bold text-gray-900">
            Team Lead Command Center
          </h1>
          <p className="text-gray-500 mt-1">
            Manage task assignments, review transfer requests, and generate new
            tickets.
          </p>
        </div>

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
            <div className="mb-4">
              <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                <span className="text-blue-600">📋</span> Active Team Board
              </h2>
              <p className="text-sm text-gray-500 mt-1">
                Monitor and assign all tasks. Sorted by nearest deadline.
              </p>
            </div>

            <div className="flex-1 bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
              <AssignTaskList
                tasks={teamTasks}
                devs={devs}
                teamLeadId={dbUser.id}
              />
            </div>
          </div>

          {/* Right Column (Narrower - 5 columns): Create brand new tasks */}
          <div className="lg:col-span-5 xl:col-span-4 flex flex-col">
            <div className="mb-4">
              <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                <span className="text-green-600">✨</span> Create New Ticket
              </h2>
              <p className="text-sm text-gray-500 mt-1">
                Generate and inject tasks directly into the pipeline.
              </p>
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
