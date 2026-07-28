"use client";

import { useTransition } from "react";
import { approveProject } from "@/app/actions/project.actions";

export default function AcceptProjectButton({
  projectId,
}: {
  projectId: string;
}) {
  const [isPending, startTransition] = useTransition();

  const handleApprove = () => {
    startTransition(async () => {
      const result = await approveProject(projectId);
      if (!result.success) {
        alert(result.error);
      }
    });
  };

  return (
    <button
      onClick={handleApprove}
      disabled={isPending}
      className="bg-green-600 text-white font-bold text-xs px-4 py-2 rounded hover:bg-green-700 disabled:opacity-50 transition-colors"
    >
      {isPending ? "Initializing..." : "Accept & Initialize"}
    </button>
  );
}
