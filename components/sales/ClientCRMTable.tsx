"use client";

import { useState } from "react";
import { updateClientStatus, convertClientToProject } from "@/app/actions/client.actions";
import { ClientStatus } from "@prisma/client";

// --- Deep Types matching the Server Fetch ---
interface TaskHistory { action: string; timestamp: Date; user: { name: string; role: string } | null; }
interface Task { id: string; title: string; description: string; tags: string[]; priority: string; assignedTo: { name: string | null } | null; teamLead: { name: string | null } | null; history: TaskHistory[]; }
interface Project { id: string; name: string; status: string; budget: number | null; startDate: Date | null; deadline: Date | null; createdBy: { name: string | null }; tasks: Task[]; }
interface Client { id: string; companyName: string; contactPerson: string; email: string; phone: string | null; industry: string | null; contractValue: number; status: ClientStatus; projects: Project[]; }
interface PM { id: string; name: string | null; }

const STATUS_COLORS: Record<ClientStatus, string> = {
  LEAD: "bg-[#F0EBE0] text-[#8A8073]",
  NEGOTIATING: "bg-[#FCE9C9] text-[#8A5A00]",
  CLOSED_WON: "bg-[#E7ECE3] text-[#4C5C43]",
  CLOSED_LOST: "bg-[#F9E1DD] text-[#A13F2E]",
};

const PRIORITY_STYLES: Record<string, string> = {
  HIGH: "bg-[#F9E1DD] text-[#A13F2E]",
  NORMAL: "bg-[#E4EEF3] text-[#3D6478]",
  LOW: "bg-[#F0EBE0] text-[#8A8073]",
};

