import fs from 'fs/promises';
import path from 'path';

const STORAGE_PATH = path.join(process.cwd(), 'data/databases.json');

export interface CloudService {
    id: string;
    name: string;
    type: 'postgres' | 'redis';
    status: 'online' | 'error';
    username?: string;
    password?: string;
    port: number;
    createdAt: string;
}

export class CloudStorage {
    private static async ensureDir() {
        const dir = path.dirname(STORAGE_PATH);
        try { await fs.mkdir(dir, { recursive: true }); } catch { }
    }

    static async list(): Promise<CloudService[]> {
        await this.ensureDir();
        try {
            const content = await fs.readFile(STORAGE_PATH, 'utf-8');
            return JSON.parse(content);
        } catch {
            return [];
        }
    }

    static async save(services: CloudService[]) {
        await this.ensureDir();
        await fs.writeFile(STORAGE_PATH, JSON.stringify(services, null, 2));
    }

    static async add(service: Omit<CloudService, 'id' | 'createdAt'>) {
        const services = await this.list();
        const newService: CloudService = {
            ...service,
            id: Math.random().toString(36).substr(2, 9),
            createdAt: new Date().toISOString()
        };
        services.push(newService);
        await this.save(services);
        return newService;
    }

    static async remove(name: string, type: 'postgres' | 'redis') {
        const services = await this.list();
        const filtered = services.filter(s => !(s.name === name && s.type === type));
        await this.save(filtered);
    }

    static async getByName(name: string, type: 'postgres' | 'redis') {
        const services = await this.list();
        return services.find(s => s.name === name && s.type === type);
    }
}
