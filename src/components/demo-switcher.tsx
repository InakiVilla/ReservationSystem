"use client";

import { useUser, UserRole } from "./user-provider";

export default function DemoSwitcher() {
  const { role, setRole } = useUser();

  return (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 flex items-center gap-3 bg-white p-3 rounded-xl border-2 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
      <span className="font-mono-space text-sm font-bold uppercase tracking-wider">Demo:</span>
      <select
        value={role}
        onChange={(e) => setRole(e.target.value as UserRole)}
        className="bg-amber-100 border-2 border-black rounded-md p-1 font-jakarta text-sm font-semibold outline-none cursor-pointer focus:ring-2 focus:ring-blue-500"
      >
        <option value="guest">Guest</option>
        <option value="staff">Staff</option>
        <option value="board">Board</option>
        <option value="admin">Admin</option>
      </select>
    </div>
  );
}