export default function ClientCRMTable({ clients, pms }: { clients: Client[]; pms: PM[] }) {
  const [loadingId, setLoadingId] = useState<string | null>(null);
  
  // Drawer State
  const [activeClient, setActiveClient] = useState<Client | null>(null);
  const [activeTab, setActiveTab] = useState<"CRM" | "PROJECTS">("CRM");
  
  // Project & Production Floor State
  const [isCreatingProject, setIsCreatingProject] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [floorProject, setFloorProject] = useState<Project | null>(null);

  const handleStatusChange = async (clientId: string, newStatus: ClientStatus) => {
    setLoadingId(clientId);
    await updateClientStatus(clientId, newStatus);
    setLoadingId(null);
  };

  const handleAddProject = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!activeClient) return;
    setIsSubmitting(true);

    const formData = new FormData(e.currentTarget);
    const result = await convertClientToProject(
      activeClient.id,
      formData.get("projectName") as string,
      formData.get("pmId") as string,
      parseFloat(formData.get("budget") as string),
      new Date(formData.get("startDate") as string),
      new Date(formData.get("deadline") as string)
    );

    if (result.success) {
      setIsCreatingProject(false);
    } else {
      alert(result.error);
    }
    setIsSubmitting(false);
  };

  // Helper to safely close everything related to the drawer
  const closeDrawer = () => {
    setActiveClient(null);
    setIsCreatingProject(false);
    setFloorProject(null);
  };

  // Helper to render the Read-Only Kanban Columns
  const renderReadonlyColumn = (title: string, tag: string, bgClass: string, tasks: Task[]) => {
    const columnTasks = tasks.filter(t => t.tags[0] === tag);
    
    return (
      <div className={`min-w-[280px] w-[280px] flex-shrink-0 flex flex-col rounded-lg p-4 ${bgClass} border border-[#EAE3D6] max-h-[600px] overflow-y-auto`}>
        <div className="flex justify-between items-center mb-4">
          <h4 className="font-bold text-[#4A4438] text-sm">{title}</h4>
          <span className="bg-white text-[#6B6459] text-xs font-bold px-2 py-0.5 rounded-full shadow-sm">
            {columnTasks.length}
          </span>
        </div>
        <div className="flex flex-col gap-3">
          {columnTasks.map(task => {
            const latestHistory = task.history?.[0];
            return (
              <div key={task.id} className="bg-white p-3 rounded-md shadow-sm border border-[#EAE3D6]">
                <h5 className="font-semibold text-[#2B2620] text-sm mb-1 leading-tight">{task.title}</h5>
                <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${PRIORITY_STYLES[task.priority] || "bg-[#F0EBE0] text-[#8A8073]"}`}>
                  {task.priority}
                </span>
                
                <div className="mt-3 pt-3 border-t border-[#F0EBE0]">
                  <p className="text-xs text-[#8A8073] mb-1">
                    Dev: <span className="font-medium text-[#2B2620]">{task.assignedTo?.name || "Unassigned"}</span>
                  </p>
                  {latestHistory && (
                    <div className="bg-[#FBF8F1] p-2 rounded text-[10px] text-[#6B6459] border border-[#EAE3D6]">
                      <span className="font-semibold text-[#4A4438]">{latestHistory.user?.name || "System"}:</span>{" "}
                      <span className="italic">"{latestHistory.action}"</span>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
          {columnTasks.length === 0 && (
            <div className="text-center text-xs text-[#B0A797] italic py-4">No tasks in this stage.</div>
          )}
        </div>
      </div>
    );
  };

  return (
    <>
      {/* --- MAIN CRM TABLE --- */}
      <div className="bg-white rounded-lg border border-[#EAE3D6] shadow-sm overflow-hidden">
        <div className="p-5 border-b border-[#EAE3D6] bg-[#FBF8F1]">
          <h2 className="text-lg font-bold text-[#2B2620] font-[family-name:var(--font-display)]">
            Active Client Pipeline
          </h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#F0EBE0]/50 text-[#8A8073] uppercase tracking-wider text-xs">
              <tr>
                <th className="p-4 font-semibold">Client / Company</th>
                <th className="p-4 font-semibold">Value</th>
                <th className="p-4 font-semibold">Sales Status</th>
                <th className="p-4 font-semibold text-right">Projects</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0EBE0]">
              {clients.map((client) => (
                <tr
                  key={client.id}
                  onClick={() => setActiveClient(client)}
                  className="hover:bg-[#FBF8F1] transition-colors cursor-pointer"
                >
                  <td className="p-4">
                    <p className="font-bold text-[#2B2620]">
                      {client.companyName}
                    </p>
                    <p className="text-xs text-[#8A8073]">
                      {client.contactPerson}
                    </p>
                  </td>
                  <td className="p-4 font-medium text-[#4A4438]">
                    ${client.contractValue.toLocaleString()}
                  </td>
                  <td className="p-4" onClick={(e) => e.stopPropagation()}>
                    <select
                      disabled={loadingId === client.id}
                      value={client.status}
                      onChange={(e) =>
                        handleStatusChange(
                          client.id,
                          e.target.value as ClientStatus,
                        )
                      }
                      className={`text-xs font-bold px-2 py-1 rounded outline-none border border-transparent focus:border-[#E8720C] ${STATUS_COLORS[client.status]}`}
                    >
                      <option value="LEAD">Lead</option>
                      <option value="NEGOTIATING">Negotiating</option>
                      <option value="CLOSED_WON">Closed - Won</option>
                      <option value="CLOSED_LOST">Closed - Lost</option>
                    </select>
                  </td>
                  <td className="p-4 text-right">
                    <span className="text-xs font-bold bg-[#EAE3D6] text-[#6B6459] px-2 py-1 rounded">
                      {client.projects.length} Active
                    </span>
                  </td>
                </tr>
              ))}
              {clients.length === 0 && (
                <tr>
                  <td colSpan={4} className="p-8 text-center text-[#B0A797]">
                    No clients currently in your pipeline.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* --- SLIDE-OVER DRAWER --- */}
      {activeClient && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm transition-opacity"
            onClick={closeDrawer}
          />

          {/* Drawer Panel - Made wider (max-w-3xl) to accommodate the Kanban board better */}
          <div className="relative w-full max-w-3xl bg-[#FAF7F0] h-full shadow-2xl border-l border-[#EAE3D6] flex flex-col animate-slideInRight">
            <div className="bg-white p-6 border-b border-[#EAE3D6] flex justify-between items-start shrink-0">
              <div>
                <h2 className="text-2xl font-bold text-[#2B2620] font-[family-name:var(--font-display)]">
                  {activeClient.companyName}
                </h2>
                <div className="flex gap-3 mt-2 text-sm text-[#8A8073]">
                  <span>{activeClient.contactPerson}</span> •
                  <span className="font-medium text-[#4C5C43]">
                    ${activeClient.contractValue.toLocaleString()} Value
                  </span>
                </div>
              </div>
              <button
                onClick={closeDrawer}
                className="w-8 h-8 flex items-center justify-center rounded-full bg-[#F0EBE0] text-[#8A8073] hover:bg-[#EAE3D6] transition-colors"
              >
                ✕
              </button>
            </div>

            <div className="flex border-b border-[#EAE3D6] bg-white px-6 pt-2 shrink-0">
              <button
                onClick={() => {
                  setActiveTab("CRM");
                  setIsCreatingProject(false);
                  setFloorProject(null);
                }}
                className={`px-4 py-3 text-sm font-bold border-b-2 transition-colors ${activeTab === "CRM" ? "border-[#E8720C] text-[#E8720C]" : "border-transparent text-[#8A8073] hover:text-[#2B2620]"}`}
              >
                CRM Details
              </button>
              <button
                onClick={() => {
                  setActiveTab("PROJECTS");
                }}
                className={`px-4 py-3 text-sm font-bold border-b-2 transition-colors ${activeTab === "PROJECTS" ? "border-[#E8720C] text-[#E8720C]" : "border-transparent text-[#8A8073] hover:text-[#2B2620]"}`}
              >
                Projects & Scopes ({activeClient.projects.length})
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 bg-[#FAF7F0]">
              {/* TAB 1: CRM DETAILS */}
              {activeTab === "CRM" && (
                <div className="bg-white p-5 rounded-lg border border-[#EAE3D6] shadow-sm">
                  <h3 className="text-xs font-bold text-[#8A8073] uppercase tracking-wider mb-4">
                    Contact Information
                  </h3>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="block text-[#B0A797] mb-1">Email</span>
                      <span className="font-medium text-[#2B2620]">
                        {activeClient.email}
                      </span>
                    </div>
                    <div>
                      <span className="block text-[#B0A797] mb-1">Phone</span>
                      <span className="font-medium text-[#2B2620]">
                        {activeClient.phone || "N/A"}
                      </span>
                    </div>
                    <div>
                      <span className="block text-[#B0A797] mb-1">
                        Industry
                      </span>
                      <span className="font-medium text-[#2B2620]">
                        {activeClient.industry || "N/A"}
                      </span>
                    </div>
                    <div>
                      <span className="block text-[#B0A797] mb-1">
                        Current Status
                      </span>
                      <span
                        className={`inline-block px-2 py-1 rounded text-xs font-bold ${STATUS_COLORS[activeClient.status]}`}
                      >
                        {activeClient.status}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 2: PROJECTS HUB & PRODUCTION FLOOR */}
              {activeTab === "PROJECTS" && (
                <div>
                  {/* VIEW A: Read-Only Production Floor */}
                  {floorProject ? (
                    <div className="animate-fadeIn">
                      <button
                        onClick={() => setFloorProject(null)}
                        className="text-sm font-bold text-[#E8720C] hover:text-[#D16409] mb-4 flex items-center gap-1"
                      >
                        &larr; Back to Project List
                      </button>

                      <div className="mb-4">
                        <h3 className="text-xl font-bold text-[#2B2620]">
                          {floorProject.name}
                        </h3>
                        <p className="text-xs text-[#8A8073] mt-1">
                          PM:{" "}
                          <span className="font-medium">
                            {floorProject.createdBy.name}
                          </span>{" "}
                          • Status:{" "}
                          <span className="font-medium">
                            {floorProject.status}
                          </span>
                        </p>
                      </div>

                      {/* Horizontal Scrolling Kanban Board */}
                      <div className="flex gap-4 overflow-x-auto pb-4 custom-scrollbar">
                        {renderReadonlyColumn(
                          "Assigned",
                          "assigned",
                          "bg-[#F3EEE3]",
                          floorProject.tasks,
                        )}
                        {renderReadonlyColumn(
                          "Working On",
                          "working on",
                          "bg-[#F1EDF5]",
                          floorProject.tasks,
                        )}
                        {renderReadonlyColumn(
                          "QA Testing",
                          "completed",
                          "bg-[#EEF2EA]",
                          floorProject.tasks,
                        )}
                        {renderReadonlyColumn(
                          "Delivered",
                          "tested",
                          "bg-[#E7ECE3]",
                          floorProject.tasks,
                        )}
                      </div>
                    </div>
                  ) : (
                    /* VIEW B: Project List & Creation */
                    <div className="space-y-6 animate-fadeIn">
                      <div className="flex justify-between items-center">
                        <h3 className="font-bold text-[#2B2620]">
                          Client Project Pipeline
                        </h3>
                        {activeClient.status === "CLOSED_WON" ? (
                          <button
                            onClick={() =>
                              setIsCreatingProject(!isCreatingProject)
                            }
                            className="text-xs font-bold bg-[#E8720C] text-white px-3 py-1.5 rounded hover:bg-[#D16409] transition-colors"
                          >
                            {isCreatingProject
                              ? "Cancel Setup"
                              : "+ Add New Project"}
                          </button>
                        ) : (
                          <span className="text-xs text-[#A13F2E] bg-[#F9E1DD] px-2 py-1 rounded font-medium border border-[#F0C6BE]">
                            Must be CLOSED_WON to add projects
                          </span>
                        )}
                      </div>

                      {isCreatingProject && (
                        <form
                          onSubmit={handleAddProject}
                          className="bg-white p-5 border border-[#F2A93B] rounded-lg shadow-sm animate-fadeIn"
                        >
                          <h4 className="font-bold text-[#2B2620] mb-4 border-b border-[#F0EBE0] pb-2">
                            Initialize New Project
                          </h4>
                          <div className="space-y-4">
                            <div>
                              <label className="block text-xs font-bold text-[#8A8073] uppercase mb-1">
                                Project Name
                              </label>
                              <input
                                required
                                name="projectName"
                                type="text"
                                placeholder="e.g., Phase 2 Update"
                                className="w-full border border-[#DDD4C2] rounded p-2 text-sm text-[#2B2620] bg-white focus:border-[#E8720C] outline-none"
                              />
                            </div>
                            <div>
                              <label className="block text-xs font-bold text-[#8A8073] uppercase mb-1">
                                Assign Project Manager
                              </label>
                              <select
                                required
                                name="pmId"
                                className="w-full border border-[#DDD4C2] rounded p-2 text-sm text-[#2B2620] bg-white focus:border-[#E8720C] outline-none"
                              >
                                <option value="">Select a PM...</option>
                                {pms.map((pm) => (
                                  <option key={pm.id} value={pm.id}>
                                    {pm.name}
                                  </option>
                                ))}
                              </select>
                            </div>
                            <div>
                              <label className="block text-xs font-bold text-[#8A8073] uppercase mb-1">
                                Budget ($)
                              </label>
                              <input
                                required
                                name="budget"
                                type="number"
                                defaultValue={activeClient.contractValue}
                                className="w-full border border-[#DDD4C2] rounded p-2 text-sm text-[#2B2620] bg-white focus:border-[#E8720C] outline-none"
                              />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                              <div>
                                <label className="block text-xs font-bold text-[#8A8073] uppercase mb-1">
                                  Start Date
                                </label>
                                <input
                                  required
                                  name="startDate"
                                  type="date"
                                  className="w-full border border-[#DDD4C2] rounded p-2 text-sm text-[#2B2620] bg-white focus:border-[#E8720C] outline-none"
                                />
                              </div>
                              <div>
                                <label className="block text-xs font-bold text-[#8A8073] uppercase mb-1">
                                  Target Deadline
                                </label>
                                <input
                                  required
                                  name="deadline"
                                  type="date"
                                  className="w-full border border-[#DDD4C2] rounded p-2 text-sm text-[#2B2620] bg-white focus:border-[#E8720C] outline-none"
                                />
                              </div>
                            </div>
                            <div className="flex justify-end pt-2">
                              <button
                                disabled={isSubmitting}
                                type="submit"
                                className="px-5 py-2 text-sm font-bold bg-[#E8720C] text-white rounded hover:bg-[#D16409] disabled:opacity-50 transition-colors"
                              >
                                {isSubmitting
                                  ? "Sending..."
                                  : "Pass to PM Queue"}
                              </button>
                            </div>
                          </div>
                        </form>
                      )}

                      {!isCreatingProject && (
                        <div className="space-y-4">
                          {activeClient.projects.length === 0 ? (
                            <div className="bg-white p-8 rounded-lg border border-[#EAE3D6] text-center text-[#B0A797] text-sm">
                              No projects have been launched for this client
                              yet.
                            </div>
                          ) : (
                            activeClient.projects.map((project) => (
                              <div
                                key={project.id}
                                className="bg-white p-5 rounded-lg border border-[#EAE3D6] shadow-sm flex flex-col gap-3"
                              >
                                <div className="flex justify-between items-start">
                                  <div>
                                    <h4 className="font-bold text-[#2B2620] text-lg">
                                      {project.name}
                                    </h4>
                                    <p className="text-xs text-[#8A8073] mt-1">
                                      Managed by:{" "}
                                      <span className="font-medium text-[#6B6459]">
                                        {project.createdBy.name || "N/A"}
                                      </span>
                                    </p>
                                  </div>
                                  <span
                                    className={`text-[10px] uppercase font-bold px-2 py-1 rounded ${project.status === "ACTIVE" ? "bg-[#E4EEF3] text-[#3D6478]" : project.status === "PENDING_PM_APPROVAL" ? "bg-[#FCE9C9] text-[#8A5A00]" : "bg-[#E7ECE3] text-[#4C5C43]"}`}
                                  >
                                    {project.status.replace(/_/g, " ")}
                                  </span>
                                </div>

                                <div className="grid grid-cols-2 gap-2 text-xs">
                                  <div className="bg-[#FBF8F1] p-2 rounded border border-[#F0EBE0]">
                                    <span className="block text-[#B0A797] uppercase mb-0.5">
                                      Budget
                                    </span>
                                    <span className="font-bold text-[#4C5C43]">
                                      ${project.budget?.toLocaleString() || "0"}
                                    </span>
                                  </div>
                                  <div className="bg-[#FBF8F1] p-2 rounded border border-[#F0EBE0]">
                                    <span className="block text-[#B0A797] uppercase mb-0.5">
                                      Tasks Built
                                    </span>
                                    <span className="font-bold text-[#2B2620]">
                                      {project.tasks.length} items
                                    </span>
                                  </div>
                                </div>

                                <button
                                  onClick={() => setFloorProject(project)}
                                  className="mt-2 text-xs font-bold text-[#E8720C] hover:text-[#D16409] text-left flex items-center gap-1 transition-colors w-max"
                                >
                                  View Production Floor &rarr;
                                </button>
                              </div>
                            ))
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Basic animations and custom scrollbar */}
      <style jsx>{`
        @keyframes slideInRight {
          from {
            transform: translateX(100%);
          }
          to {
            transform: translateX(0);
          }
        }
        .animate-slideInRight {
          animation: slideInRight 0.3s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
        @keyframes fadeIn {
          from {
            opacity: 0;
            transform: translateY(-10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        .animate-fadeIn {
          animation: fadeIn 0.2s ease-out forwards;
        }

        .custom-scrollbar::-webkit-scrollbar {
          height: 6px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: #eae3d6;
          border-radius: 4px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: #b0a797;
          border-radius: 4px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: #8a8073;
        }
      `}</style>
    </>
  );
}