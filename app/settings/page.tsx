'use client';

import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import * as z from "zod"
import { authenticateGitHubAction } from '../actions';
import { ShinyButton } from '@/components/shiny-button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ArrowLeft, Loader2, Save, Github } from 'lucide-react';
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

const formSchema = z.object({
  token: z.string().min(1, "Token is required"),
})

export default function SettingsPage() {
    const router = useRouter();
    const [isLoading, setIsLoading] = useState(false);
    const [status, setStatus] = useState<{success: boolean, message: string} | null>(null);

    const form = useForm<z.infer<typeof formSchema>>({
        resolver: zodResolver(formSchema),
        defaultValues: {
            token: "",
        },
    })

    async function onSubmit(values: z.infer<typeof formSchema>) {
        setIsLoading(true);
        setStatus(null);
        
        const result = await authenticateGitHubAction(values.token);
        
        if (result.success) {
            setStatus({ success: true, message: "Successfully authenticated with GitHub!" });
            form.reset();
            router.refresh();
        } else {
            setStatus({ success: false, message: result.message || "Failed to authenticate" });
        }
        setIsLoading(false);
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
                        <CardTitle className="text-2xl flex items-center gap-3">
                            <Github className="w-6 h-6" />
                            GitHub Authentication
                        </CardTitle>
                        <CardDescription>
                            Provide a Personal Access Token (PAT) with `repo` scope to enable private repository deployments.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <Form {...form}>
                            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                                <FormField
                                    control={form.control}
                                    name="token"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Personal Access Token</FormLabel>
                                            <FormControl>
                                                <Input type="password" placeholder="ghp_..." {...field} className="w-full bg-white/5 border-white/10 rounded-lg font-mono focus-visible:ring-1 focus-visible:ring-white/20" />
                                            </FormControl>
                                            <FormDescription>
                                                Generate one at <a href="https://github.com/settings/tokens" target="_blank" className="text-white hover:underline">github.com/settings/tokens</a> (Classic).
                                            </FormDescription>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                                
                                {status && (
                                    <div className={`p-3 border rounded-lg text-sm ${status.success ? 'bg-green-500/10 border-green-500/20 text-green-500' : 'bg-red-500/10 border-red-500/20 text-red-500'}`}>
                                        {status.message}
                                    </div>
                                )}

                                <ShinyButton type="submit" disabled={isLoading} className="w-full">
                                    {isLoading ? (
                                        <>
                                            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                            Authenticating...
                                        </>
                                    ) : (
                                        <>
                                            <Save className="w-4 h-4 mr-2" />
                                            Save Token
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
