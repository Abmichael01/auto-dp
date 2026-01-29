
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

export function LiveMetrics({ projectName, port }: { projectName: string, port: number }) {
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
    if (!ms || ms < 0) return '0m';
    const seconds = Math.floor(ms / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);

    if (days > 0) return `${days}d ${hours % 24}h`;
    if (hours > 0) return `${hours}h ${minutes % 60}m`;
    return `${minutes}m`;
  };

  return (
    <div className="flex flex-col gap-4">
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
      <Card className="bg-white/5 border-white/10">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground uppercase">Network</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col gap-1">
            <div className="text-xs text-muted-foreground uppercase">Internal Port</div>
            <div className="text-2xl font-bold text-white flex items-center gap-2 font-mono">
              <Activity className="w-5 h-5 opacity-50 text-blue-400" />
              {port}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
