"use client";

import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Database, Zap, Shield, Key, Copy, Table } from "lucide-react";
import Link from "next/link";
import { DeleteDatabaseDialog } from "@/components/delete-database-dialog";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";

interface ServiceCardProps {
    name: string;
    type: 'postgres' | 'redis';
    details: string;
    uri: string;
    manageUrl?: string;
}

export function ServiceCard({ name, type, details, uri, manageUrl }: ServiceCardProps) {
    const copyToClipboard = () => {
        navigator.clipboard.writeText(uri);
        toast.success("Connection string copied to clipboard!");
    };

    return (
        <Card className="bg-zinc-950 border-white/5 overflow-hidden hover:border-white/10 transition-all group relative rounded-2xl shadow-2xl">
            <CardHeader className="pb-3">
                <div className="flex justify-between items-start">
                    <div className="flex items-center gap-3">
                        <div className={`p-2.5 rounded-xl ${type === 'postgres' ? 'bg-blue-500/10 text-blue-400' : 'bg-red-500/10 text-red-500'}`}>
                            {type === 'postgres' ? <Database className="w-5 h-5" /> : <Zap className="w-5 h-5 fill-current" />}
                        </div>
                        <div>
                            <CardTitle className="text-lg font-bold tracking-tight text-white">{name}</CardTitle>
                            <CardDescription className="font-mono text-[10px] mt-0.5 text-zinc-500 uppercase flex items-center gap-1.5">
                                {details}
                                <Shield className="w-3 h-3 text-green-500/50" />
                            </CardDescription>
                        </div>
                    </div>
                    <DeleteDatabaseDialog dbName={name} type={type} />
                </div>
            </CardHeader>
            <CardContent className="pb-4">
                <div className="space-y-4">
                    <div className="space-y-2">
                        <div className="flex items-center justify-between px-1">
                            <label className="text-[10px] text-zinc-500 font-bold uppercase tracking-widest flex items-center gap-1.5">
                                <Key className="w-3 h-3" /> External URI
                            </label>
                            <Badge variant="outline" className="text-[9px] bg-green-500/5 text-green-500 border-green-500/10 h-4 py-0 tracking-tighter">SSL/TLS REQUIRED</Badge>
                        </div>
                        <div className="relative group/uri">
                            <div className="p-3 bg-black/60 rounded-xl border border-white/5 font-mono text-[10px] text-zinc-400 break-all pr-12 leading-relaxed min-h-[64px] flex items-center">
                                {uri}
                            </div>
                            <Button
                                variant="ghost"
                                size="icon"
                                className="absolute right-2.5 top-1/2 -translate-y-1/2 h-8 w-8 text-zinc-500 hover:text-white hover:bg-white/10 transition-all opacity-0 group-hover/uri:opacity-100 backdrop-blur-sm"
                                onClick={copyToClipboard}
                            >
                                <Copy className="w-3.5 h-3.5" />
                            </Button>
                        </div>
                    </div>
                    {manageUrl && (
                        <Link href={manageUrl} className="block group/link">
                            <Button variant="outline" className="w-full bg-white/5 hover:bg-white/10 border-white/5 text-xs h-10 rounded-xl group-hover/link:border-white/10 transition-all font-semibold text-zinc-300">
                                <Table className="w-3.5 h-3.5 mr-2 text-zinc-500 group-hover/link:text-blue-400 transition-colors" />
                                Browse Tables
                            </Button>
                        </Link>
                    )}
                </div>
            </CardContent>
            {/* Ambient Background Glow */}
            <div className={`absolute -top-10 -right-10 w-40 h-40 blur-[100px] -z-10 opacity-10 transition-opacity group-hover:opacity-30 pointer-events-none rounded-full ${type === 'postgres' ? 'bg-blue-600' : 'bg-red-600'}`} />
        </Card>
    );
}
