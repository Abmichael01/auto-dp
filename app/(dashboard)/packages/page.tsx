
"use client";

import { useState } from "react";
import { Search, Package, Terminal as TerminalIcon, Loader2, Play, Check, AlertCircle } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { toast } from "sonner";
import { searchPackages, installPackage, runCustomCommand } from "@/app/actions/packages";

export default function PackagesPage() {
    const [query, setQuery] = useState("");
    const [results, setResults] = useState<{ name: string, description: string }[]>([]);
    const [searching, setSearching] = useState(false);
    const [installing, setInstalling] = useState<string | null>(null);
    const [customCmd, setCustomCmd] = useState("");
    const [cmdLoading, setCmdLoading] = useState(false);
    const [cmdOutput, setCmdOutput] = useState("");

    const handleSearch = async () => {
        if (query.length < 2) return;
        setSearching(true);
        try {
            const res = await searchPackages(query);
            setResults(res);
        } finally {
            setSearching(false);
        }
    };

    const handleInstall = async (name: string) => {
        setInstalling(name);
        try {
            const res = await installPackage(name);
            if (res.success) toast.success(`${name} installed successfully`);
            else toast.error(`Failed to install ${name}: ${res.stderr}`);
        } catch (e: any) {
            toast.error(e.message);
        } finally {
            setInstalling(null);
        }
    };

    const handleRunCmd = async () => {
        if (!customCmd) return;
        setCmdLoading(true);
        try {
            const res = await runCustomCommand(customCmd);
            setCmdOutput(`$ ${customCmd}\n${res.stdout}\n${res.stderr}`);
            if (res.success) toast.success("Command executed");
            else toast.error("Command failed");
        } catch (e: any) {
            setCmdOutput(`Error: ${e.message}`);
        } finally {
            setCmdLoading(false);
        }
    };

    return (
        <div className="p-6 space-y-6 max-w-6xl mx-auto">
            <div className="flex flex-col gap-2">
                <h1 className="text-3xl font-bold tracking-tight">System Packages</h1>
                <p className="text-muted-foreground">Search and install system dependencies or run custom shell commands.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Search & Install Section */}
                <Card className="border-white/5 bg-black/40 backdrop-blur-xl">
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <Package className="w-5 h-5 text-blue-500" /> Package Manager
                        </CardTitle>
                        <CardDescription>Install binary packages via apt.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="flex gap-2">
                            <Input
                                placeholder="Search packages (e.g. redis, htop)..."
                                value={query}
                                onChange={e => setQuery(e.target.value)}
                                onKeyDown={e => e.key === 'Enter' && handleSearch()}
                                className="bg-white/5 border-white/10"
                            />
                            <Button onClick={handleSearch} disabled={searching} variant="secondary">
                                {searching ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                            </Button>
                        </div>

                        <ScrollArea className="h-[400px] rounded-md border border-white/5 p-2">
                            {results.length === 0 && !searching && (
                                <div className="h-full flex flex-col items-center justify-center text-zinc-600 gap-2 py-20">
                                    <Package className="w-10 h-10 opacity-20" />
                                    <span className="text-sm">No results found</span>
                                </div>
                            )}
                            <div className="space-y-2">
                                {results.map(pkg => (
                                    <div key={pkg.name} className="p-3 rounded-lg border border-white/5 bg-white/[0.02] flex items-center justify-between group hover:border-white/10 transition-colors">
                                        <div className="space-y-1">
                                            <p className="font-mono text-sm font-bold text-blue-400">{pkg.name}</p>
                                            <p className="text-xs text-zinc-500 line-clamp-1">{pkg.description}</p>
                                        </div>
                                        <Button
                                            size="sm"
                                            variant="ghost"
                                            onClick={() => handleInstall(pkg.name)}
                                            disabled={installing === pkg.name}
                                            className="opacity-0 group-hover:opacity-100 transition-opacity"
                                        >
                                            {installing === pkg.name ? <Loader2 className="w-3 h-3 animate-spin" /> : "Install"}
                                        </Button>
                                    </div>
                                ))}
                            </div>
                        </ScrollArea>
                    </CardContent>
                </Card>

                {/* Shell / Custom Command Section */}
                <Card className="border-white/5 bg-black/40 backdrop-blur-xl">
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <TerminalIcon className="w-5 h-5 text-green-500" /> Command Runner
                        </CardTitle>
                        <CardDescription>Execute shell commands directly on the server.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="flex gap-2">
                            <Input
                                placeholder="sudo systemctl status nginx..."
                                value={customCmd}
                                onChange={e => setCustomCmd(e.target.value)}
                                onKeyDown={e => e.key === 'Enter' && handleRunCmd()}
                                className="bg-black border-zinc-800 font-mono text-xs"
                            />
                            <Button onClick={handleRunCmd} disabled={cmdLoading} className="bg-zinc-800 hover:bg-zinc-700">
                                {cmdLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
                            </Button>
                        </div>

                        <div className="h-[400px] rounded-md bg-black border border-zinc-800 p-4 font-mono text-xs overflow-auto">
                            <pre className="text-zinc-400 whitespace-pre-wrap">
                                {cmdOutput || "Terminal output will appear here..."}
                            </pre>
                        </div>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
