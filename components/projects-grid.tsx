"use client"

import { useEffect } from "react"
import { useProjectsStore } from "@/lib/store"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Terminal, Globe, RefreshCw } from "lucide-react"
import { cn } from "@/lib/utils"
import Link from "next/link"
import { StatusIndicator } from "@/components/status-indicator"
import { motion, AnimatePresence } from "framer-motion"
import { toast } from "sonner"

interface ProjectsGridProps {
  initialProjects: any[];
  redeployApp: (id: string, name: string) => Promise<any>;
}

import { useRouter } from "next/navigation";

export function ProjectsGrid({ initialProjects, redeployApp }: ProjectsGridProps) {
  const { projects, setProjects, fetchProjects, isPolling, startPolling } = useProjectsStore()
  const router = useRouter();

  // Initialize with server data
  useEffect(() => {
    if (initialProjects.length > 0) {
      setProjects(initialProjects.map(p => ({
        ...p,
        updatedAt: new Date()
      })))
    }
  }, [initialProjects, setProjects])

  // Start polling for updates
  useEffect(() => {
    startPolling()
    fetchProjects() // Initial fetch

    const interval = setInterval(() => {
      fetchProjects()
    }, 30000) // Poll every 30 seconds (fallback for WS)

    return () => {
      clearInterval(interval)
    }
  }, [fetchProjects, startPolling])

  const displayProjects = projects.length > 0 ? projects : initialProjects

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      <AnimatePresence mode="popLayout">
        {displayProjects.map((project, index) => (
          <motion.div
            key={project.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ duration: 0.2, delay: index * 0.05 }}
            layout
          >
            <Card className="group border-white/20 bg-white/5 hover:bg-white/10 hover:border-white/30 transition-all duration-300 overflow-hidden relative shadow-lg">
              <div className={cn(
                "absolute left-0 top-0 bottom-0 w-1 transition-colors",
                project.status === 'running' ? 'bg-green-500' :
                  project.status === 'error' ? 'bg-red-500' :
                    project.status === 'deploying' ? 'bg-blue-500' :
                      'bg-gray-500'
              )} />

              <CardHeader className="pb-3 pl-6">
                <div className="flex justify-between items-start">
                  <div>
                    <CardTitle className="text-lg font-medium tracking-tight flex items-center gap-2">
                      {project.name}
                    </CardTitle>
                    <CardDescription className="font-mono text-xs opacity-50 mt-1 truncate max-w-[150px]" title={project.repoUrl}>
                      {project.repoUrl}
                    </CardDescription>
                  </div>
                  <Badge variant="outline" className={cn(
                    "uppercase text-[10px] tracking-wider border-white/10",
                    project.preset === 'django' ? 'text-green-400 bg-green-400/10' :
                      project.preset === 'nextjs' ? 'text-blue-400 bg-blue-400/10' :
                        'text-gray-400 bg-gray-400/10'
                  )}>
                    {project.preset}
                  </Badge>
                </div>
              </CardHeader>

              <CardContent className="pl-6">
                <div className="flex items-center justify-between text-sm mb-4">
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Globe className="w-3 h-3" />
                    <span className="text-xs">{project.port}</span>
                  </div>
                  <StatusIndicator
                    status={project.status as any}
                    size="sm"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <Link href={`/project/${project.name}`} className="w-full">
                    <Button variant="outline" size="sm" className="w-full h-8 text-xs bg-transparent border-white/10 hover:bg-white/10">
                      <Terminal className="w-3 h-3 mr-2" />
                      Manage
                    </Button>
                  </Link>
                  <Button
                    size="sm"
                    variant="outline"
                    className="w-full h-8 text-xs bg-transparent border-white/10 hover:bg-white/10 group-hover:border-white/20"
                    onClick={async () => {
                      const toastId = toast.loading(`Redeploying ${project.name}...`);
                      try {
                        const result = await redeployApp(project.id, project.name);
                        if (result.success && result.deploymentId) {
                          toast.success(`Redeployment triggered for ${project.name}`, { id: toastId });
                          router.push(`/project/${project.name}/deployments/${result.deploymentId}`);
                        } else {
                          throw new Error(result.message || "Failed");
                        }
                      } catch (err: any) {
                        toast.error(`Redeploy failed: ${err.message}`, { id: toastId });
                      }
                    }}
                  >
                    <RefreshCw className="w-3 h-3 mr-2" />
                    Redeploy
                  </Button>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  )
}
