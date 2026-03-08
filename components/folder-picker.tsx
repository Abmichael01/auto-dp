
'use client';

import { useState } from 'react';
import { fetchRepoContents } from '@/app/actions/github';
import { Button } from './ui/button';
import { Folder, ChevronRight, Loader2, Home, ArrowLeft } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useQuery, useQueryClient } from '@tanstack/react-query';

interface Directory {
    name: string;
    path: string;
}

interface FolderPickerProps {
    repoName: string;
    onSelect: (path: string) => void;
    currentPath: string;
}

export function FolderPicker({ repoName, onSelect, currentPath }: FolderPickerProps) {
    const [path, setPath] = useState(currentPath || '');
    const queryClient = useQueryClient();

    const {
        data: directories = [],
        isLoading,
        error
    } = useQuery({
        queryKey: ['repo-contents', repoName, path],
        queryFn: async () => {
            const result = await fetchRepoContents(repoName, path);
            if (!result.success) throw new Error(result.error || "Failed to load directory contents");
            return result.contents as Directory[];
        },
        staleTime: 5 * 60 * 1000, // 5 minutes cache for folder contents
    });

    const handleRefresh = () => {
        queryClient.invalidateQueries({ queryKey: ['repo-contents', repoName, path] });
    };

    const handleNavigate = (newPath: string) => {
        setPath(newPath);
    };

    const handleBack = () => {
        const parts = path.split('/').filter(Boolean);
        parts.pop();
        setPath(parts.join('/'));
    };

    const handleSelectCurrent = () => {
        onSelect(path ? `/${path}` : '');
    };

    const pathParts = path.split('/').filter(Boolean);

    return (
        <div className="space-y-4 w-full animate-in fade-in duration-300">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1">
                    <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="h-7 px-2 hover:bg-white/5 text-zinc-400 hover:text-white flex items-center gap-1"
                        onClick={() => setPath('')}
                    >
                        <Home className="w-3.5 h-3.5" />
                        <span className="text-xs font-medium">root</span>
                    </Button>

                    {pathParts.map((part, i) => (
                        <div key={i} className="flex items-center gap-1 shrink-0">
                            <ChevronRight className="w-3 h-3 text-zinc-600" />
                            <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                className="h-7 px-2 hover:bg-white/5 text-zinc-400 hover:text-white"
                                onClick={() => setPath(pathParts.slice(0, i + 1).join('/'))}
                            >
                                <span className="text-xs font-medium">{part}</span>
                            </Button>
                        </div>
                    ))}
                </div>

                {path !== '' && (
                    <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="h-7 px-2 text-zinc-500 hover:text-white"
                        onClick={handleBack}
                    >
                        <ArrowLeft className="w-3.5 h-3.5 mr-1" />
                        Back
                    </Button>
                )}
            </div>

            <div className="min-h-[200px] max-h-[300px] overflow-y-auto pr-2 custom-scrollbar">
                {isLoading ? (
                    <div className="flex flex-col items-center justify-center h-[200px] gap-3 text-zinc-500">
                        <Loader2 className="w-6 h-6 animate-spin" />
                        <p className="text-xs">Fetching contents...</p>
                    </div>
                ) : error ? (
                    <div className="flex flex-col items-center justify-center h-[200px] gap-3 text-center">
                        <p className="text-xs text-red-400">{(error as Error).message}</p>
                        <Button type="button" variant="outline" size="sm" onClick={handleRefresh} className="h-8 border-red-500/20 bg-red-500/5 hover:bg-red-500/10 text-red-400">
                            Retry
                        </Button>
                    </div>
                ) : directories.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-[200px] gap-2 text-zinc-500">
                        <Folder className="w-8 h-8 opacity-20" />
                        <p className="text-xs">No subdirectories found</p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 gap-1">
                        {directories.map((dir) => (
                            <button
                                key={dir.path}
                                type="button"
                                onClick={() => handleNavigate(dir.path)}
                                className="flex items-center gap-3 p-2.5 rounded-lg hover:bg-white/5 text-left group transition-all"
                            >
                                <Folder className="w-4 h-4 text-blue-400 group-hover:scale-110 transition-transform" />
                                <span className="text-sm text-zinc-300 group-hover:text-white font-medium truncate">{dir.name}</span>
                                <ChevronRight className="w-3.5 h-3.5 ml-auto text-zinc-600 group-hover:text-zinc-300 group-hover:translate-x-0.5 transition-all" />
                            </button>
                        ))}
                    </div>
                )}
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-white/5">
                <div className="text-[10px] text-zinc-500">
                    Selected: <span className="text-zinc-300 font-mono">{path ? `/${path}` : '/ (root)'}</span>
                </div>
                <Button
                    type="button"
                    size="sm"
                    onClick={handleSelectCurrent}
                    className="h-8 bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold px-4 rounded-lg shadow-lg shadow-blue-900/20"
                >
                    Select this directory
                </Button>
            </div>
        </div>
    );
}
