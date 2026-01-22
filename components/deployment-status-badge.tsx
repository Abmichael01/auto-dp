"use client";

import { useProjectsStore } from "@/lib/store";
import { Badge } from "@/components/ui/badge";
import { useEffect, useState, useRef } from "react";

interface DeploymentStatusBadgeProps {
  initialStatus: string;
  deploymentId: string;
}

export function DeploymentStatusBadge({ initialStatus, deploymentId }: DeploymentStatusBadgeProps) {
  const [status, setStatus] = useState(initialStatus);
  const socketRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const host = window.location.host;
    const wsUrl = `${protocol}//${host}/auto-dp-admin/api/ws`;

    function connect() {
      const socket = new WebSocket(wsUrl);
      socketRef.current = socket;

      socket.onmessage = (event) => {
        try {
          const message = JSON.parse(event.data);
          if (message.type === 'deployment_update' && message.deploymentId === deploymentId) {
            setStatus(message.status);
          }
        } catch (e) {}
      };

      socket.onclose = () => {
        setTimeout(connect, 3000);
      };
    }

    connect();

    return () => {
      if (socketRef.current) socketRef.current.close();
    };
  }, [deploymentId]);

  return (
    <Badge variant="outline" className={`ml-2 uppercase text-[10px] tracking-wider transition-colors duration-500 ${
        status === 'success' || status === 'ready' ? 'text-green-400 bg-green-400/10 border-green-400/20' : 
        status === 'failed' ? 'text-red-400 bg-red-400/10 border-red-400/20' : 
        'text-yellow-400 bg-yellow-400/10 border-yellow-400/20 animate-pulse'
    }`}>
        {status}
    </Badge>
  );
}
