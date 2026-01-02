"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { Home, Plus, ChevronLeft, ChevronRight, Hexagon, Github } from "lucide-react"
import { cn } from "@/lib/utils"
import { useState, useEffect } from "react"
import { getGitHubStatus } from "@/app/actions";

export function AppSidebar() {
  const pathname = usePathname()
  const [isCollapsed, setIsCollapsed] = useState(false)
  const [ghUser, setGhUser] = useState<string | null>(null)

  useEffect(() => {
      getGitHubStatus().then(status => {
          if (status.connected) setGhUser(status.user);
      });
  }, []);

  // Notify layout of width change via DOM? Or just let flex handle it.
  // We need to dispatch a custom event or similar if we want the parent to animate smoothly, 
  // but if we just change width, the parent 'w-fit' should follow.

  const items = [
    {
      title: "Overview",
      url: "/",
      icon: Home,
    },
    {
      title: "Deploy New",
      url: "/deploy",
      icon: Plus,
    },
    {
      title: "Settings",
      url: "/settings",
      icon: Hexagon,
    },
  ]

  return (
    <div className={cn(
        "flex flex-col h-full transition-all duration-300 relative rounded-2xl border border-white/20 bg-black/50 overflow-visible shadow-2xl backdrop-blur-xl",
        isCollapsed ? "w-[60px] p-2" : "w-[240px] p-4"
    )}>
        {/* Toggle Button */}
        <button 
            onClick={() => setIsCollapsed(!isCollapsed)}
            className="absolute -right-3 top-6 w-6 h-6 bg-black border border-white/20 rounded-full flex items-center justify-center text-white/60 hover:text-white hover:bg-white/10 transition-colors z-20 shadow-xl"
        >
            {isCollapsed ? <ChevronRight className="w-3 h-3" /> : <ChevronLeft className="w-3 h-3" />}
        </button>

        {/* Header/Logo */}
        <div className={cn("flex items-center gap-3 mb-8 mt-2 transition-all", isCollapsed ? "justify-center px-0" : "px-2")}>
            <div className="w-8 h-8 rounded-lg bg-white flex items-center justify-center text-black font-bold shrink-0">
                <Hexagon className="w-5 h-5 fill-black" />
            </div>
            {!isCollapsed && (
                <div className="flex flex-col overflow-hidden">
                    <span className="font-bold text-sm text-white tracking-wide whitespace-nowrap">AutoDp</span>
                    <span className="text-[10px] text-white/50 uppercase tracking-widest whitespace-nowrap">Deployer</span>
                </div>
            )}
        </div>

        {/* Navigation */}
        <nav className="flex-1 space-y-1">
            {items.map((item) => {
                const isActive = pathname === item.url
                return (
                    <Link
                        key={item.title}
                        href={item.url}
                        className={cn(
                            "flex items-center gap-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 group relative",
                            isCollapsed ? "justify-center px-0" : "px-3",
                            isActive 
                                ? "text-white bg-white/10" 
                                : "text-white/60 hover:text-white hover:bg-white/5"
                        )}
                        title={isCollapsed ? item.title : undefined}
                    >
                        <item.icon className={cn("w-4 h-4 transition-colors shrink-0", isActive ? "text-white" : "text-white/60 group-hover:text-white")} />
                        {!isCollapsed && <span>{item.title}</span>}
                    </Link>
                )
            })}
        </nav>

        {/* Footer */}
        <div className={cn("mt-auto py-4 border-t border-white/5 transition-all", isCollapsed ? "px-0 flex justify-center" : "px-2")}>
            {isCollapsed ? (
                <div className="flex flex-col gap-4 items-center">
                    <div className="w-2 h-2 rounded-full bg-green-500" />
                    {ghUser && <Github className="w-4 h-4 text-white/40" />}
                </div>
            ) : (
                <div className="flex flex-col gap-2">
                    <div className="flex items-center gap-3 text-white/40">
                        <div className="w-2 h-2 rounded-full bg-green-500" />
                        <span className="text-xs font-mono whitespace-nowrap">v1.0.0 Stable</span>
                    </div>
                     <div className="flex items-center gap-3 text-white/40">
                        <Github className="w-3 h-3" />
                         <span className="text-xs font-mono whitespace-nowrap scrollbar-hide overflow-hidden text-ellipsis max-w-[150px]" title={ghUser || "Not Connected"}>
                            {ghUser ? `@${ghUser}` : "Disconnected"}
                         </span>
                    </div>
                </div>
            )}
        </div>
    </div>
  )
}
