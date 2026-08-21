"use client";

import React, { createContext, useContext, useState } from "react";

export type UserRole = "guest" | "staff" | "board" | "admin";

interface UserContextType {
  role: UserRole;
  setRole: (role: UserRole) => void;
  discount: number;
}

const UserContext = createContext<UserContextType | undefined>(undefined);

export function UserProvider({ children }: { children: React.ReactNode }) {
  const [role, setRole] = useState<UserRole>("guest");

  // Map roles to their discount percentage 
  const discountMap: Record<UserRole, number> = {
    guest: 0,        // Standard public pricing
    staff: 0.2,      // 20% off
    board: 1.0,      // 100% off (Free)
    admin: 1.0,      // 100% off (Free)
  };

  return (
    <UserContext.Provider value={{ role, setRole, discount: discountMap[role] }}>
      {children}
    </UserContext.Provider>
  );
}

// Custom hook to use the context easily
export function useUser() {
  const context = useContext(UserContext);
  if (!context) {
    throw new Error("useUser must be used within a UserProvider");
  }
  return context;
}