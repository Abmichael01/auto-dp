import { readJSON, writeJSON, initializeStorage } from '../storage';
import { randomBytes } from 'crypto';

// Type definitions matching Prisma schema
export interface Project {
    id: string;
    name: string;
    repoUrl: string;
    subdirectory?: string | null; // Optional: subdirectory path for monorepos
    domain: string | null;
    port: number;
    preset: string;
    status: string;
    webhookSecret: string;
    createdAt: string;
    updatedAt: string;
    previewUrl?: string | null;
    envVars?: EnvVar[];
}

export interface EnvVar {
    id: string;
    key: string;
    value: string;
    projectId: string;
}

export interface Deployment {
    id: string;
    status: string;
    commit: string | null;
    commitMessage?: string | null;
    logs: string | null;
    projectId: string;
    trigger?: string; // 'manual', 'webhook', 'redeploy'
    createdAt: string;
    previewUrl?: string | null;
}

export interface GlobalSetting {
    id: string;
    key: string;
    value: string;
}

// Helper to generate IDs
function cuid() {
    return randomBytes(16).toString('hex');
}

// Projects operations
const project = {
    async findMany(options?: { orderBy?: { createdAt: 'desc' | 'asc' } }) {
        const projects = await readJSON<Project[]>('projects.json') || [];
        if (options?.orderBy?.createdAt === 'desc') {
            return projects.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        }
        return projects;
    },

    async findUnique(options: { where: { id?: string; name?: string } }) {
        const projects = await readJSON<Project[]>('projects.json') || [];
        return projects.find(p => p.id === options.where.id || p.name === options.where.name) || null;
    },

    async findFirst(options: { where: { name?: string; domain?: string } }) {
        const projects = await readJSON<Project[]>('projects.json') || [];
        return projects.find(p =>
            (options.where.name && p.name === options.where.name) ||
            (options.where.domain && p.domain === options.where.domain)
        ) || null;
    },

    async create(options: { data: Omit<Project, 'id' | 'createdAt' | 'updatedAt'> }) {
        const projects = await readJSON<Project[]>('projects.json') || [];
        const now = new Date().toISOString();
        const newProject: Project = {
            ...options.data,
            id: cuid(),
            createdAt: now,
            updatedAt: now,
            envVars: []
        };
        projects.push(newProject);
        await writeJSON('projects.json', projects);
        return newProject;
    },

    async update(options: { where: { id?: string; name?: string }; data: Partial<Project> }) {
        const projects = await readJSON<Project[]>('projects.json') || [];
        const index = projects.findIndex(p => (options.where.id && p.id === options.where.id) || (options.where.name && p.name === options.where.name));
        if (index === -1) throw new Error('Project not found');

        projects[index] = {
            ...projects[index],
            ...options.data,
            updatedAt: new Date().toISOString()
        };
        await writeJSON('projects.json', projects);
        return projects[index];
    },

    async updateMany(options: { where: { name: string }; data: Partial<Project> }) {
        const projects = await readJSON<Project[]>('projects.json') || [];
        const now = new Date().toISOString();
        let count = 0;

        for (let i = 0; i < projects.length; i++) {
            if (projects[i].name === options.where.name) {
                projects[i] = { ...projects[i], ...options.data, updatedAt: now };
                count++;
            }
        }

        await writeJSON('projects.json', projects);
        return { count };
    },

    async delete(options: { where: { id: string } }) {
        const projects = await readJSON<Project[]>('projects.json') || [];
        const deployments = await readJSON<Deployment[]>('deployments.json') || [];

        const filtered = projects.filter(p => p.id !== options.where.id);
        const filteredDeployments = deployments.filter(d => d.projectId !== options.where.id);

        await writeJSON('projects.json', filtered);
        await writeJSON('deployments.json', filteredDeployments);

        return projects.find(p => p.id === options.where.id);
    }
};

