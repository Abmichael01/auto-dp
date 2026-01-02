// 'use client'; removed to allow server component data fetching

import Link from "next/link";
// We need to fetch data in a server component way, but we are marking this file 'use client' for charts?
// Actually, it's better to keep page.tsx server and import client charts.
// Let's revert to server component and import a client Chart component.

import { prisma } from "@/lib/db";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Plus, Terminal, Globe, RefreshCw, Trash2, Activity, Cpu, Server } from "lucide-react";
import { deleteApp, redeployApp } from "./actions";
import { ShinyButton } from "@/components/shiny-button";
import { cn } from "@/lib/utils";

// Separate Client Component for Charts to keep page server-side
import { ActivityChart } from "@/components/activity-chart";

// Force dynamic
export const dynamic = 'force-dynamic';

export default async function Home() {
  const projects = await prisma.project.findMany({
    orderBy: { createdAt: 'desc' }
  });

  const runningCount = projects.filter(p => p.status === 'running').length;
  const totalCount = projects.length;

  return (
    <div className="font-sans space-y-8">
      <div className="flex items-center justify-between">
        <div>
           <h2 className="text-3xl font-bold tracking-tight">Overview</h2>
           <p className="text-muted-foreground">System status and deployed applications.</p>
        </div>
        <Link href="/deploy">
             <ShinyButton className="rounded-full">
                <Plus className="w-4 h-4 mr-2" />
                New Project
             </ShinyButton>
        </Link>
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
           <Card className="bg-white/5 border-white/20 backdrop-blur-md h-full flex flex-col justify-between cursor-default">
               <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                   <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-widest">Total Projects</CardTitle>
                   <Server className="h-4 w-4 text-white opacity-70" />
               </CardHeader>
               <CardContent>
                   <div className="text-4xl font-light text-white tracking-tighter">{totalCount}</div>
               </CardContent>
           </Card>
           
           <Card className="bg-white/5 border-white/20 backdrop-blur-md h-full flex flex-col justify-between cursor-default">
               <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                   <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-widest">Active / Running</CardTitle>
                   <Activity className="h-4 w-4 text-white opacity-70" />
               </CardHeader>
               <CardContent>
                   <div className="text-4xl font-light text-white tracking-tighter">{runningCount}</div>
                   <div className="flex items-center gap-2 mt-2">
                       <div className="h-1.5 w-1.5 rounded-full bg-green-500" />
                       <span className="text-xs text-muted-foreground font-mono">SYSTEM HEALTHY</span>
                   </div>
               </CardContent>
           </Card>

            <Card className="bg-white/5 border-white/20 backdrop-blur-md h-full flex flex-col justify-between cursor-default">
               <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                   <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-widest">Network Usage</CardTitle>
                   <Globe className="h-4 w-4 text-white opacity-70" />
               </CardHeader>
               <CardContent>
                   <div className="text-4xl font-light text-white tracking-tighter">1.2<span className="text-lg opacity-50 ml-1">GB</span></div>
                    <p className="text-xs text-muted-foreground mt-2 font-mono">↑ 45MB/s ↓ 12MB/s</p>
               </CardContent>
           </Card>
      </div>
      
      <div className="space-y-4">
          <h1 className="text-xl font-semibold tracking-tight px-1">Deployments</h1>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {projects.map((project) => (
                <Card key={project.id} className="group border-white/20 bg-white/5 hover:bg-white/10 hover:border-white/30 transition-all duration-300 overflow-hidden relative shadow-lg">
                   <div className={cn(
                        "absolute left-0 top-0 bottom-0 w-1",
                        project.status === 'running' ? 'bg-green-500' : 
                        project.status === 'error' ? 'bg-red-500' : 'bg-blue-500'
                    )} />
                    
                  <CardHeader className="pb-3 pl-6">
                    <div className="flex justify-between items-start">
                        <div>
                            <CardTitle className="text-lg font-medium tracking-tight flex items-center gap-2">
                                {project.name}
                            </CardTitle>
                            <CardDescription className="font-mono text-xs opacity-50 mt-1 truncate max-w-[150px]" title={project.repoUrl}>
                                {project.repoUrl}
                            </CardDescription>
                        </div>
                        <Badge variant="outline" className={cn(
                            "uppercase text-[10px] tracking-wider border-white/10",
                            project.preset === 'django' ? 'text-green-400 bg-green-400/10' :
                            project.preset === 'nextjs' ? 'text-blue-400 bg-blue-400/10' :
                            'text-gray-400 bg-gray-400/10'
                        )}>
                            {project.preset}
                        </Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="pl-6">
                    <div className="flex items-center justify-between text-sm mb-4">
                        <div className="flex items-center gap-2 text-muted-foreground">
                             <Globe className="w-3 h-3" />
                             <span className="text-xs">{project.port}</span>
                        </div>
                         <div className={cn(
                             "w-2 h-2 rounded-full",
                             project.status === 'running' ? 'bg-green-500' : 'bg-gray-500'
                         )} />
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                         <Link href={`/env/${project.name}`} className="w-full">
                            <Button variant="outline" size="sm" className="w-full h-8 text-xs bg-transparent border-white/10 hover:bg-white/10">
                                <Terminal className="w-3 h-3 mr-2" />
                                Env
                            </Button>
                        </Link>
                         <form action={async () => {
                             'use server';
                             await redeployApp(project.id, project.name);
                         }}>
                             <Button size="sm" variant="outline" className="w-full h-8 text-xs bg-transparent border-white/10 hover:bg-white/10 group-hover:border-white/20">
                                <RefreshCw className="w-3 h-3 mr-2" />
                                Redeploy
                             </Button>
                         </form>
                    </div>
                  </CardContent>
                </Card>
              ))}
          </div>
      </div>
    </div>
  );
}
