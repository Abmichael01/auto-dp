"use client"

import { LogOut } from "lucide-react"
import { signOutAction } from "@/app/actions/auth"
import { cn } from "@/lib/utils"

interface LogoutButtonProps {
    isCollapsed: boolean
}

export function LogoutButton({ isCollapsed }: LogoutButtonProps) {
    return (
        <button
            onClick={() => signOutAction()}
            className={cn(
                "flex items-center gap-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 group w-full text-left",
                isCollapsed ? "justify-center px-0" : "px-3",
                "text-white/60 hover:text-red-400 hover:bg-white/5"
            )}
            title="Log Out"
        >
            <LogOut className="w-4 h-4 transition-colors shrink-0 text-white/60 group-hover:text-red-400" />
            {!isCollapsed && <span>Log Out</span>}
        </button>
    )
}
