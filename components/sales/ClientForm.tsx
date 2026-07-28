"use client";

import { useState } from "react";
import { createClient } from "@/app/actions/client.actions";

const inputClass =
  "w-full border border-[#DDD4C2] rounded p-2 bg-white text-[#2B2620] focus:ring-2 focus:ring-[#F2A93B] focus:border-[#E8720C] outline-none transition-shadow text-sm";
const labelClass =
  "block text-xs font-bold text-[#8A8073] uppercase tracking-wider mb-1";

export default function ClientForm({ leadGenId }: { leadGenId: string }) {
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);

    // 1. Capture the form reference BEFORE the await
    const form = e.currentTarget;
    const formData = new FormData(form);

    const result = await createClient({
      companyName: formData.get("companyName") as string,
      contactPerson: formData.get("contactPerson") as string,
      email: formData.get("email") as string,
      phone: formData.get("phone") as string,
      industry: formData.get("industry") as string,
      contractValue: parseFloat(formData.get("contractValue") as string) || 0,
      leadGenId,
    });

    if (result.success) {
      form.reset();
    } else {
      alert("Failed to save client.");
    }
    setLoading(false);
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white p-6 rounded-lg border border-[#EAE3D6] shadow-sm"
    >
      <h2 className="text-lg font-bold mb-4 text-[#2B2620] font-(family-name:--font-display)">
        Log New Client Lead
      </h2>

      <div className="space-y-4">
        <div>
          <label className={labelClass}>Company Name</label>
          <input
            required
            name="companyName"
            type="text"
            className={inputClass}
            placeholder="Acme Corp"
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className={labelClass}>Contact Person</label>
            <input
              required
              name="contactPerson"
              type="text"
              className={inputClass}
              placeholder="Jane Doe"
            />
          </div>
          <div>
            <label className={labelClass}>Estimated Value ($)</label>
            <input
              required
              name="contractValue"
              type="number"
              min="0"
              className={inputClass}
              placeholder="15000"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className={labelClass}>Email Address</label>
            <input
              required
              name="email"
              type="email"
              className={inputClass}
              placeholder="jane@acme.com"
            />
          </div>
          <div>
            <label className={labelClass}>Phone (Optional)</label>
            <input
              name="phone"
              type="text"
              className={inputClass}
              placeholder="555-0199"
            />
          </div>
        </div>

        <div>
          <label className={labelClass}>Industry (Optional)</label>
          <input
            name="industry"
            type="text"
            className={inputClass}
            placeholder="E-commerce"
          />
        </div>

        <button
          disabled={loading}
          type="submit"
          className="w-full mt-2 bg-gradient-to-br from-[#F2A93B] to-[#E8720C] text-[#2B2620] font-semibold py-2 rounded hover:brightness-105 disabled:opacity-50 transition-all"
        >
          {loading ? "Saving..." : "Create Client Record"}
        </button>
      </div>
    </form>
  );
}
