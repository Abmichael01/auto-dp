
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export function PlatformSettings() {
    const [configs, setConfigs] = useState<{ name: string, domain: string }[]>([]);
    const [open, setOpen] = useState(false);
    const [value, setValue] = useState("");
    const [customUrl, setCustomUrl] = useState("");
    const [sslEmail, setSslEmail] = useState("");
    const [loading, setLoading] = useState(false);
    const [status, setStatus] = useState<any>(null);

    const [users, setUsers] = useState<any[]>([]);
    const [selectedUser, setSelectedUser] = useState("deployer");
    const [newUserOpen, setNewUserOpen] = useState(false);
    const [newUsername, setNewUsername] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [creatingUser, setCreatingUser] = useState(false);

    useEffect(() => {
        listNginxConfigs().then(setConfigs);
        getPlatformSettings().then((s: any) => {
            if (s.appUrl) setCustomUrl(s.appUrl);
            if (s.sslEmail) setSslEmail(s.sslEmail);
            if (s.PLATFORM_USER) setSelectedUser(s.PLATFORM_USER);
        });
        fetch('/api/system/users').then(r => r.json()).then(d => {
            if (d.users) setUsers(d.users);
        });
    }, []);

    async function onSave() {
        setLoading(true);
        setStatus(null);
        let url = customUrl;
        if (url && !url.startsWith('http')) url = `https://${url}`;

        // Save standard settings
        const res = await savePlatformSettings({ appUrl: url, sslEmail });

        // Save platform user
        try {
            await fetch('/api/system/config', {
                method: 'POST',
                body: JSON.stringify({ key: 'PLATFORM_USER', value: selectedUser })
            });
        } catch (e) {
            console.error("Failed to save platform user", e);
        }

        if (res.success) setStatus({ success: true, message: "Settings saved!" });
        else setStatus({ success: false, message: res.error });
        setLoading(false);
    }

    async function handleCreateUser() {
        if (!newUsername || !newPassword) return;
        setCreatingUser(true);
        try {
            const res = await fetch('/api/system/users', {
                method: 'POST',
                body: JSON.stringify({ username: newUsername, sudoPassword: newPassword })
            });
            const data = await res.json();
            if (data.success) {
                toast.success(`User ${newUsername} created!`);
                setNewUserOpen(false);
                setNewUsername("");
                setNewPassword("");
                // Refresh list
                const usersRes = await fetch('/api/system/users');
                const usersData = await usersRes.json();
                if (usersData.users) {
                    setUsers(usersData.users);
                    setSelectedUser(newUsername); // Auto select new user
                }
            } else {
                toast.error(data.error || "Failed to create user");
            }
        } catch (e) {
            toast.error("Error creating user");
        }
        setCreatingUser(false);
    }

    return (
        <Card className="border-white/10 bg-black/50 backdrop-blur-xl">
            <CardHeader>
                <CardTitle className="text-2xl">Platform Configuration</CardTitle>
                <CardDescription>Configure public URL, SSL, and System User.</CardDescription>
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
                <div className="space-y-2">
                    <Label>System User (Runs Deployments)</Label>
                    <div className="flex gap-2 items-center">
                        <Select value={selectedUser} onValueChange={setSelectedUser}>
                            <SelectTrigger className="w-full bg-white/5 border-white/10">
                                <SelectValue placeholder="Select user" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="deployer">deployer (default)</SelectItem>
                                {users.map(u => (
                                    <SelectItem key={u.username} value={u.username}>{u.username} (UID: {u.uid})</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        <Popover open={newUserOpen} onOpenChange={setNewUserOpen}>
                            <PopoverTrigger asChild>
                                <Button variant="secondary">Create User</Button>
                            </PopoverTrigger>
                            <PopoverContent className="w-80">
                                <div className="space-y-4">
                                    <h4 className="font-medium leading-none">Create System User</h4>
                                    <p className="text-sm text-muted-foreground">User will be created with home directory.</p>
                                    <div className="space-y-2">
                                        <Label htmlFor="username">Username</Label>
                                        <Input
                                            id="username"
                                            value={newUsername}
                                            onChange={(e) => setNewUsername(e.target.value)}
                                            placeholder="e.g. devops"
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <Label htmlFor="sudoPass">Sudo/Root Password</Label>
                                        <Input
                                            id="sudoPass"
                                            type="password"
                                            value={newPassword}
                                            onChange={(e) => setNewPassword(e.target.value)}
                                            placeholder="Required for permission"
                                        />
                                    </div>
                                    <Button onClick={handleCreateUser} disabled={creatingUser || !newUsername} className="w-full">
                                        {creatingUser && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                        Create User
                                    </Button>
                                </div>
                            </PopoverContent>
                        </Popover>
                    </div>
                    <p className="text-xs text-muted-foreground">The platform will execute deployment commands as this user.</p>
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
