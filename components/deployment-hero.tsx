"use client";

import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ExternalLink, GitBranch, GitCommit, CheckCircle, XCircle, Clock, Loader2 } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { RollbackButton } from "@/components/rollback-button";

interface DeploymentHeroProps {
    deployment: any; // Using any for simplicity in rapid dev, ideally typed
    projectName: string;
    domain?: string;
}

export function DeploymentHero({ deployment, projectName, domain }: DeploymentHeroProps) {
    if (!deployment) {
        return (
            <Card className="bg-white/5 border-white/10 border-dashed">
                <CardContent className="flex flex-col items-center justify-center p-12 text-muted-foreground">
                    <p>No deployments yet.</p>
                </CardContent>
            </Card>
        );
    }

    const isSuccess = deployment.status === 'success' || deployment.status === 'ready';
    const isError = deployment.status === 'failed' || deployment.status === 'error';
    const isBuilding = deployment.status === 'building' || deployment.status === 'deploying';

    return (
        <Card className="bg-black border-white/10 overflow-hidden relative group">
            <CardContent className="p-0 flex flex-col md:flex-row">
                {/* Visual Preview / Placeholder area */}
                {/* Visual Preview / Placeholder area */}
                <div className="md:w-1/2 min-h-[220px] bg-white/5 border-b md:border-b-0 md:border-r border-white/10 flex items-center justify-center relative group-hover:bg-white/10 transition-colors">
                    {domain ? (
                        <div className="relative w-full h-full overflow-hidden">
                            {/* Screenshot Image */}
                            <img
                                src={deployment.previewUrl || `https://s0.wp.com/mshots/v1/${encodeURIComponent(`https://${domain}?_deploy=${deployment.id}`)}?w=800&h=600`}
                                alt={`Preview of ${domain}`}
                                className="w-full h-full object-cover opacity-80 group-hover:opacity-100 transition-opacity duration-500"
                                onError={(e) => {
                                    // Fallback if local image fails
                                    const img = e.target as HTMLImageElement;
                                    if (!img.src.includes('s0.wp.com')) {
                                        img.src = `https://s0.wp.com/mshots/v1/${encodeURIComponent(`https://${domain}?_deploy=${deployment.id}`)}?w=800&h=600`;
                                    }
                                }}
                            />
                            {/* Overlay gradient */}
                            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />

                        </div>
                    ) : (
                        <div className="text-center space-y-2 p-6">
                            <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-white/10 text-white/50 font-bold mb-2">
                                {projectName.charAt(0).toUpperCase()}
                            </div>
                            <p className="text-sm font-medium text-white/50">No public domain</p>
                        </div>
                    )}

                    {/* Live indicator */}
                    <div className="absolute top-4 right-4 z-10">
                        <Badge variant="secondary" className="bg-black/50 backdrop-blur border-white/10 text-white/80 font-mono text-xs shadow-sm">
                            <div className={`w-1.5 h-1.5 rounded-full mr-2 ${isSuccess ? 'bg-green-500 animate-pulse' : 'bg-gray-500'}`} />
                            LIVE
                        </Badge>
                    </div>
                </div>

                {/* Details Area */}
                <div className="md:w-1/2 p-6 flex flex-col justify-between">
                    <div>
                        <h3 className="text-lg font-medium tracking-tight mb-4">Deployment</h3>

                        <div className="space-y-4">
                            {/* Domain */}
                            <div className="space-y-1">
                                <p className="text-xs uppercase text-muted-foreground font-semibold tracking-wider">Domains</p>
                                <div className="flex items-center gap-2">
                                    {domain ? (
                                        <Link href={`https://${domain}`} target="_blank" className="font-mono text-sm hover:underline hover:text-white transition-colors flex items-center gap-1.5">
                                            {domain}
                                            <ExternalLink className="w-3 h-3 opacity-50" />
                                        </Link>
                                    ) : (
                                        <span className="text-sm text-muted-foreground italic">No domain configured</span>
                                    )}
                                </div>
                            </div>

                            {/* Status */}
                            <div className="space-y-1">
                                <p className="text-xs uppercase text-muted-foreground font-semibold tracking-wider">Status</p>
                                <div className="flex items-center gap-2">
                                    {isSuccess && <CheckCircle className="w-4 h-4 text-green-500" />}
                                    {isError && <XCircle className="w-4 h-4 text-red-500" />}
                                    {isBuilding && <Loader2 className="w-4 h-4 text-blue-500 animate-spin" />}

                                    <span className={cn(
                                        "font-medium bg-transparent",
                                        isSuccess ? "text-green-500" : isError ? "text-red-500" : "text-blue-500"
                                    )}>
                                        {isBuilding ? 'Building' : isSuccess ? 'Ready' : 'Error'}
                                    </span>
                                    <span className="text-xs text-muted-foreground ml-1">
                                        ({new Date(deployment.createdAt).toLocaleDateString()})
                                    </span>
                                </div>
                            </div>

                            {/* Source */}
                            <div className="space-y-1">
                                <p className="text-xs uppercase text-muted-foreground font-semibold tracking-wider">Source</p>
                                <div className="flex items-center gap-2 text-sm">
                                    <GitBranch className="w-3.5 h-3.5 text-muted-foreground" />
                                    <span className="font-mono">{deployment.branch || 'main'}</span>
                                    {deployment.commit && (
                                        <>
                                            <span className="text-muted-foreground mx-1">•</span>
                                            <GitCommit className="w-3.5 h-3.5 text-muted-foreground" />
                                            <span className="font-mono text-muted-foreground">{deployment.commit.slice(0, 7)}</span>
                                        </>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="mt-6 pt-6 border-t border-white/10 flex items-center justify-between">
                        <div className="text-xs text-muted-foreground">
                            Deployed to <strong>Production</strong>
                        </div>
                        <div className="flex gap-2">
                            {isSuccess && deployment.commit && (
                                <RollbackButton
                                    projectId={deployment.projectId}
                                    deploymentId={deployment.id}
                                    commitHash={deployment.commit}
                                    deploymentDate={deployment.createdAt}
                                />
                            )}
                            <Button variant="outline" size="sm" className="h-8 text-xs border-white/10 bg-white/5 hover:bg-white/10">
                                Visit Deployment
                            </Button>
                        </div>
                    </div>
                </div>
            </CardContent>
        </Card>
    );
}
