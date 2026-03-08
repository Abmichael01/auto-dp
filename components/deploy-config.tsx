'use client';

import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import * as z from "zod"
import {
    Loader2,
    Play,
    Github,
    Globe,
    Lock,
    ArrowLeft,
    Folder,
    Search,
    AlertCircle,
    Terminal
} from 'lucide-react';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger
} from "@/components/ui/dialog"
import { ShinyButton } from './shiny-button';
import { Input } from './ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { FolderPicker } from './folder-picker';
import { useState } from 'react';
import { fetchRepoContents, detectFramework } from '@/app/actions/github';
import {
    Form,
    FormControl,
    FormDescription,
    FormField,
    FormItem,
    FormLabel,
    FormMessage,
} from "@/components/ui/form"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import { Button } from './ui/button';

const formSchema = z.object({
    name: z.string().min(2, {
        message: "App name must be at least 2 characters.",
    }).regex(/^[a-z0-9-]+$/, {
        message: "App name must be lowercase, alphanumeric, and dashes only.",
    }),
    preset: z.string(),
    subdirectory: z.string().optional().refine(
        (val) => !val || val.startsWith('/'),
        { message: "Subdirectory must start with / (e.g., /frontend)" }
    ),
    startCommand: z.string().optional(),
    domain: z.string().optional(),
})

interface Repo {
    name: string;
    description: string;
    url: string;
    updatedAt: string;
    private: boolean;
}

