
"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { PasswordInput } from '@/components/ui/password-input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Save, Loader2, Mail } from 'lucide-react';
import { getPlatformSettings, savePlatformSettings } from '@/app/actions';
import { ShinyButton } from '@/components/shiny-button';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"

export function SmtpSettings() {
    const [config, setConfig] = useState({
        host: "",
        port: "587",
        user: "",
        pass: "",
        from: "",
        secure: false
    });
    const [platformEmail, setPlatformEmail] = useState("");
    const [loading, setLoading] = useState(false);
    const [status, setStatus] = useState<any>(null);
    const [provider, setProvider] = useState("custom");

    useEffect(() => {
        getPlatformSettings().then((s: any) => {
            setConfig({
                host: s.smtpHost || "",
                port: s.smtpPort || "587",
                user: s.smtpUser || "",
                pass: s.smtpPass || "",
                from: s.smtpFrom || "",
                secure: s.smtpSecure === "true"
            });
            if (s.sslEmail) setPlatformEmail(s.sslEmail);

            // Detect provider
            if (s.smtpHost === "smtp.gmail.com") setProvider("gmail");
        });
    }, []);

    const handleChange = (key: string, value: any) => {
        setConfig(prev => ({ ...prev, [key]: value }));
    };

    const handleProviderChange = (val: string) => {
        setProvider(val);
        if (val === 'gmail') {
            setConfig(prev => ({
                ...prev,
                host: "smtp.gmail.com",
                port: "587",
                secure: false, // StartTLS
                user: prev.user || platformEmail || "", // Auto-fill
                from: prev.from || platformEmail || ""
            }));
        }
    };

    async function onSave() {
        setLoading(true);
        setStatus(null);
        try {
            const res = await savePlatformSettings({
                smtpHost: config.host,
                smtpPort: config.port,
                smtpUser: config.user,
                smtpPass: config.pass,
                smtpFrom: config.from,
                smtpSecure: String(config.secure)
            });

            if (res.success) setStatus({ success: true, message: "SMTP settings saved!" });
            else setStatus({ success: false, message: res.error });
        } catch (e: any) {
            setStatus({ success: false, message: e.message });
        }
        setLoading(false);
    }

    return (
        <Card className="border-white/10 bg-black/50 backdrop-blur-xl">
            <CardHeader>
                <CardTitle className="text-2xl flex items-center gap-2">
                    <Mail className="w-6 h-6" /> SMTP Configuration
                </CardTitle>
                <CardDescription>Configure email settings for system notifications.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                <div className="space-y-2">
                    <Label>Provider Preset</Label>
                    <Select value={provider} onValueChange={handleProviderChange}>
                        <SelectTrigger className="w-full bg-white/5 border-white/10">
                            <SelectValue placeholder="Select provider" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="custom">Custom SMTP</SelectItem>
                            <SelectItem value="gmail">Gmail (App Password)</SelectItem>
                        </SelectContent>
                    </Select>
                </div>

                <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                        <Label>Host</Label>
                        <Input
                            value={config.host}
                            onChange={(e) => handleChange("host", e.target.value)}
                            placeholder="smtp.gmail.com"
                            className="bg-white/5 border-white/10"
                        />
                    </div>
                    <div className="space-y-2">
                        <Label>Port</Label>
                        <Input
                            value={config.port}
                            onChange={(e) => handleChange("port", e.target.value)}
                            placeholder="587"
                            className="bg-white/5 border-white/10"
                        />
                    </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                        <Label>Username</Label>
                        <Input
                            value={config.user}
                            onChange={(e) => handleChange("user", e.target.value)}
                            placeholder="email@example.com"
                            className="bg-white/5 border-white/10"
                        />
                        {provider === 'gmail' && platformEmail && !config.user && (
                            <div className="text-[10px] text-blue-400 cursor-pointer hover:underline" onClick={() => handleChange("user", platformEmail)}>
                                Use Platform Email ({platformEmail})
                            </div>
                        )}
                    </div>
                    <div className="space-y-2">
                        <Label>Password</Label>
                        <PasswordInput
                            value={config.pass}
                            onChange={(e) => handleChange("pass", e.target.value)}
                            placeholder={provider === 'gmail' ? "App Password (required for Gmail)" : "Password"}
                            className="bg-white/5 border-white/10"
                        />
                    </div>
                </div>

                <div className="space-y-2">
                    <Label>From Address</Label>
                    <Input
                        value={config.from}
                        onChange={(e) => handleChange("from", e.target.value)}
                        placeholder="System <system@example.com>"
                        className="bg-white/5 border-white/10"
                    />
                </div>

                <div className="flex items-center justify-between p-2 rounded bg-white/5 border border-white/10">
                    <Label>Secure Connection (SSL/TLS)</Label>
                    <input
                        type="checkbox"
                        checked={config.secure}
                        onChange={(e) => handleChange("secure", e.target.checked)}
                        className="w-4 h-4 rounded border-white/10 bg-black accent-white"
                    />
                </div>

                {status && <div className={`p-3 rounded-lg text-sm ${status.success ? 'text-green-500 bg-green-500/10' : 'text-red-500 bg-red-500/10'}`}>{status.message}</div>}

                <ShinyButton onClick={onSave} disabled={loading} className="w-full">
                    {loading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Save className="w-4 h-4 mr-2" />} Save SMTP Settings
                </ShinyButton>
            </CardContent>
        </Card>
    );
}
