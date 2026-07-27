"use client";

import { useState } from "react";
import { UserRole } from "@prisma/client";
import { updateUserRole } from "@/app/actions/user.actions";

// We define a simple interface for the user data we need
interface UserData {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}

const HEX_CLIP =
  "polygon(25% 0%, 75% 0%, 100% 50%, 75% 100%, 25% 100%, 0% 50%)";

// Each role gets its own quiet badge colour so the table is scannable at a glance.
const ROLE_STYLES: Record<UserRole, string> = {
  ADMIN: "bg-[#FCE9C9] text-[#8A5A00]",
  PM: "bg-[#E7ECE3] text-[#4C5C43]",
  TEAM_LEAD: "bg-[#E7ECE3] text-[#4C5C43]",
  DEV: "bg-[#EFE7F5] text-[#5B4A73]",
  TESTER: "bg-[#E4EEF3] text-[#3D6478]",
};

export default function RoleTable({
  initialUsers,
}: {
  initialUsers: UserData[];
}) {
  const [users, setUsers] = useState(initialUsers);
  const [loadingId, setLoadingId] = useState<string | null>(null);

  const handleRoleChange = async (userId: string, newRole: UserRole) => {
    setLoadingId(userId);

    // Call the Server Action
    const result = await updateUserRole(userId, newRole);

    if (result.success) {
      // Update the UI instantly
      setUsers(
        users.map((user) =>
          user.id === userId ? { ...user, role: newRole } : user,
        ),
      );
    } else {
      alert("Error updating role. Please try again.");
    }

    setLoadingId(null);
  };

  const roles: UserRole[] = ["ADMIN", "PM", "TEAM_LEAD", "DEV", "TESTER"];

  return (
    <div className="bg-white rounded-lg overflow-hidden">
      <table className="w-full text-left border-collapse">
        <thead>
          <tr className="bg-[#FBF8F1] border-b border-[#EAE3D6] text-xs text-[#8A8073] uppercase tracking-wide">
            <th className="p-4 font-semibold">Name</th>
            <th className="p-4 font-semibold">Email</th>
            <th className="p-4 font-semibold">Current role</th>
            <th className="p-4 font-semibold">Change role</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#F0EBE0] text-sm">
          {users.map((user) => (
            <tr key={user.id} className="hover:bg-[#FBF8F1] transition-colors">
              <td className="p-4 font-medium text-[#2B2620]">{user.name}</td>
              <td className="p-4 text-[#8A8073]">{user.email}</td>
              <td className="p-4">
                <span
                  className={`px-2.5 py-1 rounded text-xs font-semibold tracking-wide ${ROLE_STYLES[user.role]}`}
                >
                  {user.role}
                </span>
              </td>
              <td className="p-4">
                <div className="flex items-center gap-2">
                  <select
                    disabled={loadingId === user.id}
                    value={user.role}
                    onChange={(e) =>
                      handleRoleChange(user.id, e.target.value as UserRole)
                    }
                    className="border border-[#DDD4C2] rounded p-1.5 text-sm bg-white text-[#2B2620] focus:ring-2 focus:ring-[#F2A93B] focus:border-[#E8720C] disabled:opacity-50 outline-none transition-shadow"
                  >
                    {roles.map((role) => (
                      <option key={role} value={role}>
                        {role}
                      </option>
                    ))}
                  </select>
                  {loadingId === user.id && (
                    <span className="inline-flex items-center gap-1.5 text-xs text-[#8A8073]">
                      <span
                        className="w-2 h-2.5 bg-gradient-to-br from-[#F2A93B] to-[#E8720C] animate-pulse"
                        style={{ clipPath: HEX_CLIP }}
                      />
                      Saving
                    </span>
                  )}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {users.length === 0 && (
        <div className="p-12 text-center">
          <div
            className="w-10 h-11 mx-auto mb-3 bg-[#F0EBE0]"
            style={{ clipPath: HEX_CLIP }}
          />
          <p className="text-[#6B6459] font-medium">No users yet</p>
          <p className="text-sm text-[#8A8073] mt-1">
            New accounts will show up here once someone signs in.
          </p>
        </div>
      )}
    </div>
  );
}
