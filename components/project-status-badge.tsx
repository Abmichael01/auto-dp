"use client";

import { useProjectsStore } from "@/lib/store";
import { Badge } from "@/components/ui/badge";
import { useEffect } from "react";

interface ProjectStatusBadgeProps {
    initialStatus: string;
    projectId: string;
}

export function ProjectStatusBadge({ initialStatus, projectId }: ProjectStatusBadgeProps) {
    const { projects, fetchProjects } = useProjectsStore();
    const project = projects.find(p => p.id === projectId);

    const currentStatus = project?.status || initialStatus;

    // If we don't have the project in store, trigger a fetch once
    useEffect(() => {
        if (projects.length === 0) {
            fetchProjects();
        }
    }, [projects.length, fetchProjects]);

    return (
        <Badge variant="outline" className={`ml-2 uppercase text-[10px] tracking-wider transition-colors duration-500 ${currentStatus === 'running' ? 'text-green-400 bg-green-400/10 border-green-400/20' :
                currentStatus === 'deploying' ? 'text-blue-400 bg-blue-400/10 border-blue-400/20 animate-pulse' :
                    currentStatus === 'error' ? 'text-red-400 bg-red-400/10 border-red-400/20' :
                        'text-gray-400 bg-gray-400/10 border-white/10'
            }`}>
            {currentStatus}
        </Badge>
    );
}
