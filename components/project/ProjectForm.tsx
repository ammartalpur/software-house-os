"use client";

import { useState } from "react";
import { createProject } from "@/app/actions/project.actions";

const inputClass =
  "w-full border border-[#DDD4C2] rounded p-2 bg-white text-[#2B2620] placeholder:text-[#B0A797] focus:ring-2 focus:ring-[#F2A93B] focus:border-[#E8720C] outline-none transition-shadow";
const labelClass = "block text-sm font-medium text-[#6B6459] mb-1";

export default function ProjectForm({
  currentUserId,
}: {
  currentUserId: string;
}) {
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);

    const formData = new FormData(e.currentTarget);

    const result = await createProject({
      name: formData.get("name") as string,
      description: formData.get("description") as string,
      createdById: currentUserId,
    });

    if (result.success) {
      alert("Project created successfully!");
      e.currentTarget.reset();
    } else {
      alert("Error creating project.");
    }

    setLoading(false);
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white p-6 rounded-lg border border-[#EAE3D6] shadow-[0_8px_24px_-12px_rgba(43,38,32,0.1)] max-w-xl"
    >
      <h2 className="text-lg font-bold mb-4 text-[#2B2620] font-[family-name:var(--font-display)]">
        Create New Project
      </h2>

      <div className="mb-4">
        <label className={labelClass}>Project name</label>
        <input
          required
          name="name"
          type="text"
          placeholder="e.g., Nexus Redesign"
          className={inputClass}
        />
      </div>

      <div className="mb-6">
        <label className={labelClass}>Description (optional)</label>
        <textarea
          name="description"
          rows={3}
          placeholder="High-level goals for this project..."
          className={inputClass}
        ></textarea>
      </div>

      <button
        disabled={loading}
        type="submit"
        className="w-full bg-gradient-to-br from-[#F2A93B] to-[#E8720C] text-[#2B2620] font-semibold py-2 rounded hover:brightness-105 disabled:opacity-50 transition-all"
      >
        {loading ? "Creating..." : "Initialize project"}
      </button>
    </form>
  );
}
