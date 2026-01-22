
import { NginxManager } from '../lib/system';
import fs from 'fs/promises';
import { exec } from 'child_process';
import util from 'util';

const execAsync = util.promisify(exec);

async function main() {
    console.log("⚠️  STARTING PLATFORM RESET  ⚠️");
    console.log("-------------------------------");

    // 1. Revert Nginx Config
    console.log("1. Reverting Nginx configuration...");
    try {
        const files = await NginxManager.list();
        for (const file of files) {
            console.log(`Checking ${file}...`);
            await NginxManager.removeAdminLocation(file);
        }
        console.log("✅ Nginx config reverted.");
    } catch (e) {
        console.error("❌ Failed to revert Nginx:", e);
    }

    // 2. Clear Database
    console.log("\n2. Resetting Database...");
    try {
        await fs.unlink('/srv/auto-dp/dev.db').catch(() => {});
        console.log("Deleted dev.db");
        
        console.log("Pushing schema...");
        await execAsync('npx prisma db push');
        console.log("✅ Database reset.");
    } catch (e) {
        console.error("❌ Failed to reset DB:", e);
    }

    // 3. Clear Env
    console.log("\n3. Cleaning .env...");
    try {
        const envPath = '/srv/auto-dp/.env';
        let env = await fs.readFile(envPath, 'utf-8');
        if (env.includes('NEXT_PUBLIC_APP_URL=')) {
             env = env.replace(/NEXT_PUBLIC_APP_URL=.*\n?/, '');
             await fs.writeFile(envPath, env);
             console.log("Removed NEXT_PUBLIC_APP_URL");
        }
        console.log("✅ .env cleaned.");
    } catch (e) {
        console.error("❌ Failed to clean .env:", e);
    }

    console.log("\n-------------------------------");
    console.log("✅ SYSTEM RESET COMPLETE");
    console.log("-------------------------------");
    console.log("You can now restart the server.");
}

main();
