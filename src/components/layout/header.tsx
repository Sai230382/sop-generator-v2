"use client";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";

interface HeaderProps {
  title?: string;
}

export function Header({ title }: HeaderProps) {
  return (
    <header className="h-16 border-b bg-white flex items-center justify-between px-6">
      <h1 className="text-lg font-semibold text-gray-900">{title || "Dashboard"}</h1>
      <div className="flex items-center gap-3">
        <span className="text-sm text-gray-600">Local User</span>
        <Avatar className="h-8 w-8">
          <AvatarFallback className="text-xs bg-blue-100 text-blue-700">LU</AvatarFallback>
        </Avatar>
      </div>
    </header>
  );
}
