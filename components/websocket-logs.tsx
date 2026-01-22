"use client"

import { useEffect, useState, useRef } from "react"
import { LogViewer } from "@/components/log-viewer"
import { toast } from "sonner"

interface WebSocketLogsProps {
  deploymentId: string;
  initialLogs: string;
  initialStatus: string;
}

export function WebSocketLogs({ deploymentId, initialLogs, initialStatus }: WebSocketLogsProps) {
  const [logs, setLogs] = useState(initialLogs)
  const [status, setStatus] = useState(initialStatus)
  const [isConnected, setIsConnected] = useState(false)
  const wsRef = useRef<WebSocket | null>(null)
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null)
  const prevStatusRef = useRef(initialStatus)

  useEffect(() => {
    const connect = () => {
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = `${protocol}//${window.location.host}/auto-dp-admin/api/ws`;
      
      console.log('🔌 Connecting to WebSocket:', wsUrl);
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = () => {
        console.log('✅ WebSocket connected');
        setIsConnected(true);
        
        // Subscribe to deployment logs
        ws.send(JSON.stringify({
          type: 'subscribe',
          deploymentId
        }));
      };

      ws.onmessage = (event) => {
        try {
          const message = JSON.parse(event.data);
          
          if (message.type === 'logs') {
            if (message.isInitial) {
              setLogs(message.data);
            } else {
              setLogs(prev => prev + message.data);
            }
          }

          if (message.type === 'deployment_update' && message.deploymentId === deploymentId) {
             console.log('📡 Received deployment status update:', message.status);
             setStatus(message.status);
          }
        } catch (error) {
          console.error('❌ WebSocket message error:', error);
        }
      };

      ws.onerror = (error) => {
        console.error('❌ WebSocket error:', error);
        setIsConnected(false);
      };

      ws.onclose = () => {
        console.log('🔌 WebSocket disconnected');
        setIsConnected(false);
        
        // Auto-reconnect after 2 seconds
        reconnectTimeoutRef.current = setTimeout(() => {
          console.log('🔄 Reconnecting...');
          connect();
        }, 2000);
      };
    };

    connect();

    return () => {
      if (wsRef.current) {
        wsRef.current.close();
      }
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
      }
    };
  }, [deploymentId]);

  // Toast on status change
  useEffect(() => {
    if (prevStatusRef.current !== status) {
      if (status === 'success') {
        toast.success('Deployment successful! 🎉');
      } else if (status === 'failed') {
        toast.error('Deployment failed ❌');
      }
      prevStatusRef.current = status;
    }
  }, [status]);

  const isStreaming = status === 'building' || status === 'deploying';

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-3">
        <div className={`flex items-center gap-2 text-xs ${isConnected ? 'text-green-400' : 'text-gray-400'}`}>
          <div className={`w-2 h-2 rounded-full ${isConnected ? 'bg-green-500 animate-pulse' : 'bg-gray-500'}`} />
          {isConnected ? 'Live Stream' : 'Connecting...'}
        </div>
        {isStreaming && isConnected && (
          <div className="text-xs text-blue-400">
            Real-time updates via WebSocket
          </div>
        )}
      </div>
      <LogViewer logs={logs} isStreaming={isStreaming && isConnected} />
    </div>
  )
}
