"use client";

import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { GitCommit, GitBranch } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";

interface RecentActivityProps {
    deployments: any[];
    projectName: string;
}

export function RecentActivity({ deployments, projectName }: RecentActivityProps) {
    if (!deployments || deployments.length === 0) return null;

    return (
        <Card className="bg-white/5 border-white/10">
            <CardHeader className="border-b border-white/5 pb-3">
                <CardTitle className="text-sm font-medium text-white/50 uppercase tracking-wider">Recent Activity</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
                <div className="divide-y divide-white/5">
                    {deployments.map((deploy) => {
                        const isSuccess = deploy.status === 'success' || deploy.status === 'ready';
                        const isError = deploy.status === 'failed' || deploy.status === 'error';
                        const isBuilding = deploy.status === 'building' || deploy.status === 'deploying';

                        return (
                            <Link
                                key={deploy.id}
                                href={`/project/${projectName}/deployments/${deploy.id}`}
                                className="flex items-center justify-between p-4 hover:bg-white/5 transition-colors group"
                            >
                                <div className="space-y-1">
                                    <p className="text-sm font-medium text-white group-hover:underline decoration-white/30 underline-offset-4">
                                        {deploy.commit ? deploy.commit : `Deployment ${deploy.id.slice(0, 7)}`}
                                    </p>
                                    <div className="flex items-center gap-3 text-xs text-muted-foreground">
                                        <div className="flex items-center gap-1">
                                            <GitBranch className="w-3 h-3" />
                                            <span className="font-mono">{deploy.branch || 'main'}</span>
                                        </div>
                                        <span>•</span>
                                        <span>{new Date(deploy.createdAt).toLocaleDateString()} {new Date(deploy.createdAt).toLocaleTimeString()}</span>
                                    </div>
                                </div>
                                <div className="flex items-center gap-3">
                                    <Badge variant="outline" className={cn(
                                        "border-0 px-2 py-0.5 text-xs capitalize font-normal",
                                        isSuccess ? "bg-green-500/10 text-green-400" :
                                            isError ? "bg-red-500/10 text-red-400" :
                                                "bg-blue-500/10 text-blue-400"
                                    )}>
                                        {deploy.status}
                                    </Badge>
                                </div>
                            </Link>
                        );
                    })}
                </div>
            </CardContent>
        </Card>
    );
}
