// src/app/actions/transfer.actions.ts
"use server";

import prisma from "@/app/lib/db";
import { revalidatePath } from "next/cache";

// 1. Dev requests a transfer
export async function requestTransfer(
  taskId: string,
  currentDevId: string,
  targetDevId: string,
  reason: string,
) {
  try {
    await prisma.task.update({
      where: { id: taskId },
      data: { transferRequestedToId: targetDevId },
    });

    await prisma.taskHistory.create({
      data: {
        taskId: taskId,
        userId: currentDevId,
        action: `Requested transfer to another developer. Reason: ${reason}`,
      },
    });

    revalidatePath("/dev/board");
    return { success: true };
  } catch (error) {
    return { success: false, error: "Failed to request transfer" };
  }
}

// 2. Team Lead approves or rejects
export async function reviewTransfer(
  taskId: string,
  targetDevId: string,
  teamLeadId: string,
  isApproved: boolean,
) {
  try {
    if (isApproved) {
      // Transfer it to the new dev and clear the request
      await prisma.task.update({
        where: { id: taskId },
        data: {
          assignedToId: targetDevId,
          transferRequestedToId: null, // Clear the pending state
        },
      });
      await prisma.taskHistory.create({
        data: {
          taskId,
          userId: teamLeadId,
          action: "Team Lead approved task transfer.",
        },
      });
    } else {
      // Reject it: Just clear the request so it stays with original dev
      await prisma.task.update({
        where: { id: taskId },
        data: { transferRequestedToId: null },
      });
      await prisma.taskHistory.create({
        data: {
          taskId,
          userId: teamLeadId,
          action: "Team Lead REJECTED task transfer.",
        },
      });
    }

    revalidatePath("/team-lead/tasks");
    return { success: true };
  } catch (error) {
    return { success: false, error: "Failed to process transfer" };
  }
}
