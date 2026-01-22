import { prisma } from '@/lib/db';
import { getProjectLogs, getProjectMetrics, getProjectGitInfo, restartProject, stopProject, getEnv, saveEnv, redeployApp, rotateWebhookSecret, getNginxConfig, saveNginxConfig } from '@/app/actions';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { ArrowLeft, RefreshCw, Square, Terminal, Activity, Server, Save, DownloadCloud, ExternalLink, GitBranch, GitCommit } from 'lucide-react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Badge } from '@/components/ui/badge';
import { ProjectTabs } from '@/components/project-tabs';
import { TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { DeleteProjectDialog } from '@/components/delete-project-dialog';
import { Input } from '@/components/ui/input';

import { LiveMetrics } from '@/components/live-metrics';
import { RuntimeLogs } from '@/components/runtime-logs';
import { ProjectActions } from '@/components/project-actions';
import { WebhookSettings } from '@/components/webhook-settings';
import { EnvEditor } from '@/components/env-editor';
import { NginxEditor } from '@/components/nginx-editor';
import { SslManager } from '@/components/ssl-manager';
import { ProjectStatusBadge } from '@/components/project-status-badge';
import { ErrorBoundary } from '@/components/error-boundary';
// Force dynamic for real-time status
export const dynamic = 'force-dynamic';

interface PageProps {
    params: Promise<{ name: string }>;
    searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

export default async function ProjectPage(props: PageProps) {
    const { name } = await props.params;
    const project = await prisma.project.findFirst({ where: { name } });

    if (!project) redirect('/');

    // Parallel data fetch
    const [logs, envContent, deployments, nginxConfig] = await Promise.all([
        getProjectLogs(name),
        getEnv(name),
        prisma.deployment.findMany({
            where: { projectId: project.id },
            orderBy: { createdAt: 'desc' },
            take: 10
        }),
        getNginxConfig(name)
    ]);

    const formatBytes = (bytes: number) => {
        if (bytes === 0) return '0 B';
        const k = 1024;
        const result = bytes / (k * k);
        return `${result.toFixed(1)} MB`;
    };

    const gitInfo = await getProjectGitInfo(name);

    const searchParams = await props.searchParams;
    const activeTab = searchParams?.tab as string || 'overview';

    return (
        <div className="min-h-screen bg-transparent space-y-6">
            <div className="flex items-center justify-between">
                <div className="space-y-1">
                    <div className="flex items-center gap-2">
                        <Link href="/">
                            <Button variant="outline" size="icon" className="rounded-full w-8 h-8 border-white/10 bg-white/5 hover:bg-white/10">
                                <ArrowLeft className="w-4 h-4" />
                            </Button>
                        </Link>
                        <h1 className="text-3xl font-bold tracking-tight">{project.name}</h1>
                        <ErrorBoundary>
                            <ProjectStatusBadge initialStatus={project.status} projectId={project.id} />
                        </ErrorBoundary>
                    </div>
                    <p className="text-muted-foreground font-mono text-xs pl-12">{project.repoUrl}</p>
                </div>
                <div className="flex gap-2">
                    <ErrorBoundary>
                        <ProjectActions projectId={project.id} projectName={name} />
                    </ErrorBoundary>
                </div>
            </div>

            <ErrorBoundary>
                <ProjectTabs defaultValue={activeTab} className="space-y-4">
                    <TabsList className="bg-white/5 border border-white/10">
                        <TabsTrigger value="overview">Overview</TabsTrigger>
                        <TabsTrigger value="deployments">Deployments</TabsTrigger>
                        <TabsTrigger value="logs">Runtime Logs</TabsTrigger>
                        <TabsTrigger value="settings">Settings</TabsTrigger>
                    </TabsList>

                    <TabsContent value="overview" className="space-y-4">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <Card className="bg-white/5 border-white/10">
                                <CardHeader className="pb-2">
                                    <CardTitle className="text-sm font-medium text-muted-foreground uppercase">Git Information</CardTitle>
                                </CardHeader>
                                <CardContent className="space-y-2">
                                    <div className="flex items-center gap-2 text-sm text-white">
                                        <GitBranch className="w-4 h-4 text-muted-foreground" />
                                        <span className="font-mono">{gitInfo.branch}</span>
                                    </div>
                                    <div className="flex items-center gap-2 text-sm text-white">
                                        <GitCommit className="w-4 h-4 text-muted-foreground" />
                                        <span className="font-mono truncate">{gitInfo.commit}</span>
                                    </div>
                                </CardContent>
                            </Card>
                        </div>
                        <ErrorBoundary>
                            <LiveMetrics projectName={name} />
                        </ErrorBoundary>
                    </TabsContent>

                    <TabsContent value="deployments">
                        <div className="space-y-4">
                            {deployments.map((deploy: any) => (
                                <Card key={deploy.id} className="bg-white/5 border-white/10 overflow-hidden">
                                    <div className="p-4 flex items-center justify-between">
                                        <div className="flex items-center gap-4">
                                            <div className={`w-2.5 h-2.5 rounded-full ${deploy.status === 'success' || deploy.status === 'ready' ? 'bg-green-500' :
                                                deploy.status === 'failed' ? 'bg-red-500' : 'bg-yellow-500 animate-pulse'
                                                }`} />
                                            <div>
                                                <p className="font-medium text-sm flex items-center gap-2">
                                                    {deploy.status === 'building' ? 'Building...' : `Deployment ${deploy.id.slice(0, 7)}`}
                                                    {deploy.status === 'failed' && <span className="text-red-400 text-xs bg-red-400/10 px-2 py-0.5 rounded">Failed</span>}
                                                </p>
                                                <p className="text-xs text-muted-foreground">
                                                    {deploy.createdAt.toLocaleString()}
                                                </p>
                                            </div>
                                        </div>
                                        <Link href={`/project/${name}/deployments/${deploy.id}`}>
                                            <Button variant="outline" size="sm" className="h-8 border-white/10 hover:bg-white/10">
                                                <ExternalLink className="w-3 h-3 mr-2 text-muted-foreground" />
                                                View Details
                                            </Button>
                                        </Link>
                                    </div>
                                    {(deploy.status === 'failed' || deploy.status === 'building') && deploy.logs && (
                                        <div className="bg-black/50 border-t border-white/5 p-4">
                                            <pre className="text-xs font-mono text-white/70 whitespace-pre-wrap max-h-[200px] overflow-auto">
                                                {deploy.logs}
                                            </pre>
                                        </div>
                                    )}
                                </Card>
                            ))}
                            {deployments.length === 0 && (
                                <div className="text-center py-12 text-muted-foreground">No recent deployments found.</div>
                            )}
                        </div>
                    </TabsContent>

                    <TabsContent value="logs">
                        <Card className="bg-black border-white/10">
                            <CardContent className="p-0">
                                <ErrorBoundary>
                                    <RuntimeLogs projectName={name} />
                                </ErrorBoundary>
                            </CardContent>
                        </Card>
                    </TabsContent>

                    <TabsContent value="settings" className="space-y-4">
                        <Card className="bg-white/5 border-white/10">
                            <CardHeader>
                                <CardTitle>Environment Variables</CardTitle>
                                <CardDescription>Manage your application secrets and configuration.</CardDescription>
                            </CardHeader>
                            <CardContent>
                                <EnvEditor projectName={name} initialEnv={envContent} />
                            </CardContent>
                        </Card>

                        <Card className="bg-white/5 border-white/10">
                            <CardHeader>
                                <CardTitle>Nginx Configuration</CardTitle>
                                <CardDescription>
                                    Manually edit the Nginx server block.
                                    <span className="text-yellow-400 block mt-1 text-xs">⚠️ Warning: Invalid configuration will be rejected. System will attempt to auto-recover.</span>
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-6">
                                <SslManager projectName={name} />
                                <div className="border-t border-white/10 pt-6">
                                    <h4 className="text-sm font-medium mb-4">Manual Config</h4>
                                    <NginxEditor projectName={name} initialConfig={nginxConfig} />
                                </div>
                            </CardContent>
                        </Card>

                        <Card className="bg-white/5 border-white/10">
                            <CardHeader>
                                <CardTitle>Continuous Deployment</CardTitle>
                                <CardDescription>Trigger deployments via git push or manual request.</CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <WebhookSettings projectName={name} initialSecret={project.webhookSecret} />
                            </CardContent>
                        </Card>

                        <Card className="border-red-500/20 bg-red-500/5">
                            <CardHeader>
                                <CardTitle className="text-red-500">Danger Zone</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <div className="flex items-center justify-between">
                                    <p className="text-sm text-red-500/80">
                                        Permanently delete this project and all its data.
                                    </p>
                                    <DeleteProjectDialog
                                        projectId={project.id}
                                        projectName={name}
                                        variant="button"
                                        size="sm"
                                    />
                                </div>
                            </CardContent>
                        </Card>
                    </TabsContent>
                </ProjectTabs>
            </ErrorBoundary>
        </div>
    );
}
