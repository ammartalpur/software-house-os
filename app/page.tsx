import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import prisma from "@/app/lib/db";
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

// Flat hexagon clip-path, reused for the logo mark and every icon badge.
const HEX_CLIP =
  "polygon(25% 0%, 75% 0%, 100% 50%, 75% 100%, 25% 100%, 0% 50%)";

const sections = [
  {
    href: "/admin/users",
    label: "User Directory",
    description:
      "Manage accounts, adjust roles and set permissions for the team.",
    cta: "Manage users",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" className="w-6 h-6">
        <path
          d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 8c0-3.314 3.134-6 7-6s7 2.686 7 6"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    ),
  },
  {
    href: "/team-lead/tasks",
    label: "Task Management",
    description:
      "Review the pipeline, open new tickets and track handoffs across teams.",
    cta: "Manage tasks",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" className="w-6 h-6">
        <path
          d="M9 4.5h6M8 4.5A2 2 0 0 1 10 3h4a2 2 0 0 1 2 1.5m-8 0A2 2 0 0 0 6 6.5V19a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V6.5a2 2 0 0 0-2-2M9 12.5l2 2 4-4.5"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    ),
  },
  {
    href: "/pm/client-summary",
    label: "Project Operations",
    description:
      "Track client metrics, check velocity and see live project status.",
    cta: "Manage projects",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" className="w-6 h-6">
        <path
          d="M4 20V10m6 10V4m6 16v-7m6 7v-4"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    ),
  },
];

export default async function RootHomePage() {
  const { userId } = await auth();

  // 1. Unauthenticated users go straight to sign-in
  if (!userId) {
    redirect("/sign-in");
  }

  // 2. Fetch the user profile using the direct ID query
  const dbUser = await prisma.user.findUnique({
    where: { id: userId },
  });

  // Fallback if the webhook hasn't finished processing the database record yet
  if (!dbUser) {
    return (
      <div
        className={`${display.variable} ${body.variable} min-h-screen bg-[#FAF7F0] flex items-center justify-center font-[family-name:var(--font-body)]`}
      >
        <div className="text-center">
          <div className="relative w-14 h-16 mx-auto mb-5">
            <div
              className="absolute inset-0 bg-gradient-to-br from-[#F2A93B] to-[#E8720C] animate-pulse"
              style={{ clipPath: HEX_CLIP }}
            />
          </div>
          <h2 className="text-lg font-semibold text-[#2B2620] font-[family-name:var(--font-display)]">
            Setting up your workspace
          </h2>
          <p className="text-sm text-[#8A8073] mt-2">
            This takes a moment. Refresh the page if it doesn&apos;t update.
          </p>
        </div>
      </div>
    );
  }

  // 3. Evaluate User Roles and Redirect Immediately for non-Admins
  if (dbUser.role === "PM") {
    redirect("/team-lead/tasks"); // Direct handoff to the Task Management interface
  }

  if (dbUser.role === "TEAM_LEAD") {
    redirect("/team-lead/tasks");
  }

  if (dbUser.role === "DEV") {
    redirect("/dev/board");
  }

  if (dbUser.role === "TESTER") {
    redirect("/tester/board");
  }

    if (dbUser.role === "LEAD_GEN") {
      redirect("/sales");
    }

  // 4. If the user passes all blocks, they are an ADMIN. Render the Central Control Hub.
  return (
    <div
      className={`${display.variable} ${body.variable} min-h-screen bg-[#FAF7F0] font-[family-name:var(--font-body)] relative overflow-hidden`}
    >
      {/* Faint watermark hexagon, purely decorative */}
      <div
        aria-hidden
        className="pointer-events-none absolute -top-24 -right-24 w-[420px] h-[480px] opacity-[0.05]"
        style={{ clipPath: HEX_CLIP, background: "#2B2620" }}
      />

      <div className="relative max-w-4xl mx-auto px-6 py-16 md:py-20">
        {/* Header */}
        <div className="mb-10">
          <div className="flex items-center gap-3.5 mb-6">
            <div className="relative w-11 h-12 shrink-0">
              <div
                className="absolute inset-0 bg-gradient-to-br from-[#F2A93B] to-[#E8720C] flex items-center justify-center"
                style={{ clipPath: HEX_CLIP }}
              >
                <span className="text-[#2B2620] font-bold text-sm tracking-tight font-[family-name:var(--font-display)]">
                  FB
                </span>
              </div>
            </div>
            <div>
              <p className="text-[11px] font-semibold tracking-[0.16em] uppercase text-[#E8720C]">
                Management Portal
              </p>
              <h1 className="text-2xl font-bold text-[#2B2620] leading-tight font-[family-name:var(--font-display)]">
                Fat Beehive
              </h1>
            </div>
          </div>

          {/* Honeycomb divider: a small row of hex cells */}
          <div className="flex gap-1.5 mb-6" aria-hidden>
            {["#F2A93B", "#EE9A28", "#E8720C", "#EE9A28", "#F2A93B"].map(
              (c, i) => (
                <div
                  key={i}
                  className="w-3 h-3.5"
                  style={{
                    clipPath: HEX_CLIP,
                    backgroundColor: c,
                    opacity: 0.9 - i * 0.08,
                  }}
                />
              ),
            )}
          </div>

          <p className="text-[#6B6459] text-base md:text-lg max-w-xl">
            Welcome back, Administrator. Choose a workspace below to manage the
            team, the work in flight, or how clients see it.
          </p>
        </div>

        {/* 3-card Administration Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {sections.map((s) => (
            <Link
              key={s.href}
              href={s.href}
              className="group relative bg-white border border-[#EAE3D6] rounded-lg p-6 flex flex-col justify-between min-h-[200px] overflow-hidden transition-all duration-300 hover:border-[#E8720C]/40 hover:shadow-[0_8px_24px_-8px_rgba(43,38,32,0.15)]"
            >
              {/* Honey fill: rises from the bottom on hover */}
              <div
                aria-hidden
                className="absolute inset-x-0 bottom-0 h-0 bg-gradient-to-t from-[#F2A93B]/10 to-transparent transition-all duration-500 ease-out group-hover:h-full"
              />

              <div className="relative">
                <div
                  className="w-11 h-12 mb-4 flex items-center justify-center text-[#2B2620] bg-gradient-to-br from-[#FBE3B8] to-[#F2A93B] transition-transform duration-300 group-hover:scale-105"
                  style={{ clipPath: HEX_CLIP }}
                >
                  {s.icon}
                </div>
                <h3 className="text-lg font-bold text-[#2B2620] font-[family-name:var(--font-display)]">
                  {s.label}
                </h3>
                <p className="text-sm text-[#6B6459] mt-2 leading-relaxed">
                  {s.description}
                </p>
              </div>

              <span className="relative text-sm font-semibold text-[#E8720C] mt-5 inline-flex items-center gap-1.5 group-hover:gap-2.5 transition-all">
                {s.cta}
                <svg viewBox="0 0 16 16" fill="none" className="w-3.5 h-3.5">
                  <path
                    d="M3 8h10m0 0L9 4m4 4-4 4"
                    stroke="currentColor"
                    strokeWidth="1.75"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </span>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