export function DeployConfig({
    repo,
    onBack,
    onSubmit,
    isLoading,
    error
}: {
    repo: Repo,
    onBack: () => void,
    onSubmit: (values: any) => void,
    isLoading: boolean,
    error?: string
}) {
    const [showFolderPicker, setShowFolderPicker] = useState(false);
    const [isDetecting, setIsDetecting] = useState(false);
    const [hasEnvExample, setHasEnvExample] = useState(false);

    // Extract default name from repo (handle organization/repo format)
    const defaultName = repo.name.split('/').pop() || "";

    const form = useForm<z.infer<typeof formSchema>>({
        resolver: zodResolver(formSchema),
        defaultValues: {
            name: defaultName,
            preset: "other",
            subdirectory: "",
            startCommand: "",
            domain: ""
        },
    })

    const handleFolderSelect = async (path: string) => {
        form.setValue('subdirectory', path);
        setShowFolderPicker(false);
        setIsDetecting(true);
        setHasEnvExample(false);

        // Auto-detect framework
        try {
            const result = await detectFramework(repo.name, path);
            if (result.success) {
                if (result.preset) form.setValue('preset', result.preset);
                if (result.startCommand) form.setValue('startCommand', result.startCommand);
                if (result.hasEnvExample) setHasEnvExample(true);
            }
        } finally {
            setIsDetecting(false);
        }
    };

    return (
        <div className="space-y-6 w-full max-w-2xl animate-in fade-in slide-in-from-right-4 duration-500">
            <div className="flex flex-col gap-2">
                <Button
                    variant="link"
                    className="p-0 h-auto text-muted-foreground hover:text-white transition-colors w-fit gap-1 mb-2"
                    onClick={onBack}
                >
                    <ArrowLeft className="w-3 h-3" />
                    Back to Selection
                </Button>
                <h2 className="text-2xl font-bold tracking-tight text-white">Configure Project</h2>
                <p className="text-zinc-400">Set up your deployment settings for {repo.name}.</p>
            </div>

            <Card className="border-white/5 bg-zinc-900/40 backdrop-blur-xl relative overflow-hidden group">
                <div className="absolute top-0 left-0 w-1 h-full bg-blue-500/50 group-hover:bg-blue-500 transition-colors" />
                <CardHeader className="pb-4">
                    <div className="flex items-center gap-3">
                        <div className="p-2.5 rounded-lg bg-zinc-800 border border-white/5">
                            <Github className="w-5 h-5 text-white" />
                        </div>
                        <div className="min-w-0">
                            <CardTitle className="text-[14px] font-semibold text-zinc-100 truncate">{repo.name}</CardTitle>
                            <CardDescription className="text-xs text-zinc-500 truncate">{repo.url}</CardDescription>
                        </div>
                        <div className="ml-auto shrink-0">
                            {repo.private ? (
                                <div className="px-1.5 py-0.5 rounded-full bg-zinc-800 text-[10px] text-zinc-500 flex items-center gap-1 border border-white/5">
                                    <Lock className="w-2.5 h-2.5" />
                                    Private
                                </div>
                            ) : (
                                <div className="px-1.5 py-0.5 rounded-full bg-blue-500/10 text-[10px] text-blue-400 flex items-center gap-1 border border-blue-500/20">
                                    <Globe className="w-2.5 h-2.5" />
                                    Public
                                </div>
                            )}
                        </div>
                    </div>
                </CardHeader>
            </Card>

            <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <FormField
                            control={form.control}
                            name="name"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel className="text-xs uppercase tracking-wider font-semibold text-zinc-500">Project Name</FormLabel>
                                    <FormControl>
                                        <Input placeholder="my-app" {...field} className="w-full bg-zinc-900/50 border-white/5 focus:border-blue-500/50 focus:ring-0 rounded-xl transition-all h-10" />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        <FormField
                            control={form.control}
                            name="preset"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel className="text-xs uppercase tracking-wider font-semibold text-zinc-500">Framework Preset</FormLabel>
                                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                                        <FormControl>
                                            <SelectTrigger className="w-full bg-zinc-900/50 border-white/5 focus:ring-0 rounded-xl h-10">
                                                <SelectValue placeholder="Select a preset" />
                                            </SelectTrigger>
                                        </FormControl>
                                        <SelectContent className="bg-zinc-900 border-white/10 text-white rounded-xl">
                                            <SelectItem value="nextjs">Next.js</SelectItem>
                                            <SelectItem value="react">React / Vite</SelectItem>
                                            <SelectItem value="vite">Vite</SelectItem>
                                            <SelectItem value="django">Django</SelectItem>
                                            <SelectItem value="other">Other</SelectItem>
                                        </SelectContent>
                                    </Select>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                    </div>

                    <FormField
                        control={form.control}
                        name="subdirectory"
                        render={({ field }) => (
                            <FormItem className="space-y-3">
                                <div className="flex items-center justify-between">
                                    <div className="space-y-0.5">
                                        <FormLabel className="text-xs uppercase tracking-wider font-semibold text-zinc-500">Root Directory</FormLabel>
                                        <FormDescription className="text-[10px] text-zinc-500">Where is your project source code?</FormDescription>
                                    </div>

                                    <Dialog open={showFolderPicker} onOpenChange={setShowFolderPicker}>
                                        <DialogTrigger asChild>
                                            <Button
                                                type="button"
                                                variant="outline"
                                                size="sm"
                                                className="h-8 px-3 border-white/5 bg-zinc-900/50 hover:bg-zinc-800 text-xs gap-2 rounded-lg transition-all"
                                            >
                                                <Search className="w-3.5 h-3.5 text-zinc-400" />
                                                Browse Folders
                                            </Button>
                                        </DialogTrigger>
                                        <DialogContent className="bg-zinc-950 border-white/10 text-white max-w-xl p-0 overflow-hidden rounded-2xl shadow-2xl">
                                            <DialogHeader className="p-6 pb-0">
                                                <DialogTitle className="text-xl font-bold tracking-tight">Browse Repository</DialogTitle>
                                                <DialogDescription className="text-zinc-400 text-xs">
                                                    Select a subdirectory to use as the root of your project.
                                                </DialogDescription>
                                            </DialogHeader>
                                            <div className="p-6 pt-2">
                                                <FolderPicker
                                                    repoName={repo.name}
                                                    currentPath={field.value?.replace(/^\//, '') || ''}
                                                    onSelect={handleFolderSelect}
                                                />
                                            </div>
                                        </DialogContent>
                                    </Dialog>
                                </div>

                                <div className="flex items-center gap-3 px-4 py-3 rounded-xl bg-zinc-900/40 border border-white/5 group hover:border-white/10 transition-all">
                                    <div className="p-1.5 rounded-lg bg-zinc-800 border border-white/5 text-blue-400">
                                        <Folder className="w-4 h-4" />
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center gap-2">
                                            <p className="text-[11px] text-zinc-500 font-medium uppercase tracking-wider">Path</p>
                                            {isDetecting && (
                                                <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-blue-500/10 border border-blue-500/20 animate-pulse">
                                                    <Loader2 className="w-2.5 h-2.5 text-blue-400 animate-spin" />
                                                    <span className="text-[9px] font-bold text-blue-400 uppercase tracking-tight">Scanning...</span>
                                                </div>
                                            )}
                                        </div>
                                        <p className="text-sm font-mono text-zinc-200 truncate">{field.value || '/ (root)'}</p>
                                    </div>
                                </div>

                                <FormMessage />
                            </FormItem>
                        )}
                    />

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <FormField
                            control={form.control}
                            name="startCommand"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel className="text-xs uppercase tracking-wider font-semibold text-zinc-500">Override Start Command</FormLabel>
                                    <FormControl>
                                        <Input placeholder="(Optional)" {...field} className="w-full bg-zinc-900/50 border-white/5 focus:border-blue-500/50 focus:ring-0 rounded-xl transition-all h-10 font-mono text-sm" />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                        <FormField
                            control={form.control}
                            name="domain"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel className="text-xs uppercase tracking-wider font-semibold text-zinc-500">Custom Domain</FormLabel>
                                    <FormControl>
                                        <Input placeholder="app.example.com" {...field} className="w-full bg-zinc-900/50 border-white/5 focus:border-blue-500/50 focus:ring-0 rounded-xl transition-all h-10 text-sm" />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                    </div>

                    {error && (
                        <div className="rounded-xl border border-red-500/20 bg-red-500/10 p-4 animate-in fade-in zoom-in-95">
                            <div className="flex items-start gap-3">
                                <div className="p-1.5 rounded-full bg-red-500/20 shrink-0 mt-0.5">
                                    <div className="w-2 h-2 rounded-full bg-red-500" />
                                </div>
                                <div className="space-y-1">
                                    <h4 className="text-sm font-medium text-red-500">Deployment Failed</h4>
                                    <pre className="text-xs text-red-500/80 font-mono whitespace-pre-wrap overflow-x-auto">
                                        {error}
                                    </pre>
                                </div>
                            </div>
                        </div>
                    )}

                    <ShinyButton type="submit" disabled={isLoading} className="w-full py-4 text-base font-bold shadow-lg shadow-white/5 rounded-xl">
                        {isLoading ? (
                            <>
                                <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                                Deploying...
                            </>
                        ) : (
                            <>
                                <Play className="w-4 h-4 mr-2" />
                                Deploy Project
                            </>
                        )}
                    </ShinyButton>
                </form>
            </Form>
        </div>
    );
}
