"use client";

import { useState } from "react";
import { updateTaskStatus } from "@/app/actions/task.actions";
import { requestTransfer } from "@/app/actions/transfer.actions";
import { isSameDay, format } from "date-fns";
import { DayPicker } from "react-day-picker";
import "react-day-picker/dist/style.css";

interface Task {
  id: string;
  title: string;
  description: string;
  priority: string;
  tags: string[];
  projectId: string;
  createdAt: Date;
  deadline?: Date | null;
  history?: { action: string }[];
  transferRequestedToId?: string | null;
}

// Shared priority palette, kept aligned with RoleTable / AssignTaskList elsewhere in the portal.
const PRIORITY_STYLES: Record<string, string> = {
  HIGH: "bg-[#F9E1DD] text-[#A13F2E]",
  NORMAL: "bg-[#E4EEF3] text-[#3D6478]",
  LOW: "bg-[#F0EBE0] text-[#8A8073]",
};

const inputClass =
  "w-full border border-[#DDD4C2] rounded-md p-2.5 bg-white text-[#2B2620] placeholder:text-[#B0A797] focus:ring-2 focus:ring-[#F2A93B] focus:border-[#E8720C] outline-none transition-shadow";

export default function DevTaskBoard({
  tasks,
  devId,
  otherDevs,
}: {
  tasks: Task[];
  devId: string;
  otherDevs: { id: string; name: string | null }[];
}) {
  const [taskList, setTaskList] = useState(tasks);
  const [loading, setLoading] = useState(false);
  const [transferModalOpen, setTransferModalOpen] = useState(false);
  const [transferTargetId, setTransferTargetId] = useState("");
  const [transferReason, setTransferReason] = useState("");

  // NEW: Calendar State
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(
    new Date(),
  );

  // Modal State
  const [completionModalOpen, setCompletionModalOpen] = useState(false);
  const [activeTaskId, setActiveTaskId] = useState<string | null>(null);
  const [comment, setComment] = useState("");

  // --- Drag and Drop Handlers ---
  const handleDragStart = (e: React.DragEvent, taskId: string) => {
    e.dataTransfer.setData("taskId", taskId);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = async (e: React.DragEvent, newStatus: string) => {
    e.preventDefault();
    const taskId = e.dataTransfer.getData("taskId");
    if (!taskId) return;

    const task = taskList.find((t) => t.id === taskId);
    if (task?.tags[0] === newStatus) return;

    if (newStatus === "completed") {
      setActiveTaskId(taskId);
      setCompletionModalOpen(true);
    } else {
      await moveTask(taskId, newStatus);
    }
  };

  const moveTask = async (
    taskId: string,
    newStatus: string,
    taskComment?: string,
  ) => {
    setLoading(true);
    setTaskList((prev) =>
      prev.map((t) => (t.id === taskId ? { ...t, tags: [newStatus] } : t)),
    );

    const result = await updateTaskStatus(
      taskId,
      newStatus,
      devId,
      taskComment,
    );

    if (!result.success) {
      alert("Failed to update task. Reverting.");
      window.location.reload();
    }

    setLoading(false);
    setCompletionModalOpen(false);
    setComment("");
  };

  const renderColumn = (title: string, tagId: string, bgClass: string) => {
    const columnTasks = taskList.filter((t) => t.tags[0] === tagId);

    return (
      <div
        className={`flex flex-col rounded-lg p-4 min-h-[600px] ${bgClass} border border-[#EAE3D6]`}
        onDragOver={handleDragOver}
        onDrop={(e) => handleDrop(e, tagId)}
      >
        <div className="flex justify-between items-center mb-4 px-1">
          <h2 className="font-bold text-[#4A4438]">{title}</h2>
          <span className="bg-white text-[#6B6459] text-xs font-bold px-2 py-1 rounded-full shadow-sm">
            {columnTasks.length}
          </span>
        </div>

        <div className="flex flex-col gap-3">
          {columnTasks.map((task) => {
            const latestHistory = task.history?.[0]?.action || "";
            const isBugged = latestHistory.includes("QA Failed");

            return (
              <div
                key={task.id}
                draggable
                onDragStart={(e) => handleDragStart(e, task.id)}
                className={`bg-white p-4 rounded-md shadow-sm border cursor-grab active:cursor-grabbing hover:shadow-md transition-all ${
                  isBugged && tagId === "working on"
                    ? "border-[#A13F2E] ring-1 ring-[#A13F2E]"
                    : "border-[#EAE3D6] hover:border-[#F2A93B]"
                }`}
              >
                <div className="flex justify-between items-start mb-2">
                  <h3 className="font-semibold text-[#2B2620] leading-tight">
                    {task.title}
                  </h3>
                </div>
                <p className="text-xs text-[#8A8073] mb-4 line-clamp-2">
                  {task.description}
                </p>

                {isBugged && tagId === "working on" && (
                  <div className="mb-4 p-3 bg-[#F9E1DD] border border-[#F0C6BE] rounded-md">
                    <p className="text-xs font-bold text-[#8B3223] mb-1">
                      Tester feedback:
                    </p>
                    <p className="text-xs text-[#A13F2E] font-medium">
                      {latestHistory.split("Bug Report: ")[1] ||
                        "Please check history for details."}
                    </p>
                  </div>
                )}

                <div className="flex justify-between items-center text-xs mt-2">
                  <div className="flex gap-2">
                    <span
                      className={`font-bold px-2 py-1 rounded ${
                        PRIORITY_STYLES[task.priority] ||
                        "bg-[#F0EBE0] text-[#8A8073]"
                      }`}
                    >
                      {task.priority}
                    </span>
                    {task.deadline && (
                      <span className="font-medium bg-[#F9E1DD] text-[#A13F2E] px-2 py-1 rounded flex items-center gap-1 border border-[#F0C6BE]">
                        {new Date(task.deadline).toLocaleDateString(undefined, {
                          month: "short",
                          day: "numeric",
                        })}
                      </span>
                    )}
                  </div>
                  {task.transferRequestedToId ? (
                    <div className="mt-3 text-xs font-bold text-[#8A5A00] bg-[#FCE9C9] p-2 rounded border border-[#F2D9A8]">
                      Transfer pending approval
                    </div>
                  ) : (
                    <button
                      onClick={() => {
                        setActiveTaskId(task.id);
                        setTransferModalOpen(true);
                      }}
                      className="mt-3 text-xs font-medium text-[#8A8073] hover:text-[#E8720C] flex items-center gap-1 transition-colors"
                    >
                      ⇄ Request transfer
                    </button>
                  )}
                  <span className="font-mono text-[#B0A797]">
                    {task.projectId.split("-")[0]}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  // --- CALENDAR DATA PREPARATION ---

  // 1. Custom Day Renderer (v9+ Syntax) using DayButton
  const CustomDayButton = (props: any) => {
    // In v9, the date object is inside `props.day.date`
    const { day, modifiers, ...buttonProps } = props;
    const date = day.date;

    const hasDeadline = taskList.some(
      (t) => t.deadline && isSameDay(new Date(t.deadline), date),
    );
    const hasGiven = taskList.some(
      (t) => t.createdAt && isSameDay(new Date(t.createdAt), date),
    );

    return (
      <button
        {...buttonProps}
        className={`${buttonProps.className || ""} relative flex flex-col items-center justify-center p-1 w-full h-full`}
      >
        {/* Render the actual day number */}
        <span>{date.getDate()}</span>

        {/* Render our custom task indicator dots */}
        <div className="absolute bottom-0 flex gap-1">
          {hasGiven && (
            <div className="w-1.5 h-1.5 rounded-full bg-[#8B6FA8]"></div>
          )}
          {hasDeadline && (
            <div className="w-1.5 h-1.5 rounded-full bg-[#A13F2E]"></div>
          )}
        </div>
      </button>
    );
  };

  // 2. Filter tasks based on the selected date in the calendar
  const selectedDateTasks = taskList.filter((task) => {
    if (!selectedDate) return false;
    const isGiven =
      task.createdAt && isSameDay(new Date(task.createdAt), selectedDate);
    const isDeadline =
      task.deadline && isSameDay(new Date(task.deadline), selectedDate);
    return isGiven || isDeadline;
  });

  return (
    <>
      {/* Global override to style the react-day-picker to match the portal's amber palette */}
      <style jsx global>{`
        .rdp {
          --rdp-accent-color: #e8720c;
          --rdp-background-color: #fbf3e4;
          margin: 0;
          width: 100%;
          display: flex;
          justify-content: center;
        }
        .rdp-day_selected,
        .rdp-day_selected:focus-visible,
        .rdp-day_selected:hover {
          color: white;
          background-color: #e8720c;
        }
      `}</style>

      {loading && (
        <div className="fixed top-4 right-4 bg-gradient-to-br from-[#F2A93B] to-[#E8720C] text-[#2B2620] font-medium px-4 py-2 rounded shadow-lg z-50 animate-pulse text-sm">
          Syncing with server...
        </div>
      )}

      <div className="flex flex-col xl:flex-row gap-6">
        <div className="flex-1 grid grid-cols-1 lg:grid-cols-3 gap-6">
          {renderColumn("Assigned to You", "assigned", "bg-[#F3EEE3]")}
          {renderColumn("Working On", "working on", "bg-[#F1EDF5]")}
          {renderColumn("Ready for Testing", "completed", "bg-[#EEF2EA]")}
        </div>

        <div className="w-full xl:w-96 flex flex-col gap-6 shrink-0">
          {/* LIBRARY CALENDAR */}
          <div className="bg-white rounded-lg border border-[#EAE3D6] shadow-sm p-4 overflow-hidden text-[#2B2620]">
            <div className="flex gap-4 mb-2 justify-center text-xs text-[#8A8073] border-b border-[#F0EBE0] pb-2">
              <div className="flex items-center gap-1">
                <div className="w-2 h-2 rounded-full bg-[#8B6FA8]"></div> Given
              </div>
              <div className="flex items-center gap-1">
                <div className="w-2 h-2 rounded-full bg-[#A13F2E]"></div>{" "}
                Deadline
              </div>
            </div>

            <DayPicker
              mode="single"
              selected={selectedDate}
              onSelect={setSelectedDate}
              showOutsideDays
              components={{ DayButton: CustomDayButton }}
            />
          </div>

          {/* DYNAMIC SELECTED DATE DETAILS */}
          <div className="bg-white rounded-lg border border-[#EAE3D6] shadow-sm p-5 flex-1">
            <h3 className="font-bold text-[#2B2620] mb-4 flex justify-between items-center border-b border-[#F0EBE0] pb-2">
              <span>
                {selectedDate
                  ? format(selectedDate, "MMM do, yyyy")
                  : "Upcoming"}
              </span>
              <button
                onClick={() => setSelectedDate(undefined)}
                className="text-xs text-[#E8720C] hover:underline"
              >
                Clear
              </button>
            </h3>

            <div className="flex flex-col gap-3">
              {/* If a date is clicked and has tasks: */}
              {selectedDate && selectedDateTasks.length > 0 ? (
                selectedDateTasks.map((task) => {
                  const isDueToday =
                    task.deadline &&
                    isSameDay(new Date(task.deadline), selectedDate);
                  return (
                    <div
                      key={`agenda-${task.id}`}
                      className={`p-3 rounded border ${isDueToday ? "bg-[#F9E1DD] border-[#F0C6BE]" : "bg-[#F1EDF5] border-[#E2D8EA]"}`}
                    >
                      <div className="flex justify-between mb-1">
                        <p className="text-sm font-semibold text-[#2B2620] truncate">
                          {task.title}
                        </p>
                        <span
                          className={`text-xs font-bold ${isDueToday ? "text-[#A13F2E]" : "text-[#5B4A73]"}`}
                        >
                          {isDueToday ? "DUE TODAY" : "ASSIGNED"}
                        </span>
                      </div>
                      <p className="text-xs text-[#8A8073] capitalize line-clamp-1">
                        Status: {task.tags[0]}
                      </p>
                    </div>
                  );
                })
              ) : selectedDate ? (
                /* If a date is clicked but has NO tasks: */
                <p className="text-sm text-[#B0A797] italic text-center py-8">
                  No events on this day.
                </p>
              ) : (
                /* If NO date is clicked (Default fallback agenda view): */
                taskList
                  .filter(
                    (t) =>
                      t.deadline &&
                      t.tags[0] !== "completed" &&
                      t.tags[0] !== "tested",
                  )
                  .sort(
                    (a, b) =>
                      new Date(a.deadline!).getTime() -
                      new Date(b.deadline!).getTime(),
                  )
                  .slice(0, 5)
                  .map((task) => (
                    <div
                      key={`agenda-${task.id}`}
                      className="flex justify-between items-center p-3 bg-[#FBF8F1] rounded border border-[#F0EBE0]"
                    >
                      <div className="flex-1 min-w-0 pr-2">
                        <p className="text-sm font-semibold text-[#2B2620] truncate">
                          {task.title}
                        </p>
                        <p className="text-xs text-[#8A8073] capitalize">
                          {task.tags[0]}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-sm font-bold text-[#A13F2E]">
                          {new Date(task.deadline!).toLocaleDateString(
                            undefined,
                            { month: "short", day: "numeric" },
                          )}
                        </p>
                      </div>
                    </div>
                  ))
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Completion Modal */}
      {completionModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-md p-6">
            <h3 className="text-xl font-bold text-[#2B2620] mb-2">
              Complete task
            </h3>
            <textarea
              autoFocus
              rows={4}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="e.g., Fixed the bug in the nav bar. PR #42."
              className={`${inputClass} mb-4 mt-2 resize-none`}
            />
            <div className="flex justify-end gap-3">
              <button
                onClick={() => setCompletionModalOpen(false)}
                className="px-4 py-2 text-[#6B6459] hover:bg-[#F3EEE3] rounded-md transition-colors"
              >
                Cancel
              </button>
              <button
                disabled={!comment.trim() || loading}
                onClick={() =>
                  activeTaskId && moveTask(activeTaskId, "completed", comment)
                }
                className="px-4 py-2 bg-[#4C5C43] text-white rounded-md hover:bg-[#3F4C38] disabled:opacity-50 transition-colors"
              >
                Submit
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Transfer Request Modal */}
      {transferModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-md p-6">
            <h3 className="text-xl font-bold text-[#2B2620] mb-2">
              Request task transfer
            </h3>
            <p className="text-sm text-[#8A8073] mb-4">
              Select a developer to hand this task off to. A team lead must
              approve this.
            </p>

            <select
              value={transferTargetId}
              onChange={(e) => setTransferTargetId(e.target.value)}
              className={`${inputClass} mb-3`}
            >
              <option value="">Select developer...</option>
              {otherDevs.map((dev) => (
                <option key={dev.id} value={dev.id}>
                  {dev.name}
                </option>
              ))}
            </select>

            <textarea
              rows={3}
              value={transferReason}
              onChange={(e) => setTransferReason(e.target.value)}
              placeholder="Reason for transfer (e.g., Blocked on UI, better suited for backend dev...)"
              className={`${inputClass} mb-4`}
            />

            <div className="flex justify-end gap-3">
              <button
                onClick={() => {
                  setTransferModalOpen(false);
                  setTransferReason("");
                  setTransferTargetId("");
                }}
                className="px-4 py-2 text-[#6B6459] hover:bg-[#F3EEE3] rounded-md transition-colors"
              >
                Cancel
              </button>
              <button
                disabled={
                  !transferReason.trim() || !transferTargetId || loading
                }
                onClick={async () => {
                  setLoading(true);
                  await requestTransfer(
                    activeTaskId!,
                    devId,
                    transferTargetId,
                    transferReason,
                  );
                  setLoading(false);
                  setTransferModalOpen(false);
                }}
                className="px-4 py-2 bg-gradient-to-br from-[#F2A93B] to-[#E8720C] text-[#2B2620] font-semibold rounded-md hover:brightness-105 disabled:opacity-50 transition-all"
              >
                Submit request
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}