import { create } from 'zustand';

// Types
export interface GitHubStatus {
  connected: boolean;
  user: string | null;
  lastChecked: Date | null;
  isChecking: boolean;
}

export interface ProjectStatus {
  id: string;
  name: string;
  status: 'running' | 'stopped' | 'error' | 'deploying';
  port: number;
  preset: string;
  updatedAt: Date;
}

export interface DeploymentLog {
  id: string;
  logs: string;
  status: 'building' | 'success' | 'failed';
  updatedAt: Date;
}

// GitHub Store
interface GitHubStore {
  status: GitHubStatus;
  setStatus: (status: Partial<GitHubStatus>) => void;
  checkStatus: () => Promise<void>;
}

export const useGitHubStore = create<GitHubStore>((set, get) => ({
  status: {
    connected: false,
    user: null,
    lastChecked: null,
    isChecking: false,
  },
  
  setStatus: (newStatus) => 
    set((state) => ({ 
      status: { ...state.status, ...newStatus } 
    })),
  
  checkStatus: async () => {
    const { status } = get();
    if (status.isChecking) return; // Prevent duplicate requests
    
    set((state) => ({ 
      status: { ...state.status, isChecking: true } 
    }));
    
    try {
      const response = await fetch('/auto-dp-admin/api/github-status');
      const data = await response.json();
      
      set((state) => ({
        status: {
          ...state.status,
          connected: data.connected,
          user: data.user,
          lastChecked: new Date(),
          isChecking: false,
        }
      }));
    } catch (error) {
      console.error('Failed to check GitHub status:', error);
      set((state) => ({
        status: {
          ...state.status,
          isChecking: false,
          lastChecked: new Date(),
        }
      }));
    }
  },
}));

// Projects Store
interface ProjectsStore {
  projects: ProjectStatus[];
  isPolling: boolean;
  lastUpdated: Date | null;
  setProjects: (projects: ProjectStatus[]) => void;
  updateProject: (id: string, updates: Partial<ProjectStatus>) => void;
  removeProject: (id: string) => void;
  startPolling: () => void;
  stopPolling: () => void;
  fetchProjects: () => Promise<void>;
}

export const useProjectsStore = create<ProjectsStore>((set, get) => ({
  projects: [],
  isPolling: false,
  lastUpdated: null,
  
  setProjects: (projects) => 
    set({ projects, lastUpdated: new Date() }),
  
  updateProject: (id, updates) =>
    set((state) => ({
      projects: state.projects.map((p) => 
        p.id === id ? { ...p, ...updates, updatedAt: new Date() } : p
      ),
      lastUpdated: new Date(),
    })),
  
  removeProject: (id) =>
    set((state) => ({
      projects: state.projects.filter((p) => p.id !== id),
      lastUpdated: new Date(),
    })),
  
  fetchProjects: async () => {
    try {
      const response = await fetch('/auto-dp-admin/api/projects');
      const data = await response.json();
      
      set({ 
        projects: data.map((p: any) => ({
          ...p,
          updatedAt: new Date(),
        })),
        lastUpdated: new Date(),
      });
    } catch (error) {
      console.error('Failed to fetch projects:', error);
    }
  },
  
  startPolling: () => set({ isPolling: true }),
  stopPolling: () => set({ isPolling: false }),
}));

// Deployment Logs Store
interface DeploymentLogsStore {
  logs: Map<string, DeploymentLog>;
  isStreaming: boolean;
  setLog: (deploymentId: string, log: DeploymentLog) => void;
  appendLog: (deploymentId: string, newLogs: string) => void;
  fetchLog: (deploymentId: string) => Promise<void>;
  startStreaming: () => void;
  stopStreaming: () => void;
}

export const useDeploymentLogsStore = create<DeploymentLogsStore>((set, get) => ({
  logs: new Map(),
  isStreaming: false,
  
  setLog: (deploymentId, log) =>
    set((state) => {
      const newLogs = new Map(state.logs);
      newLogs.set(deploymentId, log);
      return { logs: newLogs };
    }),
  
  appendLog: (deploymentId, newLogs) =>
    set((state) => {
      const newLogsMap = new Map(state.logs);
      const existing = newLogsMap.get(deploymentId);
      
      if (existing) {
        newLogsMap.set(deploymentId, {
          ...existing,
          logs: existing.logs + newLogs,
          updatedAt: new Date(),
        });
      }
      
      return { logs: newLogsMap };
    }),
  
  fetchLog: async (deploymentId) => {
    try {
      const response = await fetch(`/auto-dp-admin/api/deployments/${deploymentId}/logs`);
      const data = await response.json();
      
      get().setLog(deploymentId, {
        id: deploymentId,
        logs: data.logs || '',
        status: data.status,
        updatedAt: new Date(),
      });
    } catch (error) {
      console.error('Failed to fetch deployment logs:', error);
    }
  },
  
  startStreaming: () => set({ isStreaming: true }),
  stopStreaming: () => set({ isStreaming: false }),
}));
