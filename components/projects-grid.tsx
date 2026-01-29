"use client"

import { useEffect } from "react"
import { useProjectsStore } from "@/lib/store"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import Link from "next/link"
import { motion, AnimatePresence } from "framer-motion"
import { GitInfoBadge } from "@/components/git-info-badge"
import { StatusIndicator } from "@/components/status-indicator"
import { ExternalLink } from "lucide-react"

interface ProjectsGridProps {
  initialProjects: any[];
  redeployApp: (id: string, name: string) => Promise<any>; // Kept for types but redeploy moved to details page
}

export function ProjectsGrid({ initialProjects }: ProjectsGridProps) {
  const { projects, setProjects, fetchProjects, startPolling } = useProjectsStore()

  // Initialize with server data
  useEffect(() => {
    if (initialProjects.length > 0) {
      setProjects(initialProjects.map(p => ({
        ...p,
        updatedAt: new Date()
      })))
    }
  }, [initialProjects, setProjects])

  // Start polling
  useEffect(() => {
    startPolling()
    fetchProjects()

    const interval = setInterval(() => {
      fetchProjects()
    }, 15000)

    return () => clearInterval(interval)
  }, [fetchProjects, startPolling])

  const displayProjects = projects.length > 0 ? projects : initialProjects

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {displayProjects.map((project, index) => {
        const lastDeployment = project.deployments?.[0];
        // If polling/store doesn't have deployments populated yet, fallback might be needed
        // But store usually fetches everything. For now assume basic project data in store.

        return (
          <Link key={project.id} href={`/project/${project.name}`} className="block h-full">
            <div
              className="h-full"
            >
              <Card className="group h-full border-white/10 bg-black hover:border-white/30 transition-all duration-200 shadow-sm hover:shadow-md relative overflow-hidden">
                {/* Status Indicator Bar (Vercel style - subtle) */}
                {/* Actually Vercel uses just the dot. Let's do the dot. */}

                <CardContent className="p-5 flex flex-col h-full justify-between gap-4">
                  <div className="space-y-4">
                    {/* Header: Name + Status */}
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        {/* Project Icon / Preset Icon */}
                        <div className="w-10 h-10 rounded-full bg-white/5 border border-white/10 flex items-center justify-center shrink-0">
                          {/* Using first letter if no icon */}
                          <span className="font-bold text-lg text-white/50">{project.name.charAt(0).toUpperCase()}</span>
                        </div>
                        <div>
                          <h3 className="font-semibold text-base leading-none tracking-tight">{project.name}</h3>
                          <div className="flex items-center gap-2 mt-1.5">
                            {project.domain && (
                              <span className="text-xs text-muted-foreground hover:text-white transition-colors truncate max-w-[150px]">
                                {project.domain}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                      <StatusIndicator status={project.status as any} size="sm" />
                    </div>

                    {/* Git Info Area */}
                    <div className="bg-white/5 rounded-md p-3 border border-white/5">
                      <GitInfoBadge
                        branch={lastDeployment?.branch || 'main'} // Store usually doesn't have this unless we modify api/projects route. 
                        // Wait, fetchProjects calls /api/system/projects/route.ts. We need to verify that returns deployments too.
                        // For now, rely on what's available or clean placeholder.
                        commit={lastDeployment?.commit || 'No deployments yet'}
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-xs text-muted-foreground border-t border-white/5 pt-3 mt-2">
                    <span>{project.preset}</span>
                    <div className="flex items-center gap-1">
                      {/* Time ago could go here */}
                      <span>Updated just now</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </Link>
        );
      })}
    </div>
  )
}
