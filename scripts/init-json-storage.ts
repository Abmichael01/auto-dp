#!/usr/bin/env tsx
/**
 * Initialize projects.json with existing projects in /srv
 */

import { writeJSON } from '../lib/storage';
import { randomBytes } from 'crypto';
import { readdirSync, statSync } from 'fs';
import { join } from 'path';
import { execSync } from 'child_process';

interface Project {
    id: string;
    name: string;
    repoUrl: string;
    domain: string | null;
    port: number;
    preset: string;
    status: string;
    webhookSecret: string;
    createdAt: string;
    updatedAt: string;
    envVars: any[];
}

function cuid() {
    return randomBytes(16).toString('hex');
}

function detectPreset(projectPath: string): string {
    try {
        const files = readdirSync(projectPath);
        if (files.includes('package.json')) {
            const pkg = require(join(projectPath, 'package.json'));
            if (pkg.dependencies?.next || pkg.devDependencies?.next) return 'nextjs';
            return 'nodejs';
        }
        if (files.includes('manage.py')) return 'django';
        return 'other';
    } catch {
        return 'other';
    }
}

function getRepoUrl(projectPath: string): string {
    try {
        const url = execSync('git remote get-url origin', { cwd: projectPath, encoding: 'utf-8' }).trim();
        return url;
    } catch {
        return 'unknown';
    }
}

async function main() {
    console.log('🔄 Scanning /srv for existing projects...\n');

    const projects: Project[] = [];
    const srvDir = '/srv';
    const now = new Date().toISOString();

    try {
        const entries = readdirSync(srvDir);

        for (const entry of entries) {
            const fullPath = join(srvDir, entry);

            // Skip auto-dp itself
            if (entry === 'auto-dp') continue;

            try {
                const stats = statSync(fullPath);
                if (stats.isDirectory()) {
                    // Check if it's a git repo
                    const gitDir = join(fullPath, '.git');
                    try {
                        statSync(gitDir);

                        const repoUrl = getRepoUrl(fullPath);
                        const preset = detectPreset(fullPath);

                        const project: Project = {
                            id: cuid(),
                            name: entry,
                            repoUrl,
                            domain: null,
                            port: 3000 + projects.length, // Assign sequential ports
                            preset,
                            status: 'stopped',
                            webhookSecret: cuid(),
                            createdAt: now,
                            updatedAt: now,
                            envVars: []
                        };

                        projects.push(project);
                        console.log(`✓ Found: ${entry} (${preset}) - ${repoUrl}`);
                    } catch {
                        // Not a git repo, skip
                    }
                }
            } catch (err) {
                // Skip files/dirs we can't read
            }
        }
    } catch (err) {
        console.error('Error scanning /srv:', err);
    }

    console.log(`\n📦 Found ${projects.length} project(s)`);

    if (projects.length > 0) {
        await writeJSON('projects.json', projects);
        console.log('✅ Saved to data/projects.json');

        console.log('\nProjects:');
        projects.forEach(p => {
            console.log(`  - ${p.name}: port ${p.port}, preset: ${p.preset}`);
        });
    } else {
        console.log('ℹ️  No existing projects found. Starting fresh.');
        await writeJSON('projects.json', []);
    }

    // Initialize empty deployments
    await writeJSON('deployments.json', []);
    console.log('✅ Initialized deployments.json');

    // Initialize empty config
    await writeJSON('config.json', {});
    console.log('✅ Initialized config.json');

    // Initialize auth (no password set)
    await writeJSON('auth.json', { passwordHash: null });
    console.log('✅ Initialized auth.json');

    console.log('\n🎉 Migration complete! JSON storage is ready.');
}

main().catch(console.error);
