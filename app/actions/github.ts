
'use server';

import { System } from '@/lib/system';

export async function fetchGitHubRepos() {
    try {
        // Fetch repositories for the authenticated user
        // Using gh api to get more details like description and visibility
        // Piping to jq -s flatten ensures that paginated JSON arrays are merged into one
        const res = await System.run('gh api user/repos --paginate -q "map({name: .full_name, description: .description, url: .html_url, updatedAt: .updated_at, private: .private})" | jq -s flatten');

        if (res.success) {
            const repos = JSON.parse(res.stdout);
            // Sort by updatedAt descending
            return {
                success: true,
                repos: repos.sort((a: any, b: any) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
            };
        }

        return { success: false, error: res.stderr || "Failed to fetch repositories" };
    } catch (e: any) {
        return { success: false, error: e.message };
    }
}

export async function fetchRepoContents(repo: string, path: string = '') {
    try {
        const res = await System.run(`gh api repos/${repo}/contents/${path} -q '.[] | select(.type == "dir") | {name, path}' | jq -s .`);

        if (res.success) {
            const contents = JSON.parse(res.stdout);
            return { success: true, contents };
        }

        return { success: false, error: res.stderr || "Failed to fetch repository contents" };
    } catch (e: any) {
        return { success: false, error: e.message };
    }
}

export async function detectFramework(repo: string, path: string = '') {
    try {
        const cleanPath = path.replace(/^\//, '');
        // List all files in the directory to check for framework signatures
        const res = await System.run(`gh api repos/${repo}/contents/${cleanPath} -q '.[] | {name, type}' | jq -s .`);

        if (res.success) {
            const files = JSON.parse(res.stdout) as { name: string, type: string }[];
            const fileNames = files.map(f => f.name);
            const hasEnvExample = fileNames.includes('.env.example');

            let preset = 'other';
            let startCommand = '';

            // Simple detection logic
            if (fileNames.includes('next.config.js') || fileNames.includes('next.config.ts') || fileNames.includes('next.config.mjs')) {
                preset = 'nextjs';
                startCommand = 'npm start';
            } else if (fileNames.includes('manage.py')) {
                preset = 'django';
                startCommand = 'python manage.py runserver 0.0.0.0:8000';
            } else if (fileNames.includes('vite.config.ts') || fileNames.includes('vite.config.js')) {
                preset = 'vite';
                startCommand = 'npm run preview';
            } else if (fileNames.length > 0 && fileNames.includes('package.json')) {
                preset = 'other';
                startCommand = 'npm start';
            }

            return { success: true, preset, startCommand, hasEnvExample };
        }

        return { success: false, error: res.stderr || "Failed to detect framework" };
    } catch (e: any) {
        return { success: false, error: e.message };
    }
}
