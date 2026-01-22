import { Server as HTTPServer } from 'http';
import { WebSocketServer, WebSocket } from 'ws';
import { LogStream } from './log-stream';

let wss: WebSocketServer | null = null;

export function initWebSocketServer(server: HTTPServer) {
  if (wss) return wss;
  
  wss = new WebSocketServer({ 
    noServer: true  // We'll handle upgrade manually
  });

  // Map of deploymentId to set of WebSocket clients
  const subscribers = new Map<string, Set<WebSocket>>();

  wss.on('connection', (ws: WebSocket) => {
    console.log('✅ WebSocket client connected');
    
    let currentDeploymentId: string | null = null;

    ws.on('message', async (message: string) => {
      try {
        const data = JSON.parse(message.toString());
        
        if (data.type === 'subscribe' && data.deploymentId) {
          const deploymentId = data.deploymentId;
          currentDeploymentId = deploymentId;
          
          // Add client to subscribers
          if (!subscribers.has(deploymentId)) {
            subscribers.set(deploymentId, new Set());
          }
          subscribers.get(deploymentId)!.add(ws);
          
          console.log(`📡 Client subscribed to deployment: ${deploymentId}`);
          
          // Send existing logs immediately
          const existingLogs = await LogStream.readLog(deploymentId);
          if (existingLogs) {
            ws.send(JSON.stringify({
              type: 'logs',
              data: existingLogs,
              isInitial: true
            }));
          }
          
          // Start tailing for this deployment if not already tailing
          if (subscribers.get(deploymentId)!.size === 1) {
            LogStream.startTailing(deploymentId, (newLine: string) => {
              // Broadcast new line to all subscribers
              const clients = subscribers.get(deploymentId);
              if (clients) {
                const message = JSON.stringify({
                  type: 'logs',
                  data: newLine,
                  isInitial: false
                });
                
                clients.forEach((client) => {
                  if (client.readyState === WebSocket.OPEN) {
                    client.send(message);
                  }
                });
              }
            });
          }
        }
        
        if (data.type === 'unsubscribe' && currentDeploymentId) {
          const clients = subscribers.get(currentDeploymentId);
          if (clients) {
            clients.delete(ws);
            if (clients.size === 0) {
              LogStream.stopTailing(currentDeploymentId);
              subscribers.delete(currentDeploymentId);
            }
          }
        }
      } catch (error) {
        console.error('❌ WebSocket message error:', error);
      }
    });

    ws.on('close', () => {
      if (currentDeploymentId) {
        const clients = subscribers.get(currentDeploymentId);
        if (clients) {
          clients.delete(ws);
          if (clients.size === 0) {
            LogStream.stopTailing(currentDeploymentId);
            subscribers.delete(currentDeploymentId);
          }
        }
      }
      console.log('🔌 WebSocket client disconnected');
    });

    ws.on('error', (error) => {
      console.error('❌ WebSocket error:', error);
    });
  });

  return wss;
}

export function getWebSocketServer() {
  return wss;
}

export function broadcastToAll(data: any) {
  if (!wss) return;
  
  const message = JSON.stringify(data);
  wss.clients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(message);
    }
  });
}
