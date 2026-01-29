"use client";

import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ExternalLink, GitCommit, GitBranch } from 'lucide-react';
import Link from 'next/link';
import { RollbackButton } from './rollback-button';
import { cn } from '@/lib/utils';

interface DeploymentListItemProps {
    deployment: any; // Using any for compatibility
    projectName: string;
    projectId: string;
}

export function DeploymentListItem({ deployment, projectName, projectId }: DeploymentListItemProps) {
    const isSuccess = deployment.status === 'success' || deployment.status === 'ready';
    const isError = deployment.status === 'failed' || deployment.status === 'error';
    const isBuilding = deployment.status === 'building' || deployment.status === 'deploying';

    // Status Indicator Color
    const statusColor = isSuccess ? 'bg-green-500' : isError ? 'bg-red-500' : 'bg-yellow-500 animate-pulse';

    return (
        <Card className="bg-white/5 border-white/10 overflow-hidden hover:bg-white/[0.07] transition-colors">
            <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                {/* Left Section: Status & Identifiers */}
                <div className="flex items-start gap-4">
                    <div className={`w-2.5 h-2.5 rounded-full mt-2 shrink-0 ${statusColor}`} />

                    <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-medium text-sm text-zinc-200">
                                {isBuilding ? 'Building...' : `Deployment ${deployment.id.slice(0, 7)}`}
                            </span>

                            {isError && <Badge variant="destructive" className="h-5 text-[10px] px-1.5">Failed</Badge>}

                            {deployment.trigger && (
                                <Badge variant="outline" className="text-[10px] h-5 px-1.5 py-0 border-white/20 text-zinc-400 capitalize">
                                    {deployment.trigger.replace('-', ' ')}
                                </Badge>
                            )}
                        </div>

                        <div className="flex items-center gap-3 text-xs text-zinc-500">
                            <span>{new Date(deployment.createdAt).toLocaleString()}</span>
                            {/* Duration placeholder - requires start/end times in DB */}
                        </div>

                        {/* Commit Info */}
                        {deployment.commit && (
                            <div className="flex items-center gap-3 text-xs mt-1.5">
                                <div className="flex items-center gap-1.5 text-zinc-400 font-mono bg-black/30 px-1.5 py-0.5 rounded border border-white/5">
                                    <GitBranch className="w-3 h-3 text-zinc-600" />
                                    <span>main</span> {/* Assuming main for now, needs DB field */}
                                </div>
                                <div className="flex items-center gap-1.5 text-zinc-400 font-mono bg-black/30 px-1.5 py-0.5 rounded border border-white/5" title={deployment.commitMessage || "No message"}>
                                    <GitCommit className="w-3 h-3 text-zinc-600" />
                                    <span>{deployment.commit.slice(0, 7)}</span>
                                    {deployment.commitMessage && (
                                        <span className="text-zinc-500 max-w-[200px] truncate hidden sm:inline-block border-l border-white/10 pl-1.5 ml-1">
                                            {deployment.commitMessage}
                                        </span>
                                    )}
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                {/* Right Section: Actions */}
                <div className="flex items-center gap-2 self-start sm:self-center">
                    {isSuccess && deployment.commit && (
                        <RollbackButton
                            projectId={projectId}
                            deploymentId={deployment.id}
                            commitHash={deployment.commit}
                            deploymentDate={deployment.createdAt}
                        />
                    )}

                    <Link href={`/project/${projectName}/deployments/${deployment.id}`}>
                        <Button variant="outline" size="sm" className="h-8 border-white/10 bg-white/5 hover:bg-white/10 text-xs">
                            <ExternalLink className="w-3 h-3 mr-2 text-muted-foreground" />
                            View Logs
                        </Button>
                    </Link>
                </div>
            </div>

            {/* Error Preview */}
            {(isError || isBuilding) && deployment.logs && (
                <div className="bg-black/40 border-t border-white/5 p-3">
                    <p className="text-[10px] font-mono text-white/50 mb-1 uppercase tracking-wider">Latest Log Output</p>
                    <pre className="text-xs font-mono text-zinc-400 whitespace-pre-wrap max-h-[100px] overflow-hidden line-clamp-3 opacity-80">
                        {deployment.logs.slice(-300)}
                    </pre>
                </div>
            )}
        </Card>
    );
}
