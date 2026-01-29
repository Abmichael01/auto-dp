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
import { DeploymentHero } from '@/components/deployment-hero';
import { RecentActivity } from '@/components/recent-activity';
import { RollbackButton } from '@/components/rollback-button';
import { DeploymentListItem } from '@/components/deployment-list-item';
import { RoutingSettings } from '@/components/routing-settings';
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
    // Safe parallel data fetch
    const logsPromise = getProjectLogs(name).catch(() => "");
    const envPromise = getEnv(name).catch(() => "");
    const deploymentsPromise = prisma.deployment.findMany({
        where: { projectId: project.id },
        orderBy: { createdAt: 'desc' },
        take: 10
    }).catch(() => []);
    const nginxPromise = getNginxConfig(name).catch(() => "");
    const gitInfoPromise = getProjectGitInfo(name).catch(() => ({ branch: 'unknown', commit: 'unknown' }));

    const [logs, envContent, deployments, nginxConfig, gitInfo] = await Promise.all([
        logsPromise,
        envPromise,
        deploymentsPromise,
        nginxPromise,
        gitInfoPromise
    ]);

    const formatBytes = (bytes: number) => {
        if (bytes === 0) return '0 B';
        const k = 1024;
        const result = bytes / (k * k);
        return `${result.toFixed(1)} MB`;
    };


    const searchParams = await props.searchParams;
    const activeTab = searchParams?.tab as string || 'overview';

    return (
        <div className="min-h-screen bg-transparent space-y-6">
            <div className="flex flex-col gap-6">
                <div className="space-y-1">
                    <div className="flex items-center gap-3">
                        <Link href="/">
                            <Button variant="outline" size="icon" className="rounded-full w-8 h-8 border-white/10 bg-white/5 hover:bg-white/10 shrink-0">
                                <ArrowLeft className="w-4 h-4" />
                            </Button>
                        </Link>
                        <h1 className="text-3xl font-bold tracking-tight break-all">{project.name}</h1>
                        <ErrorBoundary>
                            <ProjectStatusBadge initialStatus={project.status} projectId={project.id} />
                        </ErrorBoundary>
                    </div>
                    {/* Breadcrumbs style path */}
                    <p className="text-muted-foreground font-mono text-sm pl-0 md:pl-11 flex items-center gap-2 break-all">
                        <span>{project.repoUrl}</span>
                    </p>
                </div>

                <div className="flex flex-wrap gap-3">
                    {project.domain && (
                        <Link href={`https://${project.domain}`} target="_blank">
                            <Button variant="default" className="bg-white text-black hover:bg-white/90 font-medium h-9">
                                Visit
                                <ExternalLink className="w-4 h-4 ml-2" />
                            </Button>
                        </Link>
                    )}
                    <Link href={project.repoUrl} target="_blank">
                        <Button variant="outline" className="border-white/10 bg-white/5 hover:bg-white/10 h-9">
                            Git Repository
                            <ExternalLink className="w-4 h-4 ml-2 opacity-50" />
                        </Button>
                    </Link>

                    <div className="w-px h-9 bg-white/10 mx-1 hidden md:block"></div>

                    <ErrorBoundary>
                        <ProjectActions projectId={project.id} projectName={name} />
                    </ErrorBoundary>
                </div>
            </div>

            <ErrorBoundary>
                <ProjectTabs defaultValue={activeTab} className="space-y-6">
                    <TabsList className="w-full justify-start rounded-none border-b border-white/10 bg-transparent p-0 h-auto">
                        <TabsTrigger
                            value="overview"
                            className="relative rounded-none border-b-2 border-transparent bg-transparent px-4 pb-3 pt-2 font-medium text-muted-foreground shadow-none transition-none data-[state=active]:border-white data-[state=active]:text-white data-[state=active]:shadow-none"
                        >
                            Overview
                        </TabsTrigger>
                        <TabsTrigger
                            value="deployments"
                            className="relative rounded-none border-b-2 border-transparent bg-transparent px-4 pb-3 pt-2 font-medium text-muted-foreground shadow-none transition-none data-[state=active]:border-white data-[state=active]:text-white data-[state=active]:shadow-none"
                        >
                            Deployments
                        </TabsTrigger>
                        <TabsTrigger
                            value="logs"
                            className="relative rounded-none border-b-2 border-transparent bg-transparent px-4 pb-3 pt-2 font-medium text-muted-foreground shadow-none transition-none data-[state=active]:border-white data-[state=active]:text-white data-[state=active]:shadow-none"
                        >
                            Runtime Logs
                        </TabsTrigger>
                        <TabsTrigger
                            value="settings"
                            className="relative rounded-none border-b-2 border-transparent bg-transparent px-4 pb-3 pt-2 font-medium text-muted-foreground shadow-none transition-none data-[state=active]:border-white data-[state=active]:text-white data-[state=active]:shadow-none"
                        >
                            Settings
                        </TabsTrigger>
                    </TabsList>

                    <TabsContent value="overview" className="space-y-4">
                        <ErrorBoundary>
                            <DeploymentHero
                                deployment={deployments[0]}
                                projectName={name}
                                domain={project.domain || undefined}
                            />
                        </ErrorBoundary>

                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                            <div className="lg:col-span-2">
                                <ErrorBoundary>
                                    <RecentActivity deployments={deployments.slice(0, 5)} projectName={name} />
                                </ErrorBoundary>
                            </div>
                            <div>
                                <ErrorBoundary>
                                    <LiveMetrics projectName={name} port={project.port} />
                                </ErrorBoundary>
                            </div>
                        </div>
                    </TabsContent>

                    <TabsContent value="deployments">
                        <div className="space-y-4">
                            {deployments.map((deploy: any) => (
                                <DeploymentListItem
                                    key={deploy.id}
                                    deployment={deploy}
                                    projectName={name}
                                    projectId={project.id}
                                />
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
                                <RoutingSettings
                                    projectId={project.id}
                                    projectName={name}
                                    initialDomain={project.domain || undefined}
                                />
                                <div className="border-t border-white/10 pt-6">
                                    <SslManager projectName={name} />
                                </div>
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
            </ErrorBoundary >
        </div >
    );
}
