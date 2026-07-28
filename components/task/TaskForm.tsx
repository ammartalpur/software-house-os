"use client";

import { useState } from "react";
import { createTask } from "@/app/actions/task.actions";
import { PriorityLevel } from "@prisma/client";
import Link from "next/link";

interface UserOption {
  id: string;
  name: string | null;
}

interface TaskFormProps {
  currentUserId: string;
  currentUserRole: string; // "PM" or "TEAM_LEAD"
  teamLeads?: UserOption[];
  devs?: UserOption[];
  projects?: { id: string; name: string }[]; // The new Projects array
}

const inputClass =
  "w-full border border-[#DDD4C2] rounded p-2 bg-white text-[#2B2620] focus:ring-2 focus:ring-[#F2A93B] focus:border-[#E8720C] outline-none transition-shadow";
const labelClass = "block text-sm font-medium text-[#6B6459] mb-1";

export default function TaskForm({
  currentUserId,
  currentUserRole,
  teamLeads = [],
  devs = [],
  projects = [],
}: TaskFormProps) {
  const [loading, setLoading] = useState(false);
  const isTeamLead = currentUserRole === "TEAM_LEAD";

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);

    // 1. Capture the form reference BEFORE the await
    const form = e.currentTarget;
    const formData = new FormData(form);
    const deadlineValue = formData.get("deadline") as string;

    // Safely extract IDs and convert empty strings to null
    const teamLeadInput = formData.get("teamLeadId") as string;
    const assignedToInput = formData.get("assignedToId") as string;

    // If a PM is creating it, they pick the lead. If a Lead is creating it, they ARE the lead.
    const teamLeadId = isTeamLead ? currentUserId : teamLeadInput;

    // If we are a team lead AND we actually selected a dev, use the ID. Otherwise, null.
    const assignedToId =
      isTeamLead && assignedToInput !== "" ? assignedToInput : undefined;

    const result = await createTask({
      title: formData.get("title") as string,
      description: formData.get("description") as string,
      projectId: formData.get("projectId") as string, // Now capturing from the dropdown
      createdById: currentUserId,
      teamLeadId: teamLeadId,
      assignedToId: assignedToId,
      priority: formData.get("priority") as PriorityLevel,
      deadline: deadlineValue ? new Date(deadlineValue) : undefined,
    });

    if (result.success) {
      alert(
        isTeamLead
          ? "Task created and assigned!"
          : "Task created and sent to Team Lead!",
      );
      // 2. Use the captured reference here instead of e.currentTarget
      form.reset();
    } else {
      alert("Error creating task.");
    }

    setLoading(false);
};
  

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white p-6 rounded-lg border border-[#EAE3D6] shadow-[0_8px_24px_-12px_rgba(43,38,32,0.12)] max-w-2xl"
    >
      <h2 className="text-lg font-bold mb-6 text-[#2B2620] font-[family-name:var(--font-display)]">
        Create New Task
      </h2>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
        <div>
          <label className={labelClass}>Task Title</label>
          <input required name="title" type="text" className={inputClass} />
        </div>

        {/* NEW: The Dropdown for Projects instead of a text input */}
        <div>
          <label className={labelClass}>Select Project</label>
          <select required name="projectId" className={inputClass}>
            <option value="">Choose a project...</option>
            {projects.map((project) => (
              <option key={project.id} value={project.id}>
                {project.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="mb-4">
        <label className={labelClass}>Description</label>
        <textarea
          required
          name="description"
          rows={4}
          className={inputClass}
        ></textarea>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        {/* Dynamic Assignment Dropdown based on Role */}
        {!isTeamLead ? (
          <div>
            <label className={labelClass}>Assign Team Lead</label>
            <select required name="teamLeadId" className={inputClass}>
              <option value="">Select Lead...</option>
              {teamLeads.map((lead) => (
                <option key={lead.id} value={lead.id}>
                  {lead.name || "Unknown"}
                </option>
              ))}
            </select>
          </div>
        ) : (
          <div>
            <label className={labelClass}>Assign Developer</label>
            <select required name="assignedToId" className={inputClass}>
              <option value="">Select Dev...</option>
              {devs.map((dev) => (
                <option key={dev.id} value={dev.id}>
                  {dev.name || "Unknown"}
                </option>
              ))}
            </select>
          </div>
        )}

        <div>
          <label className={labelClass}>Priority</label>
          <select name="priority" defaultValue="NORMAL" className={inputClass}>
            <option value="LOW">Low</option>
            <option value="NORMAL">Normal</option>
            <option value="HIGH">High</option>
          </select>
        </div>

        <div>
          <label className={labelClass}>Deadline</label>
          <input name="deadline" type="date" className={inputClass} />
        </div>
      </div>

      <div className="flex gap-4 pt-2">
        {!isTeamLead && (
          <Link
            href="/pm"
            className="w-1/3 flex items-center justify-center bg-[#F3EEE3] text-[#6B6459] py-2 rounded font-medium hover:bg-[#EAE3D6] transition-colors"
          >
            Go to PM dashboard
          </Link>
        )}

        <button
          disabled={loading}
          type="submit"
          className={`${
            !isTeamLead ? "w-2/3" : "w-full"
          } bg-gradient-to-br from-[#F2A93B] to-[#E8720C] text-[#2B2620] py-2 rounded font-semibold hover:brightness-105 disabled:opacity-50 transition-all`}
        >
          {loading ? "Creating..." : "Create task"}
        </button>
      </div>
    </form>
  );
}
