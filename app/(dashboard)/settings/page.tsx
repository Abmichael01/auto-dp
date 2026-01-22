import { GithubSettings } from "@/components/github-settings";
import { PlatformSettings } from "@/components/platform-settings";
import { SmtpSettings } from "@/components/smtp-settings";
import { ArrowLeft, Globe, Github, Mail, Shield } from "lucide-react";
import Link from "next/link";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export default function SettingsPage() {
    return (
        <div className="flex flex-col p-6 max-w-6xl mx-auto w-full min-h-screen">
            <Link href="/" className="text-muted-foreground hover:text-foreground flex items-center gap-2 text-sm transition-colors w-fit mb-8">
                <ArrowLeft className="w-4 h-4" />
                Back to Dashboard
            </Link>

            <div className="flex-1">
                <h1 className="text-3xl font-bold mb-6 tracking-tight">Settings</h1>

                <Tabs defaultValue="platform" orientation="vertical" className="flex flex-col md:flex-row gap-8">
                    <aside className="w-full md:w-64 shrink-0">
                        <TabsList className="flex flex-col h-auto bg-transparent p-0 gap-1 w-full items-stretch">
                            <TabsTrigger
                                value="platform"
                                className="justify-start px-4 py-3 data-[state=active]:bg-white/10 data-[state=active]:text-white hover:bg-white/5 transition-colors text-zinc-400"
                            >
                                <Globe className="w-4 h-4 mr-2" /> Platform
                            </TabsTrigger>
                            <TabsTrigger
                                value="github"
                                className="justify-start px-4 py-3 data-[state=active]:bg-white/10 data-[state=active]:text-white hover:bg-white/5 transition-colors text-zinc-400"
                            >
                                <Github className="w-4 h-4 mr-2" /> GitHub
                            </TabsTrigger>
                            <TabsTrigger
                                value="smtp"
                                className="justify-start px-4 py-3 data-[state=active]:bg-white/10 data-[state=active]:text-white hover:bg-white/5 transition-colors text-zinc-400"
                            >
                                <Mail className="w-4 h-4 mr-2" /> SMTP / Email
                            </TabsTrigger>
                        </TabsList>
                    </aside>

                    <div className="flex-1 min-w-0">
                        <TabsContent value="platform" className="mt-0 space-y-4 animate-in fade-in slide-in-from-right-4 duration-300">
                            <PlatformSettings />
                        </TabsContent>

                        <TabsContent value="github" className="mt-0 space-y-4 animate-in fade-in slide-in-from-right-4 duration-300">
                            <GithubSettings />
                        </TabsContent>

                        <TabsContent value="smtp" className="mt-0 space-y-4 animate-in fade-in slide-in-from-right-4 duration-300">
                            <SmtpSettings />
                        </TabsContent>
                    </div>
                </Tabs>
            </div>
        </div>
    );
}
