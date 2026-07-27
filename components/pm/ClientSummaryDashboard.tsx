"use client";

import { useState } from "react";

interface UserMeta {
  name: string;
  role: string;
}

interface HistoryItem {
  id: string;
  action: string;
  timestamp: Date;
  user: UserMeta | null;
}

interface TaskWithRelations {
  id: string;
  title: string;
  description: string;
  priority: string;
  tags: string[];
  projectId: string;
  assignedTo: UserMeta | null;
  createdBy: UserMeta;
  history: HistoryItem[];
}

interface ProjectWithTasks {
  id: string;
  name: string;
  description: string | null;
  status: string;
  createdBy: { name: string };
  tasks: TaskWithRelations[];
}

interface GlobalActivityItem {
  id: string;
  action: string;
  timestamp: Date;
  task: { title: true; projectId: string };
  user: UserMeta | null;
}

interface DashboardProps {
  initialProjects: ProjectWithTasks[];
  globalActivity: any[];
}

// Shared badge palettes, kept aligned with RoleTable / AssignTaskList elsewhere in the portal.
const PRIORITY_STYLES: Record<string, string> = {
  LOW: "bg-[#F0EBE0] text-[#8A8073] border-[#DDD4C2]",
  NORMAL: "bg-[#E4EEF3] text-[#3D6478] border-[#C9DEE7]",
  HIGH: "bg-[#F9E1DD] text-[#A13F2E] border-[#F0C6BE]",
};

const TAG_STYLES: Record<string, string> = {
  tested: "bg-[#E7ECE3] text-[#4C5C43]",
  completed: "bg-[#FCE9C9] text-[#8A5A00]",
  assigned: "bg-[#EFE7F5] text-[#5B4A73]",
};

