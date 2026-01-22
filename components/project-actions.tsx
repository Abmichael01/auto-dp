
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { DownloadCloud, RefreshCw, Square } from "lucide-react";
import { toast } from "sonner";
import { redeployApp, restartProject, stopProject } from "@/app/actions";

interface ProjectActionsProps {
  projectId: string;
  projectName: string;
}
export function ProjectActions({ projectId, projectName }: ProjectActionsProps) {
  const [loading, setLoading] = useState<string | null>(null);
  const router = useRouter();

  const handleRedeploy = async () => {
    setLoading('redeploy');
    const toastId = toast.loading("Redeploying application...");
    try {
      const result = await redeployApp(projectId);
      if (result.success && result.deploymentId) {
        toast.success("Redeploy started", { id: toastId });
        router.push(`/project/${projectName}/deployments/${result.deploymentId}`);
      } else {
        throw new Error(result.message || "Failed to start deployment");
      }
    } catch (error: any) {
      toast.error(`Redeploy failed: ${error.message}`, { id: toastId });
    } finally {
      setLoading(null);
    }
  };

  const handleRestart = async () => {
    setLoading('restart');
    const toastId = toast.loading("Restarting application...");
    try {
      await restartProject(projectName);
      toast.success("Application restarted successfully!", { id: toastId });
    } catch (error: any) {
      toast.error(`Restart failed: ${error.message}`, { id: toastId });
    } finally {
      setLoading(null);
    }
  };

  const handleStop = async () => {
    setLoading('stop');
    const toastId = toast.loading("Stopping application...");
    try {
      await stopProject(projectName);
      toast.success("Application stopped successfully", { id: toastId });
    } catch (error: any) {
      toast.error(`Stop failed: ${error.message}`, { id: toastId });
    } finally {
      setLoading(null);
    }
  };

  return (
    <div className="flex gap-2">
      <Button
        size="sm"
        variant="outline"
        className="border-white/10 hover:bg-white/10 text-blue-400 hover:text-blue-300"
        onClick={handleRedeploy}
        disabled={!!loading}
      >
        <DownloadCloud className={`w-4 h-4 mr-2 ${loading === 'redeploy' ? 'animate-bounce' : ''}`} />
        {loading === 'redeploy' ? 'Starting...' : 'Redeploy'}
      </Button>

      <Button
        size="sm"
        variant="outline"
        className="border-white/10 hover:bg-white/10"
        onClick={handleRestart}
        disabled={!!loading}
      >
        <RefreshCw className={`w-4 h-4 mr-2 ${loading === 'restart' ? 'animate-spin' : ''}`} />
        {loading === 'restart' ? 'Restarting...' : 'Restart'}
      </Button>

      <Button
        size="sm"
        variant="outline"
        className="border-white/10 hover:bg-white/10 hover:text-red-400"
        onClick={handleStop}
        disabled={!!loading}
      >
        <Square className="w-4 h-4 mr-2 fill-current" />
        {loading === 'stop' ? 'Stopping...' : 'Stop'}
      </Button>
    </div>
  );
}
