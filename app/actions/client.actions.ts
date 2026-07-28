"use server";

import prisma from "@/app/lib/db";
import { ClientStatus } from "@prisma/client";
import { revalidatePath } from "next/cache";

interface CreateClientParams {
  companyName: string;
  contactPerson: string;
  email: string;
  phone?: string;
  industry?: string;
  contractValue: number;
  leadGenId: string;
}

// 1. Create a new Client (Lead Gen Action)
export async function createClient(data: CreateClientParams) {
  try {
    const newClient = await prisma.client.create({
      data: {
        companyName: data.companyName,
        contactPerson: data.contactPerson,
        email: data.email,
        phone: data.phone || null,
        industry: data.industry || null,
        contractValue: data.contractValue,
        leadGenId: data.leadGenId,
        status: "LEAD", // All clients start as a lead
      },
    });

    revalidatePath("/sales");
    return { success: true, client: newClient };
  } catch (error) {
    console.error("Failed to create client:", error);
    return { success: false, error: "Failed to create client." };
  }
}

// 2. Fetch clients for the Lead Gen Dashboard
export async function getClientsByLeadGen(leadGenId: string) {
  try {
    const clients = await prisma.client.findMany({
      where: { leadGenId },
      orderBy: { createdAt: "desc" },
      include: { projects: true }, // Include attached projects to see what converted
    });
    return { success: true, clients };
  } catch (error) {
    console.error("Failed to fetch clients:", error);
    return { success: false, error: "Failed to load clients." };
  }
}

// 3. Update Client Status (e.g., from LEAD to NEGOTIATING)
export async function updateClientStatus(
  clientId: string,
  status: ClientStatus,
) {
  try {
    const updatedClient = await prisma.client.update({
      where: { id: clientId },
      data: { status },
    });

    revalidatePath("/sales");
    return { success: true, client: updatedClient };
  } catch (error) {
    console.error("Failed to update status:", error);
    return { success: false, error: "Failed to update client status." };
  }
}

// 4. THE MANUAL TRIGGER: Convert a Closed Client into a Pending Project
export async function convertClientToProject(
  clientId: string,
  projectName: string,
  pmId: string,
  budget: number,
  startDate: Date,
  deadline: Date,
) {
  try {
    // 1. Verify the client exists and is actually CLOSED_WON
    const client = await prisma.client.findUnique({ where: { id: clientId } });
    if (!client || client.status !== "CLOSED_WON") {
      return {
        success: false,
        error: "Client must be marked 'CLOSED_WON' to convert.",
      };
    }

    // 2. Create the Project shell waiting for PM approval
    const newProject = await prisma.project.create({
      data: {
        name: projectName,
        description: `Project generated from CRM conversion. Client: ${client.companyName}`,
        status: "PENDING_PM_APPROVAL", // PM must green-light this
        clientId: client.id,
        budget: budget,
        startDate: startDate,
        deadline: deadline,
        createdById: pmId, // Assign it to the selected Project Manager
      },
    });

    // Refresh both dashboards so the handover is instantaneous
    revalidatePath("/sales");
    revalidatePath("/pm");

    return { success: true, project: newProject };
  } catch (error) {
    console.error("Failed to convert client:", error);
    return { success: false, error: "Failed to convert client to project." };
  }
}
