
'use client';

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Check, ChevronsUpDown, Loader2, Save, RotateCw } from 'lucide-react';
import { ShinyButton } from '@/components/shiny-button';
import { listNginxConfigs, getPlatformSettings, savePlatformSettings, restartPlatformAction } from '@/app/actions';
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem } from "@/components/ui/command"
import { cn } from "@/lib/utils";
import { toast } from 'sonner';

export function PlatformSettings() {
    const [configs, setConfigs] = useState<{ name: string, domain: string }[]>([]);
    const [open, setOpen] = useState(false);
    const [value, setValue] = useState("");
    const [customUrl, setCustomUrl] = useState("");
    const [sslEmail, setSslEmail] = useState("");
    const [loading, setLoading] = useState(false);
    const [status, setStatus] = useState<any>(null);

    useEffect(() => {
        listNginxConfigs().then(setConfigs);
        getPlatformSettings().then((s: any) => {
            if (s.appUrl) setCustomUrl(s.appUrl);
            if (s.sslEmail) setSslEmail(s.sslEmail);
        });
    }, []);

    async function onSave() {
        setLoading(true);
        setStatus(null);
        let url = customUrl;
        if (url && !url.startsWith('http')) url = `https://${url}`;
        const res = await savePlatformSettings({ appUrl: url, sslEmail });
        if (res.success) setStatus({ success: true, message: "Settings saved!" });
        else setStatus({ success: false, message: res.error });
        setLoading(false);
    }

    return (
        <Card className="border-white/10 bg-black/50 backdrop-blur-xl">
            <CardHeader>
                <CardTitle className="text-2xl">Platform Configuration</CardTitle>
                <CardDescription>Configure public URL and SSL details.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
                <div className="space-y-2">
                    <Label>Public URL</Label>
                    <div className="flex gap-2">
                        <Popover open={open} onOpenChange={setOpen}>
                            <PopoverTrigger asChild>
                                <Button variant="outline" className="w-[200px] justify-between bg-white/5 border-white/10">
                                    {value ? configs.find((c) => c.name === value)?.domain : "Select domain..."}
                                    <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                                </Button>
                            </PopoverTrigger>
                            <PopoverContent className="w-[200px] p-0"><Command>
                                <CommandInput placeholder="Search domain..." /><CommandEmpty>No domain found.</CommandEmpty>
                                <CommandGroup>{configs.map((c) => (
                                    <CommandItem key={c.name} onSelect={(v) => { setValue(v === value ? "" : v); setCustomUrl(`https://${configs.find(it => it.name === v)?.domain}`); setOpen(false) }}>
                                        <Check className={cn("mr-2 h-4 w-4", value === c.name ? "opacity-100" : "opacity-0")} />
                                        <span className="truncate">{c.domain}</span>
                                    </CommandItem>
                                ))}</CommandGroup></Command>
                            </PopoverContent>
                        </Popover>
                        <Input value={customUrl} onChange={(e) => setCustomUrl(e.target.value)} placeholder="https://..." className="flex-1 bg-white/5 border-white/10" />
                    </div>
                </div>
                <div className="space-y-2">
                    <Label>SSL Email</Label>
                    <Input value={sslEmail} onChange={(e) => setSslEmail(e.target.value)} placeholder="admin@..." className="bg-white/5 border-white/10" />
                </div>
                {status && <div className={`p-3 rounded-lg text-sm ${status.success ? 'text-green-500 bg-green-500/10' : 'text-red-500 bg-red-500/10'}`}>{status.message}</div>}
                <ShinyButton onClick={onSave} disabled={loading} className="w-full">
                    {loading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Save className="w-4 h-4 mr-2" />} Save Settings
                </ShinyButton>
                <div className="pt-4 border-t border-white/10">
                    <Label className="text-muted-foreground mb-2 block">Danger Zone</Label>
                    <RestartButton />
                </div>
            </CardContent>
        </Card>
    );
}

function RestartButton() {
    const [loading, setLoading] = useState(false);
    async function handleRestart() {
        if (!confirm("Restart platform?")) return;
        setLoading(true);
        toast.info("Restarting...");
        try { await restartPlatformAction(); setTimeout(() => window.location.reload(), 5000); }
        catch (e) { toast.error("Failed"); setLoading(false); }
    }
    return (
        <Button variant="destructive" onClick={handleRestart} disabled={loading} className="w-full bg-red-500/10 text-red-500 hover:bg-red-500/20 border-red-500/20 shadow-none">
            <RotateCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} /> {loading ? "Restarting..." : "Restart Service"}
        </Button>
    )
}
