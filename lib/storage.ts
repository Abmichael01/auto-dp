import fs from 'fs/promises';
import path from 'path';
import { existsSync, mkdirSync } from 'fs';

const DATA_DIR = path.join(process.cwd(), 'data');

// Ensure data directory exists synchronously on module load
if (!existsSync(DATA_DIR)) {
    mkdirSync(DATA_DIR, { recursive: true, mode: 0o700 });
}

// Ensure data directory exists (async version for compatibility)
export async function ensureDataDir() {
    if (!existsSync(DATA_DIR)) {
        await fs.mkdir(DATA_DIR, { recursive: true, mode: 0o700 });
    }
}

// Read JSON file
export async function readJSON<T>(filename: string): Promise<T | null> {
    try {
        const filePath = path.join(DATA_DIR, filename);
        if (!existsSync(filePath)) {
            return null;
        }
        const content = await fs.readFile(filePath, 'utf-8');
        return JSON.parse(content);
    } catch (error) {
        console.error(`Error reading ${filename}:`, error);
        return null;
    }
}

// Write JSON file atomically
export async function writeJSON<T>(filename: string, data: T): Promise<void> {
    await ensureDataDir();
    const filePath = path.join(DATA_DIR, filename);
    const { randomBytes } = await import('crypto');
    const tempPath = `${filePath}.${randomBytes(8).toString('hex')}.tmp`;

    try {
        // Validate JSON can be serialized
        const jsonString = JSON.stringify(data, null, 2);

        // Ensure it can be parsed back (validation)
        JSON.parse(jsonString);

        // Write to temp file first
        await fs.writeFile(tempPath, jsonString, { mode: 0o600, encoding: 'utf-8' });

        // Atomic rename
        await fs.rename(tempPath, filePath);
    } catch (error) {
        // Cleanup temp file if it exists
        try {
            // Check if file exists before unlink to avoid ENOENT if it wasn't created
            await fs.unlink(tempPath).catch(() => { });
        } catch { }

        console.error(`Failed to write ${filename}:`, error);
        throw error;
    }
}

// Initialize default files if they don't exist
export async function initializeStorage() {
    await ensureDataDir();

    const defaults = {
        'config.json': {},
        'auth.json': { passwordHash: null },
        'projects.json': [],
        'deployments.json': []
    };

    for (const [filename, defaultData] of Object.entries(defaults)) {
        const filePath = path.join(DATA_DIR, filename);
        if (!existsSync(filePath)) {
            await writeJSON(filename, defaultData);
        }
    }
}
