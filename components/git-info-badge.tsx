"use client";

import { GitBranch, GitCommit } from "lucide-react";

interface GitInfoBadgeProps {
    branch?: string;
    commit?: string;
    repoUrl?: string;
}

export function GitInfoBadge({ branch = 'main', commit, repoUrl }: GitInfoBadgeProps) {
    return (
        <div className="flex flex-col gap-1.5 text-xs text-muted-foreground font-mono">
            <div className="flex items-center gap-1.5">
                <GitBranch className="w-3.5 h-3.5" />
                <span className="truncate max-w-[150px]">{branch}</span>
            </div>
            {commit && (
                <div className="flex items-center gap-1.5">
                    <GitCommit className="w-3.5 h-3.5" />
                    <span className="truncate max-w-[200px]">{commit}</span>
                </div>
            )}
        </div>
    );
}
