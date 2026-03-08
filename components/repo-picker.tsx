
'use client';

import { useState } from 'react';
import { Input } from './ui/input';
import { Card, CardContent } from './ui/card';
import { Search, Github, Lock, Globe, Loader2, ArrowRight, RefreshCw } from 'lucide-react';
import { fetchGitHubRepos } from '@/app/actions/github';
import { cn } from '@/lib/utils';
import { Button } from './ui/button';

import { useQuery, useQueryClient } from '@tanstack/react-query';

interface Repo {
    name: string;
    description: string;
    url: string;
    updatedAt: string;
    private: boolean;
}

// Helper to format relative time like Vercel
function formatRelativeTime(dateString: string) {
    if (!dateString) return 'unknown';
    const now = new Date();
    const date = new Date(dateString);
    const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);

    if (diffInSeconds < 60) return 'just now';
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`;
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`;
    if (diffInSeconds < 604800) return `${Math.floor(diffInSeconds / 86400)}d ago`;
    if (diffInSeconds < 2592000) return `${Math.floor(diffInSeconds / 604800)}w ago`;

    return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

export function RepoPicker({ onSelect }: { onSelect: (repo: Repo) => void }) {
    const [search, setSearch] = useState("");
    const queryClient = useQueryClient();

    const {
        data: repos = [],
        isLoading,
        error,
        isRefetching
    } = useQuery({
        queryKey: ['github-repos'],
        queryFn: async () => {
            const result = await fetchGitHubRepos();
            if (!result.success) throw new Error(result.error || "Failed to load repositories");
            return result.repos as Repo[];
        },
        staleTime: 60 * 1000, // Keep data fresh for 1 minute
    });

    const handleRefresh = () => {
        queryClient.invalidateQueries({ queryKey: ['github-repos'] });
    };

    const filteredRepos = repos.filter(r =>
        r.name.toLowerCase().includes(search.toLowerCase()) ||
        (r.description && r.description.toLowerCase().includes(search.toLowerCase()))
    );

    const loading = isLoading;

    return (
        <div className="space-y-4 w-full max-w-2xl animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="flex flex-col gap-1 px-1">
                <h2 className="text-xl font-bold tracking-tight text-white group flex items-center gap-2">
                    Import Git Repository
                </h2>
                <p className="text-sm text-zinc-400">Select a repository to deploy to Auto-DP.</p>
            </div>

            <div className="flex gap-2">
                <div className="relative flex-1 group">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500 group-focus-within:text-blue-500 transition-colors" />
                    <Input
                        placeholder="Search repositories..."
                        className="pl-10 bg-zinc-900/50 border-white/5 focus:border-blue-500/50 focus:ring-0 rounded-xl transition-all h-10"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />
                </div>
                <Button variant="outline" size="icon" onClick={handleRefresh} disabled={loading || isRefetching} className="border-white/5 bg-zinc-900/50 hover:bg-zinc-800 rounded-xl transition-all h-10 w-10">
                    <RefreshCw className={cn("w-4 h-4 text-zinc-400", (loading || isRefetching) && "animate-spin")} />
                </Button>
            </div>

            <div className="space-y-2 max-h-[500px] overflow-y-auto pr-2 custom-scrollbar scroll-smooth">
                {loading ? (
                    Array.from({ length: 6 }).map((_, i) => (
                        <div key={i} className="h-[68px] w-full animate-pulse bg-white/5 rounded-xl border border-white/5" />
                    ))
                ) : error ? (
                    <div className="p-8 text-center border border-dashed border-red-500/20 rounded-xl bg-red-500/5">
                        <p className="text-red-500 text-sm mb-4">{(error as Error).message}</p>
                        <Button onClick={handleRefresh} variant="outline" size="sm" className="border-red-500/20 hover:bg-red-500/10 h-8 rounded-lg">
                            Try Again
                        </Button>
                    </div>
                ) : filteredRepos.length === 0 ? (
                    <div className="py-12 text-center border border-dashed border-white/10 rounded-xl bg-white/5">
                        <p className="text-zinc-500 text-sm">No repositories found.</p>
                    </div>
                ) : (
                    filteredRepos.map((repo) => (
                        <Card
                            key={repo.name}
                            className="group hover:border-white/20 transition-all cursor-pointer bg-zinc-900/40 border-white/5 overflow-hidden relative active:scale-[0.995] duration-200 rounded-xl"
                            onClick={() => onSelect(repo)}
                        >
                            <CardContent className="p-3 px-4 flex items-center gap-3">
                                <div className="p-2 rounded-lg bg-zinc-800 border border-white/5 group-hover:bg-zinc-700 transition-colors">
                                    <Github className="w-5 h-5 text-white" />
                                </div>
                                <div className="flex-1 min-w-0">
                                    <div className="flex items-center gap-2">
                                        <span className="font-semibold text-[14px] text-zinc-100 truncate tracking-tight">{repo.name}</span>
                                        {repo.private ? (
                                            <div className="px-1.5 py-0.5 rounded-full bg-zinc-800 text-[10px] text-zinc-500 flex items-center gap-1 border border-white/5 font-medium">
                                                <Lock className="w-2.5 h-2.5" />
                                                Private
                                            </div>
                                        ) : (
                                            <div className="px-1.5 py-0.5 rounded-full bg-blue-500/10 text-[10px] text-blue-400 flex items-center gap-1 border border-blue-500/20 font-medium">
                                                <Globe className="w-2.5 h-2.5" />
                                                Public
                                            </div>
                                        )}
                                    </div>
                                    <div className="flex items-center gap-2 mt-0.5">
                                        <p className="text-[12px] text-zinc-500 truncate max-w-[70%]">
                                            {repo.description || "No description"}
                                        </p>
                                        <span className="text-[11px] text-zinc-600 font-medium whitespace-nowrap">
                                            • {formatRelativeTime(repo.updatedAt)}
                                        </span>
                                    </div>
                                </div>
                                <div className="opacity-0 group-hover:opacity-100 transition-all translate-x-4 group-hover:translate-x-0 duration-300">
                                    <div className="p-1.5 rounded-full bg-white/5 border border-white/10">
                                        <ArrowRight className="w-3.5 h-3.5 text-white" />
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    ))
                )}
            </div>
        </div>
    );
}
