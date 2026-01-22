"use client";

import { useEffect, useRef } from 'react';
import { useProjectsStore, useDeploymentLogsStore } from '@/lib/store';
import { toast } from 'sonner';

export function WebSocketListener() {
    const { updateProject, projects, setProjects } = useProjectsStore();
    const { appendLog } = useDeploymentLogsStore();
    const socketRef = useRef<WebSocket | null>(null);

    useEffect(() => {
        const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
        const host = window.location.host;
        const wsUrl = `${protocol}//${host}/auto-dp-admin/api/ws`;

        function connect() {
            console.log('🔌 Connecting to WebSocket...');
            const socket = new WebSocket(wsUrl);
            socketRef.current = socket;

            socket.onopen = () => {
                console.log('✅ Connected to WebSocket');
            };

            socket.onmessage = (event) => {
                try {
                    const message = JSON.parse(event.data);

                    if (message.type === 'project_update') {
                        const updatedProject = message.data;
                        console.log('📡 Received project update:', updatedProject.name, updatedProject.status);

                        // Check if project exists in store
                        const exists = useProjectsStore.getState().projects.some(p => p.id === updatedProject.id);

                        if (exists) {
                            updateProject(updatedProject.id, {
                                status: updatedProject.status,
                                port: updatedProject.port,
                                preset: updatedProject.preset,
                                updatedAt: new Date(updatedProject.updatedAt)
                            });
                        } else {
                            // If it's a new project we didn't know about, add it or just refetch
                            // For simplicity, let's just refetch everything if we see a new ID
                            // (Usually happens on first deploy create)
                            useProjectsStore.getState().fetchProjects();
                        }

                        // Show toast for status changes if relevant
                        if (updatedProject.status === 'running') {
                            toast.success(`${updatedProject.name} is now running`);
                        } else if (updatedProject.status === 'error') {
                            toast.error(`${updatedProject.name} encountered an error`);
                        }
                    }

                    if (message.type === 'project_delete') {
                        // Remove from store
                        const id = message.data.id;
                        const projects = useProjectsStore.getState().projects;
                        useProjectsStore.setState({
                            projects: projects.filter(p => p.id !== id),
                            lastUpdated: new Date()
                        });
                        toast.info(`Project deleted`);
                    }

                    if (message.type === 'logs') {
                        // This is handled by the deployment-specific subscription in terms of UI,
                        // but global broadcasts for logs aren't used yet.
                        // If we wanted global log monitoring we'd use this.
                    }

                    if (message.type === 'deployment_update') {
                        // Not implemented on server yet but good for future
                    }

                } catch (error) {
                    console.error('❌ Error parsing WebSocket message:', error);
                }
            };

            socket.onclose = () => {
                console.log('🔌 WebSocket disconnected. Reconnecting in 3s...');
                setTimeout(connect, 3000);
            };

            socket.onerror = (error) => {
                console.error('❌ WebSocket error:', error);
                socket.close();
            };
        }

        connect();

        return () => {
            if (socketRef.current) {
                socketRef.current.close();
            }
        };
    }, [updateProject, setProjects]);

    return null; // This component doesn't render anything
}