export default function ClientSummaryDashboard({
  initialProjects,
  globalActivity,
}: DashboardProps) {
  const [activeProjectId, setActiveProjectId] = useState<string>(
    initialProjects[0]?.id || "",
  );
  const [expandedTaskId, setExpandedTaskId] = useState<string | null>(null);

  // Calculate live agency metrics dynamically
  const totalProjects = initialProjects.length;
  const allTasks = initialProjects.flatMap((p) => p.tasks);
  const tasksInQA = allTasks.filter((t) => t.tags.includes("completed")).length;
  const tasksDelivered = allTasks.filter((t) =>
    t.tags.includes("tested"),
  ).length;

  const selectedProject = initialProjects.find((p) => p.id === activeProjectId);

  return (
    <div className="space-y-8">
      {/* 1. Macro Metric KPIs */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white border border-[#EAE3D6] rounded-lg p-6 shadow-[0_8px_24px_-12px_rgba(43,38,32,0.1)]">
          <span className="text-sm font-semibold text-[#B0A797] uppercase tracking-wider block">
            Managed Projects
          </span>
          <span className="text-4xl font-extrabold text-[#2B2620] mt-2 block font-[family-name:var(--font-display)]">
            {totalProjects}
          </span>
        </div>
        <div className="bg-white border border-[#EAE3D6] rounded-lg p-6 shadow-[0_8px_24px_-12px_rgba(43,38,32,0.1)]">
          <span className="text-sm font-semibold text-[#B0A797] uppercase tracking-wider block">
            Features In QA Testing
          </span>
          <span className="text-4xl font-extrabold text-[#E8720C] mt-2 block font-[family-name:var(--font-display)]">
            {tasksInQA}
          </span>
        </div>
        <div className="bg-white border border-[#EAE3D6] rounded-lg p-6 shadow-[0_8px_24px_-12px_rgba(43,38,32,0.1)]">
          <span className="text-sm font-semibold text-[#B0A797] uppercase tracking-wider block">
            Features Verified &amp; Delivered
          </span>
          <span className="text-4xl font-extrabold text-[#4C5C43] mt-2 block font-[family-name:var(--font-display)]">
            {tasksDelivered}
          </span>
        </div>
      </div>

      {/* 2. Global Operational Timeline */}
      <div className="bg-white border border-[#EAE3D6] rounded-lg shadow-[0_8px_24px_-12px_rgba(43,38,32,0.1)] overflow-hidden">
        <div className="p-5 bg-[#FBF8F1] border-b border-[#EAE3D6]">
          <h2 className="text-lg font-bold text-[#2B2620] font-[family-name:var(--font-display)]">
            Global Activity Feed
          </h2>
          <p className="text-xs text-[#8A8073]">
            Real-time chronicle of modifications made across all agency
            accounts.
          </p>
        </div>
        <div className="p-6 max-h-[260px] overflow-y-auto space-y-4">
          {globalActivity.map((log) => (
            <div
              key={log.id}
              className="text-sm border-l-2 border-[#F2A93B] pl-4 py-1 flex flex-col md:flex-row md:justify-between md:items-center gap-2"
            >
              <div>
                <span className="font-semibold text-[#2B2620]">
                  {log.user?.name || "System"}
                </span>{" "}
                <span className="text-xs font-mono bg-[#F3EEE3] text-[#6B6459] px-1.5 py-0.5 rounded border border-[#EAE3D6]">
                  {log.user?.role || "SYSTEM"}
                </span>{" "}
                <span className="text-[#6B6459]">executed action on</span>{" "}
                <span className="font-medium text-[#2B2620]">
                  "{log.task?.title}"
                </span>
                : <span className="italic text-[#6B6459]">"{log.action}"</span>
              </div>
              <span className="text-xs text-[#B0A797] shrink-0">
                {new Date(log.timestamp).toLocaleString()}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* 3. Granular Project Task Breakdown */}
      <div className="bg-white border border-[#EAE3D6] rounded-lg shadow-[0_8px_24px_-12px_rgba(43,38,32,0.1)] overflow-hidden">
        <div className="p-5 bg-[#FBF8F1] border-b border-[#EAE3D6] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-[#2B2620] font-[family-name:var(--font-display)]">
              Project Workspace Inspector
            </h2>
            <p className="text-xs text-[#8A8073]">
              Select a project scope below to review granular task cards.
            </p>
          </div>
          <select
            value={activeProjectId}
            onChange={(e) => setActiveProjectId(e.target.value)}
            className="border border-[#DDD4C2] rounded-lg p-2 bg-white text-sm font-medium text-[#2B2620] focus:ring-2 focus:ring-[#F2A93B] focus:border-[#E8720C] outline-none transition-shadow"
          >
            {initialProjects.map((proj) => (
              <option key={proj.id} value={proj.id}>
                {proj.name} ({proj.status})
              </option>
            ))}
          </select>
        </div>

        {selectedProject ? (
          <div className="p-6 space-y-4">
            <div className="bg-[#FBF3E4] border border-[#F2D9A8] rounded-lg p-4 mb-2 text-sm text-[#8A5A00]">
              <span className="font-bold">Project Manager Owner:</span>{" "}
              {selectedProject.createdBy?.name || "Unassigned"}
              {selectedProject.description && (
                <p className="mt-2 italic text-[#8A5A00]/90">
                  "{selectedProject.description}"
                </p>
              )}
            </div>

            {selectedProject.tasks.length === 0 ? (
              <p className="text-center py-8 text-[#B0A797] italic text-sm">
                No tasks currently mapped to this project scope.
              </p>
            ) : (
              <div className="space-y-3">
                {selectedProject.tasks.map((task) => {
                  const isExpanded = expandedTaskId === task.id;
                  return (
                    <div
                      key={task.id}
                      className="border border-[#EAE3D6] rounded-lg bg-white overflow-hidden"
                    >
                      {/* Task Row Header */}
                      <div
                        onClick={() =>
                          setExpandedTaskId(isExpanded ? null : task.id)
                        }
                        className="p-4 flex items-center justify-between gap-4 hover:bg-[#FBF8F1] cursor-pointer select-none transition-colors"
                      >
                        <div className="min-w-0 flex-1">
                          <h4 className="font-semibold text-[#2B2620] truncate">
                            {task.title}
                          </h4>
                          <p className="text-xs text-[#8A8073] mt-1">
                            Assigned dev:{" "}
                            <span className="font-medium text-[#6B6459]">
                              {task.assignedTo?.name || "Unassigned"}
                            </span>
                          </p>
                        </div>
                        <div className="flex items-center gap-3 shrink-0">
                          <span
                            className={`text-xs font-bold px-2 py-0.5 rounded uppercase border ${
                              PRIORITY_STYLES[task.priority] ||
                              "bg-[#F0EBE0] text-[#8A8073] border-[#DDD4C2]"
                            }`}
                          >
                            {task.priority}
                          </span>
                          <span
                            className={`text-xs font-bold px-2 py-0.5 rounded uppercase tracking-wider ${
                              TAG_STYLES[task.tags[0]] ||
                              "bg-[#EFE7F5] text-[#5B4A73]"
                            }`}
                          >
                            {task.tags[0] || "ASSIGNED"}
                          </span>
                          <span className="text-[#B0A797] font-mono text-sm">
                            {isExpanded ? "▲" : "▼"}
                          </span>
                        </div>
                      </div>

                      {/* Expandable Granular Section */}
                      {isExpanded && (
                        <div className="border-t border-[#F0EBE0] bg-[#FBF8F1] p-5 space-y-4 text-sm animate-fadeIn">
                          <div>
                            <h5 className="text-xs font-bold text-[#B0A797] uppercase tracking-wider mb-1">
                              Functional Description
                            </h5>
                            <p className="text-[#4A4438] whitespace-pre-wrap bg-white border border-[#EAE3D6] p-3 rounded-lg">
                              {task.description}
                            </p>
                          </div>
                          <div>
                            <h5 className="text-xs font-bold text-[#B0A797] uppercase tracking-wider mb-2">
                              Relational Activity Ledger
                            </h5>
                            <div className="space-y-3 pl-3 border-l-2 border-[#EAE3D6]">
                              {task.history.map((hist) => (
                                <div key={hist.id} className="text-xs">
                                  <span className="font-semibold text-[#2B2620]">
                                    {hist.user?.name || "System"}
                                  </span>{" "}
                                  <span className="text-[#B0A797] font-normal">
                                    ({hist.user?.role || "SYSTEM"})
                                  </span>
                                  :{" "}
                                  <span className="text-[#6B6459] italic">
                                    "{hist.action}"
                                  </span>
                                  <p className="text-[10px] text-[#B0A797] mt-0.5">
                                    {new Date(hist.timestamp).toLocaleString()}
                                  </p>
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
          <p className="p-6 text-center text-[#B0A797]">
            Initialize a project structure to inspect workspace arrays.
          </p>
        )}
      </div>
    </div>
  );
}
