import { prisma } from '@/lib/db';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { ArrowLeft, Clock, GitCommit, CheckCircle, XCircle, Loader2 } from 'lucide-react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Badge } from '@/components/ui/badge';
import { WebSocketLogs } from '@/components/websocket-logs';
import { DeploymentStatusBadge } from '@/components/deployment-status-badge';

export const dynamic = 'force-dynamic';

export default async function DeploymentPage({ params }: { params: Promise<{ name: string; id: string }> }) {
    const { name, id } = await params;

    const deployment = await prisma.deployment.findUnique({
        where: { id }
    });

    if (!deployment) redirect(`/project/${name}`);

    const project = await prisma.project.findUnique({
        where: { id: deployment.projectId }
    });

    return (
        <div className="min-h-screen bg-transparent space-y-6">
            <div className="flex items-center justify-between">
                <div className="space-y-1">
                    <div className="flex items-center gap-2">
                        <Link href={`/project/${name}`} className="text-muted-foreground hover:text-white transition-colors">
                            <ArrowLeft className="w-5 h-5" />
                        </Link>
                        <h1 className="text-3xl font-bold tracking-tight">Deployment Details</h1>
                        <DeploymentStatusBadge initialStatus={deployment.status} deploymentId={deployment.id} />
                    </div>
                    <p className="text-muted-foreground font-mono text-xs pl-7">ID: {deployment.id}</p>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                <Card className="md:col-span-1 bg-white/5 border-white/10 h-fit">
                    <CardHeader>
                        <CardTitle className="text-lg">Summary</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="space-y-1">
                            <span className="text-xs text-muted-foreground uppercase tracking-wider">Project</span>
                            <p className="font-medium">{project?.name}</p>
                        </div>
                        <div className="space-y-1">
                            <span className="text-xs text-muted-foreground uppercase tracking-wider">Date</span>
                            <div className="flex items-center gap-2 text-sm">
                                <Clock className="w-4 h-4 text-muted-foreground" />
                                {deployment.createdAt.toLocaleString()}
                            </div>
                        </div>
                        {deployment.commit && (
                            <div className="space-y-1">
                                <span className="text-xs text-muted-foreground uppercase tracking-wider">Commit</span>
                                <div className="flex items-center gap-2 text-sm font-mono">
                                    <GitCommit className="w-4 h-4 text-muted-foreground" />
                                    {deployment.commit.slice(0, 7)}
                                </div>
                            </div>
                        )}
                    </CardContent>
                </Card>

                <Card className="md:col-span-3 bg-black border-white/10 flex flex-col min-h-[500px]">
                    <CardHeader className="border-b border-white/10 py-3">
                        <CardTitle className="text-sm font-mono text-muted-foreground">Build Logs</CardTitle>
                    </CardHeader>
                    <CardContent className="flex-1 p-4">
                        <WebSocketLogs
                            deploymentId={deployment.id}
                            initialLogs={deployment.logs || ''}
                            initialStatus={deployment.status}
                        />
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