// Deployments operations
const deployment = {
    async findMany(options?: { where?: { projectId: string }; orderBy?: { createdAt: 'desc' | 'asc' }; take?: number }) {
        let deployments = await readJSON<Deployment[]>('deployments.json') || [];

        if (options?.where?.projectId) {
            deployments = deployments.filter(d => d.projectId === options?.where?.projectId);
        }

        if (options?.orderBy?.createdAt === 'desc') {
            deployments.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        }

        if (options?.take) {
            deployments = deployments.slice(0, options.take);
        }

        return deployments;
    },

    async findUnique(options: { where: { id: string } }) {
        const deployments = await readJSON<Deployment[]>('deployments.json') || [];
        return deployments.find(d => d.id === options.where.id) || null;
    },

    async findFirst(options: { where: { projectId?: string; status?: string; }, orderBy?: { createdAt: 'desc' | 'asc' } }) {
        const deployments = await readJSON<Deployment[]>('deployments.json') || [];
        let filtered = deployments;
        if (options.where.projectId) filtered = filtered.filter(d => d.projectId === options.where.projectId);
        if (options.where.status) filtered = filtered.filter(d => d.status === options.where.status);

        if (options?.orderBy?.createdAt === 'desc') {
            filtered.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        }
        return filtered[0] || null;
    },

    async create(options: { data: { projectId: string; status: string; commit?: string | null; commitMessage?: string | null; logs?: string | null; trigger?: string; previewUrl?: string | null } }) {
        const deployments = await readJSON<Deployment[]>('deployments.json') || [];
        const newDeployment: Deployment = {
            status: options.data.status,
            projectId: options.data.projectId,
            commit: options.data.commit || null,
            commitMessage: options.data.commitMessage || null,
            logs: options.data.logs || null,
            trigger: options.data.trigger || 'manual',
            id: cuid(),
            createdAt: new Date().toISOString(),
            previewUrl: options.data.previewUrl || null
        };
        deployments.push(newDeployment);
        await writeJSON('deployments.json', deployments);
        return newDeployment;
    },

    async update(options: { where: { id: string }; data: Partial<Deployment> }) {
        const deployments = await readJSON<Deployment[]>('deployments.json') || [];
        const index = deployments.findIndex(d => d.id === options.where.id);
        if (index === -1) throw new Error('Deployment not found');

        deployments[index] = { ...deployments[index], ...options.data };
        await writeJSON('deployments.json', deployments);
        return deployments[index];
    }
};

// EnvVars operations (nested in projects)
const envVar = {
    async deleteMany(options: { where: { projectId: string } }) {
        const projects = await readJSON<Project[]>('projects.json') || [];
        const project = projects.find(p => p.id === options.where.projectId);
        if (project) {
            project.envVars = [];
            await writeJSON('projects.json', projects);
        }
        return { count: 0 };
    },

    async createMany(options: { data: Omit<EnvVar, 'id'>[] }) {
        if (options.data.length === 0) return { count: 0 };

        const projects = await readJSON<Project[]>('projects.json') || [];
        const projectId = options.data[0].projectId;
        const project = projects.find(p => p.id === projectId);

        if (project) {
            project.envVars = options.data.map(ev => ({
                ...ev,
                id: cuid()
            }));
            await writeJSON('projects.json', projects);
        }

        return { count: options.data.length };
    }
};

// GlobalSettings operations
const globalSetting = {
    async findMany() {
        const config = await readJSON<Record<string, string>>('config.json') || {};
        return Object.entries(config).map(([key, value]) => ({
            id: key,
            key,
            value
        }));
    },

    async findFirst(options: { where: { key: string } }) {
        const config = await readJSON<Record<string, string>>('config.json') || {};
        if (config[options.where.key]) {
            return {
                id: options.where.key,
                key: options.where.key,
                value: config[options.where.key]
            };
        }
        return null;
    },

    async upsert(options: { where: { key: string }; create: { key: string; value: string }; update: { value: string } }) {
        const config = await readJSON<Record<string, string>>('config.json') || {};
        config[options.where.key] = options.update.value || options.create.value;
        await writeJSON('config.json', config);
        return {
            id: options.where.key,
            key: options.where.key,
            value: config[options.where.key]
        };
    }
};

// Transaction support (batch operations)
async function $transaction<T extends any[]>(operations: T): Promise<T> {
    // Execute all operations sequentially
    const results: any[] = [];
    for (const op of operations) {
        results.push(await op);
    }
    return results as T;
}

// Initialize storage on import
initializeStorage().catch(console.error);

// Export db object matching Prisma API
export const db = {
    project,
    deployment,
    envVar,
    globalSetting,
    $transaction
};
