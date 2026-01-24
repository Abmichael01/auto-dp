
import { System } from './core';
import fs from 'fs/promises';

export interface SystemUser {
    username: string;
    uid: number;
    gid: number;
    home: string;
    shell: string;
}

export class UserManager {
    static async listUsers(): Promise<SystemUser[]> {
        const fileContent = await fs.readFile('/etc/passwd', 'utf-8');
        const users: SystemUser[] = [];

        fileContent.split('\n').forEach(line => {
            if (!line) return;
            const [username, x, uidStr, gidStr, comment, home, shell] = line.split(':');
            const uid = parseInt(uidStr);
            const gid = parseInt(gidStr);

            // Filter for normal users (typically UID >= 1000) and exclude nobody
            if (uid >= 1000 && username !== 'nobody') {
                users.push({ username, uid, gid, home, shell });
            }
        });

        return users;
    }

    static async createUser(username: string, sudoPassword?: string): Promise<{ success: boolean; message?: string }> {
        // Validate username (alphanumeric, lower case, simplified)
        if (!/^[a-z0-9_-]+$/.test(username)) {
            return { success: false, message: 'Invalid username. Use lowercase letters, numbers, underscores, or hyphens.' };
        }

        // Check availability
        try {
            const users = await this.listUsers();
            if (users.find(u => u.username === username)) {
                return { success: false, message: 'User already exists' };
            }

            // Create user with home directory and bash shell
            let createRes;
            console.log(`[UserManager] Creating user ${username}...`);
            if (sudoPassword) {
                // Use sudo -S to read password from stdin
                // -p '' removes the prompt text from stderr
                createRes = await System.runWithInput(`sudo -S -p '' useradd -m -s /bin/bash ${username}`, `${sudoPassword}\n`);
            } else {
                createRes = await System.runRoot(`useradd -m -s /bin/bash ${username}`);
            }

            console.log(`[UserManager] Result: success=${createRes.success}, stderr=${createRes.stderr}, stdout=${createRes.stdout}`);

            if (!createRes.success) {
                return { success: false, message: `Failed to create user: ${createRes.stderr}` };
            }

            return { success: true };
        } catch (error: any) {
            return { success: false, message: error.message };
        }
    }
}
