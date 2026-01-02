import { prisma } from '@/lib/db';
import { getProjectLogs, getProjectMetrics, restartProject, stopProject, deleteApp, getEnv, saveEnv, redeployApp, rotateWebhookSecret } from '../../actions';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { ArrowLeft, RefreshCw, Square, Trash2, Terminal, Activity, Server, Save, DownloadCloud, ExternalLink } from 'lucide-react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';

// Force dynamic for real-time status
export const dynamic = 'force-dynamic';

export default async function ProjectPage({ params }: { params: Promise<{ name: string }> }) {
    const { name } = await params;
    const project = await prisma.project.findFirst({ where: { name } });
    
    if (!project) redirect('/');

    // Parallel data fetch
    const [metrics, logs, envContent, deployments] = await Promise.all([
        getProjectMetrics(name),
        getProjectLogs(name),
        getEnv(name),
        prisma.deployment.findMany({
            where: { projectId: project.id },
            orderBy: { createdAt: 'desc' },
            take: 10
        })
    ]);

    const formatBytes = (bytes: number) => {
        if (bytes === 0) return '0 B';
        const k = 1024;
        const result = bytes / (k * k);
        return `${result.toFixed(1)} MB`;
    };

    return (
        <div className="min-h-screen bg-transparent space-y-6">
            <div className="flex items-center justify-between">
                <div className="space-y-1">
                    <div className="flex items-center gap-2">
                        <Link href="/" className="text-muted-foreground hover:text-white transition-colors">
                            <ArrowLeft className="w-5 h-5" />
                        </Link>
                        <h1 className="text-3xl font-bold tracking-tight">{project.name}</h1>
                        <Badge variant="outline" className={`ml-2 uppercase text-[10px] tracking-wider ${project.status === 'running' ? 'text-green-400 bg-green-400/10' : 'text-gray-400'}`}>
                            {project.status}
                        </Badge>
                    </div>
                     <p className="text-muted-foreground font-mono text-xs pl-7">{project.repoUrl}</p>
                </div>
                <div className="flex gap-2">
                     <form action={async () => { 'use server'; await redeployApp(project.id, name); }}>
                        <Button size="sm" variant="outline" className="border-white/10 hover:bg-white/10 text-blue-400 hover:text-blue-300">
                            <DownloadCloud className="w-4 h-4 mr-2" />
                            Redeploy
                        </Button>
                     </form>
                     <form action={async () => { 'use server'; await restartProject(name); }}>
                        <Button size="sm" variant="outline" className="border-white/10 hover:bg-white/10">
                            <RefreshCw className="w-4 h-4 mr-2" />
                            Restart
                        </Button>
                     </form>
                     <form action={async () => { 'use server'; await stopProject(name); }}>
                        <Button size="sm" variant="outline" className="border-white/10 hover:bg-white/10 hover:text-red-400">
                            <Square className="w-4 h-4 mr-2 fill-current" />
                            Stop
                        </Button>
                     </form>
                </div>
            </div>

            <Tabs defaultValue="overview" className="space-y-4">
                <TabsList className="bg-white/5 border border-white/10">
                    <TabsTrigger value="overview">Overview</TabsTrigger>
                    <TabsTrigger value="deployments">Deployments</TabsTrigger>
                    <TabsTrigger value="logs">Runtime Logs</TabsTrigger>
                    <TabsTrigger value="settings">Settings</TabsTrigger>
                </TabsList>

                <TabsContent value="overview" className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <Card className="bg-white/5 border-white/10">
                            <CardHeader className="pb-2">
                                <CardTitle className="text-sm font-medium text-muted-foreground uppercase">Memory Usage</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <div className="text-2xl font-bold text-white flex items-center gap-2">
                                    <Server className="w-5 h-5 opacity-50" />
                                    {metrics ? formatBytes(metrics.memory) : '0 MB'}
                                </div>
                            </CardContent>
                        </Card>
                         <Card className="bg-white/5 border-white/10">
                            <CardHeader className="pb-2">
                                <CardTitle className="text-sm font-medium text-muted-foreground uppercase">CPU Usage</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <div className="text-2xl font-bold text-white flex items-center gap-2">
                                    <Activity className="w-5 h-5 opacity-50" />
                                    {metrics ? `${metrics.cpu}%` : '0%'}
                                </div>
                            </CardContent>
                        </Card>
                         <Card className="bg-white/5 border-white/10">
                            <CardHeader className="pb-2">
                                <CardTitle className="text-sm font-medium text-muted-foreground uppercase">Uptime</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <div className="text-2xl font-bold text-white font-mono">
                                    {metrics ? (metrics.uptime / 1000 / 60 / 60).toFixed(1) + 'h' : '0h'}
                                </div>
                            </CardContent>
                        </Card>
                    </div>
                </TabsContent>

                <TabsContent value="deployments">
                     <div className="space-y-4">
                        {deployments.map((deploy) => (
                            <Card key={deploy.id} className="bg-white/5 border-white/10 overflow-hidden">
                                <div className="p-4 flex items-center justify-between">
                                    <div className="flex items-center gap-4">
                                        <div className={`w-2.5 h-2.5 rounded-full ${
                                            deploy.status === 'success' || deploy.status === 'ready' ? 'bg-green-500' : 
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
                            <div className="bg-black p-4 rounded-lg font-mono text-xs text-white/80 h-[400px] overflow-auto whitespace-pre-wrap">
                                {logs || "No logs available."}
                            </div>
                        </CardContent>
                    </Card>
                </TabsContent>

                <TabsContent value="settings" className="space-y-4">
                    <Card className="bg-white/5 border-white/10">
                         <CardHeader>
                            <CardTitle>Environment Variables</CardTitle>
                            <CardDescription>.env configuration</CardDescription>
                        </CardHeader>
                        <CardContent>
                             <form action={async (formData) => {
                                'use server';
                                await saveEnv(name, formData.get('content') as string);
                             }} className="space-y-4">
                                <textarea 
                                    name="content" 
                                    defaultValue={envContent}
                                    className="w-full h-48 bg-black/50 border border-white/10 rounded-xl p-4 font-mono text-sm focus:outline-none focus:border-white/20 text-white resize-y"
                                    spellCheck={false}
                                />
                                <Button type="submit" size="sm" className="bg-white text-black hover:bg-white/90">
                                    <Save className="w-4 h-4 mr-2" />
                                    Save .env & Restart
                                </Button>
                            </form>
                        </CardContent>
                    </Card>

                    <Card className="bg-white/5 border-white/10">
                        <CardHeader>
                            <CardTitle>Continuous Deployment</CardTitle>
                            <CardDescription>Trigger deployments via git push or manual request.</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                             <div className="space-y-2">
                                <label className="text-xs uppercase text-muted-foreground font-semibold tracking-wider">Webhook URL</label>
                                <div className="flex gap-2">
                                    <Input 
                                        readOnly 
                                        value={`https://YOUR_DOMAIN/api/webhooks/deploy`} 
                                        className="bg-black/50 border-white/10 font-mono text-xs" 
                                    />
                                    <Button size="sm" variant="outline" className="border-white/10">Copy</Button>
                                </div>
                            </div>
                             <div className="space-y-2">
                                <label className="text-xs uppercase text-muted-foreground font-semibold tracking-wider">Webhook Secret</label>
                                <div className="flex gap-2">
                                    <Input 
                                        readOnly 
                                        type="password"
                                        value={project.webhookSecret} 
                                        className="bg-black/50 border-white/10 font-mono text-xs" 
                                    />
                                    <Button size="sm" variant="outline" className="border-white/10">Reveal</Button>
                                    <form action={async () => {
                                        'use server';
                                        await rotateWebhookSecret(name);
                                    }}>
                                        <Button size="sm" variant="outline" className="border-white/10">Rotate</Button>
                                    </form>
                                </div>
                                <p className="text-xs text-muted-foreground">
                                    Add this URL and Secret to your GitHub Repository Settings -&gt; Webhooks.
                                </p>
                            </div>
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
                                <form action={async () => {
                                    'use server';
                                    await deleteApp(project.id, name);
                                }}>
                                     <Button variant="destructive" size="sm">
                                        <Trash2 className="w-4 h-4 mr-2" />
                                        Delete Project
                                    </Button>
                                </form>
                            </div>
                        </CardContent>
                    </Card>
                </TabsContent>
            </Tabs>
        </div>
    );
}
