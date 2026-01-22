
"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Server, Activity, Cpu } from "lucide-react";
import { useQuery } from "@tanstack/react-query";

interface Stats {
  projects: {
    total: number;
    running: number;
  };
  system: {
    cpuLoad: number;
    memoryUsed: number;
    memoryTotal: number;
  };
}

export function DashboardStats() {
  const { data: stats, isLoading } = useQuery<Stats>({
      queryKey: ['system-stats'],
      queryFn: async () => {
         const res = await fetch('/auto-dp-admin/api/system/stats');
         if (!res.ok) throw new Error('Failed to fetch stats');
         return res.json();
      },
      refetchInterval: 3000,
  });

  const formatBytes = (bytes: number) => {
      if (bytes === 0) return '0 GB';
      const k = 1024;
      const result = bytes / (k * k * k); // GB
      return `${result.toFixed(1)} GB`;
  };

  if (isLoading || !stats) {
      // Skeleton loader state
      return (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {[1, 2, 3].map((i) => (
                <Card key={i} className="bg-white/5 border-white/20 backdrop-blur-md h-32 animate-pulse" />
            ))}
        </div>
      );
  }

  return (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
           <Card className="bg-white/5 border-white/20 backdrop-blur-md h-full flex flex-col justify-between cursor-default">
               <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                   <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-widest">Total Projects</CardTitle>
                   <Server className="h-4 w-4 text-white opacity-70" />
               </CardHeader>
               <CardContent>
                   <div className="text-4xl font-light text-white tracking-tighter">{stats.projects.total}</div>
               </CardContent>
           </Card>
           
           <Card className="bg-white/5 border-white/20 backdrop-blur-md h-full flex flex-col justify-between cursor-default">
               <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                   <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-widest">Active / Running</CardTitle>
                   <Activity className="h-4 w-4 text-white opacity-70" />
               </CardHeader>
               <CardContent>
                   <div className="text-4xl font-light text-white tracking-tighter">{stats.projects.running}</div>
                   <div className="flex items-center gap-2 mt-2">
                       <div className="h-1.5 w-1.5 rounded-full bg-green-500" />
                       <span className="text-xs text-muted-foreground font-mono">SYSTEM HEALTHY</span>
                   </div>
               </CardContent>
           </Card>

            <Card className="bg-white/5 border-white/20 backdrop-blur-md h-full flex flex-col justify-between cursor-default">
               <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                   <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-widest">System Load</CardTitle>
                   <Cpu className="h-4 w-4 text-white opacity-70" />
               </CardHeader>
               <CardContent>
                   <div className="text-4xl font-light text-white tracking-tighter">{stats.system.cpuLoad}%</div>
                    <div className="flex flex-col gap-1 mt-2">
                         <span className="text-xs text-muted-foreground font-mono">
                            Mem: {formatBytes(stats.system.memoryUsed)} / {formatBytes(stats.system.memoryTotal)}
                         </span>
                         <div className="w-full h-1 bg-white/10 rounded-full overflow-hidden">
                             <div 
                                className="h-full bg-blue-500 transition-all duration-500" 
                                style={{ width: `${(stats.system.memoryUsed / stats.system.memoryTotal) * 100}%` }}
                             />
                         </div>
                    </div>
               </CardContent>
           </Card>
      </div>
  );
}
