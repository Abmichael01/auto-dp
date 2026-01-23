'use client';

import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import * as z from "zod"
import { deployApp } from '@/app/actions';
import { ShinyButton } from '@/components/shiny-button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ArrowLeft, Loader2, Play } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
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
import { cn } from "@/lib/utils";

const formSchema = z.object({
    name: z.string().min(2, {
        message: "App name must be at least 2 characters.",
    }).regex(/^[a-z0-9-]+$/, {
        message: "App name must be lowercase, alphanumeric, and dashes only.",
    }),
    repoUrl: z.string().url({
        message: "Please enter a valid Git URL.",
    }),
    preset: z.string(),
    subdirectory: z.string().optional().refine(
        (val) => !val || val.startsWith('/'),
        { message: "Subdirectory must start with / (e.g., /frontend)" }
    ),
    startCommand: z.string().optional(),
    domain: z.string().optional(),
})

type FormValues = z.infer<typeof formSchema>

export default function DeployPage() {
    const router = useRouter();
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState("");

    const form = useForm<any>({
        // @ts-ignore
        resolver: zodResolver(formSchema),
        defaultValues: {
            name: "",
            repoUrl: "",
            preset: "other",
            subdirectory: "",
            startCommand: "",
            domain: ""
        },
    })

    async function onSubmit(values: any) {
        setIsLoading(true);
        setError("");

        const formData = new FormData();
        formData.append('name', values.name);
        formData.append('repoUrl', values.repoUrl);
        formData.append('preset', values.preset);
        if (values.subdirectory) formData.append('subdirectory', values.subdirectory);
        if (values.startCommand) formData.append('startCommand', values.startCommand);
        if (values.domain) formData.append('domain', values.domain);

        const result = await deployApp(null, formData);

        if (result.success) {
            router.push('/dashboard');
        } else {
            setError(result.message || "Something went wrong");
            setIsLoading(false);
        }
    }

    return (
        <div className="flex flex-col items-center justify-center p-4 max-w-2xl mx-auto w-full">
            <div className="w-full space-y-6">
                <Link href="/" className="text-muted-foreground hover:text-foreground flex items-center gap-2 text-sm transition-colors w-fit">
                    <ArrowLeft className="w-4 h-4" />
                    Back to Dashboard
                </Link>

                <Card className="border-white/10 bg-black/50 backdrop-blur-xl">
                    <CardHeader>
                        <CardTitle className="text-2xl">Deploy New Application</CardTitle>
                        <CardDescription>
                            Connect a Git repository to deploy instantly.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <Form {...form}>
                            {/* @ts-ignore */}
                            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <FormField
                                        control={form.control}
                                        name="name"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel>App Name</FormLabel>
                                                <FormControl>
                                                    <Input placeholder="my-app" {...field} className="w-full bg-white/5 border-white/10 rounded-lg focus-visible:ring-1 focus-visible:ring-white/20" />
                                                </FormControl>
                                                <FormDescription>Unique identifier for your app.</FormDescription>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />

                                    <FormField
                                        control={form.control}
                                        name="preset"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel>Preset</FormLabel>
                                                <Select onValueChange={field.onChange} defaultValue={field.value}>
                                                    <FormControl>
                                                        <SelectTrigger className="w-full bg-white/5 border-white/10 rounded-lg focus:ring-1 focus:ring-white/20">
                                                            <SelectValue placeholder="Select a preset" />
                                                        </SelectTrigger>
                                                    </FormControl>
                                                    <SelectContent>
                                                        <SelectItem value="nextjs">Next.js</SelectItem>
                                                        <SelectItem value="react">React / Vite</SelectItem>
                                                        <SelectItem value="vite">Vite</SelectItem>
                                                        <SelectItem value="django">Django</SelectItem>
                                                        <SelectItem value="other">Other</SelectItem>
                                                    </SelectContent>
                                                </Select>
                                                <FormDescription>Optimized build & start config.</FormDescription>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                </div>

                                <FormField
                                    control={form.control}
                                    name="repoUrl"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Git Repository</FormLabel>
                                            <FormControl>
                                                <Input placeholder="https://github.com/..." {...field} className="w-full bg-white/5 border-white/10 rounded-lg font-mono text-sm" />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />

                                <FormField
                                    control={form.control}
                                    name="subdirectory"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Project Path <span className="text-muted-foreground text-xs">(Optional)</span></FormLabel>
                                            <FormControl>
                                                <Input placeholder="/frontend" {...field} className="w-full bg-white/5 border-white/10 rounded-lg font-mono" />
                                            </FormControl>
                                            <FormDescription>For monorepos: path to subdirectory (e.g., /api, /web)</FormDescription>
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
                                                <FormLabel>Start Command</FormLabel>
                                                <FormControl>
                                                    <Input placeholder="(Optional)" {...field} className="w-full bg-white/5 border-white/10 rounded-lg font-mono" />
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
                                                <FormLabel>Domain</FormLabel>
                                                <FormControl>
                                                    <Input placeholder="app.example.com" {...field} className="w-full bg-white/5 border-white/10 rounded-lg" />
                                                </FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                </div>



                                {error && (
                                    <div className="rounded-lg border border-red-500/20 bg-red-500/10 p-4">
                                        <div className="flex items-start gap-3">
                                            <div className="p-1 rounded-full bg-red-500/20 shrink-0">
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

                                <ShinyButton type="submit" disabled={isLoading} className="w-full">
                                    {isLoading ? (
                                        <>
                                            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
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
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
