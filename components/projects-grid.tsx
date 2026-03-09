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
              <Card className="group h-full border-white/10 bg-black hover:border-white/30 transition-all duration-200 shadow-sm hover:shadow-md relative overflow-hidden flex flex-col">
                {/* Project Preview Image (Vercel Style) */}
                <div className="h-32 w-full bg-white/5 border-b border-white/10 relative overflow-hidden shrink-0">
                  {project.previewUrl ? (
                    <img 
                      src={project.previewUrl} 
                      alt={project.name} 
                      className="w-full h-full object-cover opacity-50 group-hover:opacity-80 transition-opacity duration-500"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center opacity-20">
                      <div className="w-12 h-12 rounded-full border-2 border-white/20 flex items-center justify-center">
                        <span className="text-xl font-bold">{project.name.charAt(0).toUpperCase()}</span>
                      </div>
                    </div>
                  )}
                  {/* Status Overlay */}
                  <div className="absolute top-3 right-3">
                    <StatusIndicator status={project.status as any} size="sm" />
                  </div>
                </div>

                <CardContent className="p-5 flex flex-col h-full justify-between gap-4 flex-grow">
                  <div className="space-y-4">
                    {/* Header: Name + Status (Already handled above for visual balance) */}
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div>
                          <h3 className="font-semibold text-base leading-none tracking-tight">{project.name}</h3>
                          <div className="flex items-center gap-2 mt-1.5">
                            {project.domain && (
                              <span className="text-xs text-muted-foreground hover:text-white transition-colors truncate max-w-[200px]">
                                {project.domain}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Git Info Area */}
                    <div className="bg-white/5 rounded-md p-3 border border-white/5">
                      <GitInfoBadge
                        branch={lastDeployment?.branch || 'main'}
                        commit={lastDeployment?.commit || 'No deployments yet'}
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-xs text-muted-foreground border-t border-white/5 pt-3 mt-auto">
                    <span>{project.preset}</span>
                    <div className="flex items-center gap-1">
                      <span>{project.updatedAt ? new Date(project.updatedAt).toLocaleDateString() : 'Updated just now'}</span>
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
