import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import prisma from "@/app/lib/db";
import RoleTable from "@/components/admin/RoleTable";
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

// Same flat hexagon clip-path used across the portal, kept identical for brand consistency.
const HEX_CLIP =
  "polygon(25% 0%, 75% 0%, 100% 50%, 75% 100%, 25% 100%, 0% 50%)";

export default async function AdminUsersPage() {
  // 1. Get the Clerk User ID
  const { userId } = await auth();

  // 2. If no active session exists, send to sign-in
  if (!userId) {
    redirect("/sign-in");
  }

  // 3. Fetch the user's role from YOUR Prisma database
  const dbUser = await prisma.user.findUnique({
    where: { id: userId },
    select: { role: true },
  });

  // 4. If they don't exist in the DB, or aren't an ADMIN, kick them directly home
  if (!dbUser || dbUser.role !== "ADMIN") {
    redirect("/");
  }

  // 5. Fetch all users from the database safely
  const users = await prisma.user.findMany({
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
    },
  });

  // 6. Render the UI
  return (
    <div
      className={`${display.variable} ${body.variable} min-h-screen bg-[#FAF7F0] font-[family-name:var(--font-body)] relative overflow-hidden`}
    >
      {/* Faint watermark hexagon, purely decorative, matches the dashboard */}
      <div
        aria-hidden
        className="pointer-events-none absolute -top-24 -left-24 w-[420px] h-[480px] opacity-[0.05]"
        style={{ clipPath: HEX_CLIP, background: "#2B2620" }}
      />

      <div className="relative max-w-5xl mx-auto px-6 py-12 md:py-16">
        {/* Breadcrumb back to the hub */}
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#8A8073] hover:text-[#E8720C] transition-colors mb-8"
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

        {/* Header */}
        <div className="flex items-center gap-3.5 mb-1">
          <div className="relative w-11 h-12 shrink-0">
            <div
              className="absolute inset-0 bg-gradient-to-br from-[#FBE3B8] to-[#F2A93B] flex items-center justify-center text-[#2B2620]"
              style={{ clipPath: HEX_CLIP }}
            >
              <svg viewBox="0 0 24 24" fill="none" className="w-6 h-6">
                <path
                  d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 8c0-3.314 3.134-6 7-6s7 2.686 7 6"
                  stroke="currentColor"
                  strokeWidth="1.75"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
          </div>
          <div>
            <p className="text-[11px] font-semibold tracking-[0.16em] uppercase text-[#E8720C]">
              Fat Beehive · Management Portal
            </p>
            <h1 className="text-2xl font-bold text-[#2B2620] leading-tight font-[family-name:var(--font-display)]">
              User Directory
            </h1>
          </div>
        </div>

        <p className="text-[#6B6459] mt-4 mb-8 max-w-xl">
          Assign roles to your team members and control who can access each
          workspace.
        </p>

        {/* Table card */}
        <div className="bg-white border border-[#EAE3D6] rounded-lg p-1 md:p-2 shadow-[0_8px_24px_-12px_rgba(43,38,32,0.12)]">
          <RoleTable initialUsers={users} />
        </div>
      </div>
    </div>
  );
}
