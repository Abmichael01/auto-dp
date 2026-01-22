
'use client';

import { Activity, Server, Clock } from "lucide-react";
import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";

interface Metrics {
  cpu: number;
  memory: number; // in bytes
  uptime: number; // ms
  status: string;
}

export function LiveMetrics({ projectName }: { projectName: string }) {
  const [metrics, setMetrics] = useState<Metrics | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    // Initial fetch
    const fetchMetrics = async () => {
      try {
        const res = await fetch(`/auto-dp-admin/api/projects/${projectName}/metrics`);
        if (!res.ok) throw new Error();
        const data = await res.json();
        setMetrics(data);
        setError(false);
      } catch {
        setError(true);
      }
    };

    fetchMetrics();
    // Poll every 2 seconds
    const interval = setInterval(fetchMetrics, 2000);
    return () => clearInterval(interval);
  }, [projectName]);

  const formatBytes = (bytes: number) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const result = bytes / (k * k);
    return `${result.toFixed(1)} MB`;
  };

  const formatUptime = (ms: number) => {
      // If ms is 0, it means it just started or is stopped
      if (!ms) return '0h';
      const hours = ms / 1000 / 60 / 60;
      return `${hours.toFixed(1)}h`;
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="bg-white/5 border-white/10">
            <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground uppercase">Memory Usage</CardTitle>
            </CardHeader>
            <CardContent>
                <div className="text-2xl font-bold text-white flex items-center gap-2">
                    <Server className="w-5 h-5 opacity-50" />
                    {metrics ? formatBytes(metrics.memory) : '---'}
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
                    {metrics ? `${metrics.cpu}%` : '---'}
                </div>
            </CardContent>
        </Card>
         <Card className="bg-white/5 border-white/10">
            <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground uppercase">Uptime</CardTitle>
            </CardHeader>
            <CardContent>
                <div className="text-2xl font-bold text-white flex items-center gap-2 font-mono">
                    <Clock className="w-5 h-5 opacity-50" />
                    {metrics ? formatUptime(metrics.uptime) : '---'}
                </div>
            </CardContent>
        </Card>
    </div>
  );
}
