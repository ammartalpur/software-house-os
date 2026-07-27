"use client";

import { useState } from "react";
import { assignTaskToDev } from "@/app/actions/task.actions";

interface Task {
  id: string;
  title: string;
  description: string;
  priority: string;
  tags: string[];
  deadline: Date | null;
  assignedToId: string | null;
  assignedTo: { name: string } | null;
  createdBy: { name: string; role: string };
}

interface Dev {
  id: string;
  name: string;
}

interface AssignTaskListProps {
  tasks: Task[];
  devs: Dev[];
  teamLeadId: string;
}

// Quiet status colours pulled from the same palette as the role badges elsewhere in the portal.
const STATUS_STYLES: Record<string, string> = {
  assigned: "bg-[#FCE9C9] text-[#8A5A00]",
  "working on": "bg-[#EFE7F5] text-[#5B4A73]",
  completed: "bg-[#E7ECE3] text-[#4C5C43]",
};

const PRIORITY_STYLES: Record<string, string> = {
  LOW: "bg-[#F0EBE0] text-[#8A8073]",
  NORMAL: "bg-[#E4EEF3] text-[#3D6478]",
  HIGH: "bg-[#F9E1DD] text-[#A13F2E]",
};

export default function AssignTaskList({
  tasks,
  devs,
  teamLeadId,
}: AssignTaskListProps) {
  const [taskList, setTaskList] = useState(tasks);
  const [loadingId, setLoadingId] = useState<string | null>(null);

  const handleAssign = async (taskId: string, devId: string) => {
    if (!devId) return;
    setLoadingId(taskId);

    const result = await assignTaskToDev(taskId, devId, teamLeadId);

    if (result.success) {
      // INSTEAD of removing the task, we update its state in the list
      setTaskList((prev) =>
        prev.map((t) => {
          if (t.id === taskId) {
            const devName = devs.find((d) => d.id === devId)?.name || "Unknown";
            return {
              ...t,
              assignedToId: devId,
              assignedTo: { name: devName },
              tags: ["working on"], // Instantly update the UI tag
            };
          }
          return t;
        }),
      );
    } else {
      alert("Failed to assign task.");
    }
    setLoadingId(null);
  };

  if (taskList.length === 0) {
    return (
      <div className="text-[#8A8073] italic p-6 bg-white">
        No tasks found for your team.
      </div>
    );
  }

  return (
    <div className="space-y-4 max-h-[70vh] overflow-y-auto p-4">
      {taskList.map((task) => (
        <div
          key={task.id}
          className="bg-white rounded-lg border border-[#EAE3D6] flex flex-col gap-3 overflow-hidden"
        >
          <div className="p-5 pb-0 flex flex-col gap-3">
            {/* Top Row: Title, Priority, Status */}
            <div className="flex justify-between items-start gap-3">
              <h3 className="font-semibold text-[#2B2620] text-lg">
                {task.title}
              </h3>
              <div className="flex gap-2 shrink-0">
                <span
                  className={`text-xs font-bold px-2 py-1 rounded ${
                    PRIORITY_STYLES[task.priority] ||
                    "bg-[#F0EBE0] text-[#8A8073]"
                  }`}
                >
                  {task.priority}
                </span>
                <span
                  className={`text-xs font-bold px-2 py-1 rounded ${
                    STATUS_STYLES[task.tags[0]] || "bg-[#F0EBE0] text-[#8A8073]"
                  }`}
                >
                  {task.tags[0].toUpperCase()}
                </span>
              </div>
            </div>

            {/* Description */}
            <p className="text-sm text-[#6B6459]">{task.description}</p>

            {/* Metadata Row: Creator and Deadline */}
            <div className="flex justify-between items-center text-xs text-[#8A8073] border-t border-[#F0EBE0] pt-3 pb-4">
              <div>
                <span className="font-medium text-[#6B6459]">Created by: </span>
                {task.createdBy.name}{" "}
                <span className="text-[#B0A797]">({task.createdBy.role})</span>
              </div>
              <div>
                <span className="font-medium text-[#6B6459]">Deadline: </span>
                {task.deadline
                  ? new Date(task.deadline).toLocaleDateString()
                  : "No deadline"}
              </div>
            </div>
          </div>

          {/* Bottom Row: Assignment Controls */}
          <div className="bg-[#FBF8F1] p-3 px-5 border-t border-[#EAE3D6] flex items-center justify-between">
            <span className="text-sm font-medium text-[#2B2620]">
              {task.assignedToId
                ? `Assigned to: ${task.assignedTo?.name}`
                : "Needs assignment"}
            </span>

            <div className="flex items-center gap-2">
              <select
                disabled={loadingId === task.id}
                value={task.assignedToId || ""}
                onChange={(e) => handleAssign(task.id, e.target.value)}
                className="border border-[#DDD4C2] rounded-md p-1.5 text-sm bg-white text-[#2B2620] focus:ring-2 focus:ring-[#F2A93B] focus:border-[#E8720C] outline-none transition-shadow"
              >
                <option value="" disabled>
                  Assign a dev...
                </option>
                {devs.map((dev) => (
                  <option key={dev.id} value={dev.id}>
                    {dev.name}
                  </option>
                ))}
              </select>
              {loadingId === task.id && (
                <span className="text-xs text-[#8A8073]">Saving...</span>
              )}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
