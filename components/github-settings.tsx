
'use client';

import { useState } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import * as z from "zod"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { PasswordInput } from '@/components/ui/password-input';
import { Github, Loader2, Save } from 'lucide-react';
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form"
import { ShinyButton } from '@/components/shiny-button';
import { savePlatformSettings } from "@/app/actions/settings";
import { useRouter } from "next/navigation";

const formSchema = z.object({
    token: z.string().min(1, "Token is required"),
})

export function GithubSettings() {
    const [isLoading, setIsLoading] = useState(false);
    const [status, setStatus] = useState<{ success: boolean, message: string } | null>(null);
    const router = useRouter();

    const form = useForm<z.infer<typeof formSchema>>({
        resolver: zodResolver(formSchema),
        defaultValues: { token: "" },
    })

    async function onSubmit(values: z.infer<typeof formSchema>) {
        setIsLoading(true);
        setStatus(null);
        try {
            const result = await savePlatformSettings({ githubToken: values.token });
            if (result.success) {
                setStatus({ success: true, message: "Token saved!" });
                form.reset();
                router.refresh();
            } else {
                setStatus({ success: false, message: "Failed to save token" });
            }
        } catch (e: any) { setStatus({ success: false, message: e.message }); }
        setIsLoading(false);
    }

    return (
        <Card className="border-white/10 bg-black/50 backdrop-blur-xl">
            <CardHeader>
                <CardTitle className="text-2xl flex items-center gap-3">
                    <Github className="w-6 h-6" /> GitHub Authentication
                </CardTitle>
                <CardDescription>
                    Provide a Personal Access Token (PAT) for private repo access.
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
                                        <PasswordInput placeholder="ghp_..." {...field} className="bg-white/5 border-white/10" />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                        {status && <div className={`p-3 rounded-lg text-sm ${status.success ? 'text-green-500 bg-green-500/10' : 'text-red-500 bg-red-500/10'}`}>{status.message}</div>}
                        <ShinyButton type="submit" disabled={isLoading} className="w-full">
                            {isLoading ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
                            Save Token
                        </ShinyButton>
                    </form>
                </Form>
            </CardContent>
        </Card>
    );
}
