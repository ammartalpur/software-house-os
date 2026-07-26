"use client";

import { useState } from "react";
import { reviewTransfer } from "@/app/actions/transfer.actions";

// Define the shape of the data coming from Prisma
interface PendingTransfer {
  id: string;
  title: string;
  assignedTo: { name: string } | null;
  transferRequestedTo: { name: string } | null;
  transferRequestedToId: string | null;
  history: { action: string }[];
}

export default function TransferApprovalQueue({
  pendingTransfers,
  teamLeadId,
}: {
  pendingTransfers: PendingTransfer[];
  teamLeadId: string;
}) {
  const [loadingId, setLoadingId] = useState<string | null>(null);

  const handleReview = async (
    taskId: string,
    targetDevId: string,
    isApproved: boolean,
  ) => {
    setLoadingId(taskId);
    const result = await reviewTransfer(
      taskId,
      targetDevId,
      teamLeadId,
      isApproved,
    );

    if (!result.success) {
      alert("Failed to process transfer.");
    }
    setLoadingId(null);
  };

  if (pendingTransfers.length === 0) return null; 

  return (
    <div className="mb-8">
      <h2 className="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
        <span className="text-amber-500">⏳</span> Pending Transfer Requests
      </h2>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {pendingTransfers.map((task) => {
          const historyLog = task.history[0]?.action || "";
          const reason = historyLog.includes("Reason:")
            ? historyLog.split("Reason: ")[1]
            : "No reason provided.";

          return (
            <div
              key={task.id}
              className="bg-amber-50 border border-amber-200 rounded-lg p-4 shadow-sm"
            >
              <h3 className="font-semibold text-gray-900 truncate mb-2">
                {task.title}
              </h3>

              <div className="flex items-center gap-2 text-sm text-gray-600 mb-3 bg-white p-2 rounded border border-amber-100">
                <span className="font-medium text-gray-800">
                  {task.assignedTo?.name}
                </span>
                <span className="text-gray-400">&rarr;</span>
                <span className="font-medium text-blue-700">
                  {task.transferRequestedTo?.name}
                </span>
              </div>

              <div className="mb-4">
                <p className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">
                  Developer Reason:
                </p>
                <p className="text-sm text-gray-700 italic">"{reason}"</p>
              </div>

              <div className="flex gap-2 mt-auto pt-2 border-t border-amber-100">
                <button
                  disabled={loadingId === task.id}
                  onClick={() =>
                    handleReview(task.id, task.transferRequestedToId!, false)
                  }
                  className="w-1/2 py-1.5 text-sm font-medium text-red-700 bg-white border border-red-200 rounded hover:bg-red-50 transition-colors disabled:opacity-50"
                >
                  Reject
                </button>
                <button
                  disabled={loadingId === task.id}
                  onClick={() =>
                    handleReview(task.id, task.transferRequestedToId!, true)
                  }
                  className="w-1/2 py-1.5 text-sm font-medium text-white bg-green-600 rounded hover:bg-green-700 transition-colors disabled:opacity-50"
                >
                  {loadingId === task.id ? "..." : "Approve"}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
