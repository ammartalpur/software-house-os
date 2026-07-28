import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import prisma from "@/app/lib/db";
import ClientForm from "@/components/sales/ClientForm";
import ClientCRMTable from "@/components/sales/ClientCRMTable";
import { Space_Grotesk, Inter } from "next/font/google";

const display = Space_Grotesk({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-display",
});
const body = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-body",
});

const HEX_CLIP =
  "polygon(25% 0%, 75% 0%, 100% 50%, 75% 100%, 25% 100%, 0% 50%)";

export default async function SalesDashboardPage() {
  const { userId } = await auth();

  if (!userId) redirect("/sign-in");

  const dbUser = await prisma.user.findUnique({ where: { id: userId } });

  // Security: Only Lead Generators and Admins can access the CRM
  if (!dbUser || (dbUser.role !== "LEAD_GEN" && dbUser.role !== "ADMIN")) {
    redirect("/");
  }

  // --- THE NEW DEEP FETCH ---
  // We pull the entire production graph for every client so the UI can instantly
  // display the read-only developer boards without additional loading states.
  const clients = await prisma.client.findMany({
    where: { leadGenId: dbUser.id },
    orderBy: { createdAt: "desc" },
    include: {
      projects: {
        orderBy: { createdAt: "desc" },
        include: {
          createdBy: { select: { name: true } }, // The Assigned PM
          tasks: {
            orderBy: { updatedAt: "desc" },
            include: {
              assignedTo: { select: { name: true } },
              teamLead: { select: { name: true } },
              history: {
                orderBy: { timestamp: "desc" },
                take: 3,
                include: { user: { select: { name: true, role: true } } },
              },
            },
          },
        },
      },
    },
  });

  // Fetch PMs so the Lead Gen can assign the project during conversion
  const pms = await prisma.user.findMany({
    where: { role: "PM" },
    select: { id: true, name: true },
  });

  return (
    <div
      className={`${display.variable} ${body.variable} min-h-screen bg-[#FAF7F0] font-[family-name:var(--font-body)] relative overflow-hidden`}
    >
      <div
        aria-hidden
        className="pointer-events-none absolute -top-24 -right-24 w-[420px] h-[480px] opacity-[0.05]"
        style={{ clipPath: HEX_CLIP, background: "#2B2620" }}
      />

      <div className="relative max-w-7xl mx-auto p-4 lg:p-8">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#8A8073] hover:text-[#E8720C] transition-colors mb-6"
        >
          <svg viewBox="0 0 16 16" fill="none" className="w-3.5 h-3.5">
            <path
              d="M13 8H3m0 0 4-4M3 8l4 4"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          Back to portal
        </Link>

        <div className="flex items-center gap-3.5 mb-8">
          <div className="relative w-11 h-12 shrink-0">
            <div
              className="absolute inset-0 bg-gradient-to-br from-[#FBE3B8] to-[#F2A93B] flex items-center justify-center text-[#2B2620]"
              style={{ clipPath: HEX_CLIP }}
            >
              <span className="text-xl">📈</span>
            </div>
          </div>
          <div>
            <p className="text-[11px] font-semibold tracking-[0.16em] uppercase text-[#E8720C]">
              Fat Beehive · CRM
            </p>
            <h1 className="text-2xl font-bold text-[#2B2620] leading-tight font-[family-name:var(--font-display)]">
              Lead Generation Workspace
            </h1>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left Column: Form (4 columns wide) */}
          <div className="lg:col-span-4 flex flex-col gap-6">
            <ClientForm leadGenId={dbUser.id} />

            {/* Added a Macro Analytics stub to gamify the sales process */}
            <div className="bg-white p-6 rounded-lg border border-[#EAE3D6] shadow-sm">
              <h3 className="text-sm font-bold text-[#8A8073] uppercase tracking-wider mb-4">
                Pipeline Overview
              </h3>
              <div className="flex justify-between items-end border-b border-[#F0EBE0] pb-3 mb-3">
                <span className="text-[#6B6459] font-medium">
                  Total Clients
                </span>
                <span className="text-xl font-bold text-[#2B2620]">
                  {clients.length}
                </span>
              </div>
              <div className="flex justify-between items-end">
                <span className="text-[#6B6459] font-medium">Total Value</span>
                <span className="text-xl font-bold text-[#4C5C43]">
                  $
                  {clients
                    .reduce((sum, client) => sum + client.contractValue, 0)
                    .toLocaleString()}
                </span>
              </div>
            </div>
          </div>

          {/* Right Column: CRM Table (8 columns wide) */}
          <div className="lg:col-span-8">
            <ClientCRMTable clients={clients as any} pms={pms} />
          </div>
        </div>
      </div>
    </div>
  );
}
