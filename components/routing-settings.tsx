"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Globe, ArrowRight, CornerDownRight, Loader2, CheckCircle, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import { checkDomainAvailability, configureDomain } from "@/app/actions/projects";
import { Label } from "@/components/ui/label";
// import { Alert, AlertDescription } from "@/components/ui/alert";

interface RoutingSettingsProps {
    projectId: string;
    projectName: string;
    initialDomain?: string;
}

export function RoutingSettings({ projectId, projectName, initialDomain }: RoutingSettingsProps) {
    const [domain, setDomain] = useState(initialDomain || "");
    const [status, setStatus] = useState<'idle' | 'checking' | 'available' | 'taken' | 'self'>('idle');
    const [ownerName, setOwnerName] = useState<string | null>(null);
    const [mountPath, setMountPath] = useState("");
    const [isMounting, setIsMounting] = useState(false);
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        if (!domain || domain === initialDomain) {
            setStatus('idle');
            return;
        }

        const timer = setTimeout(async () => {
            setStatus('checking');
            try {
                const res = await checkDomainAvailability(domain);
                if (res.available) {
                    setStatus('available');
                    setIsMounting(false);
                } else {
                    if (res.ownerId === projectId) {
                        setStatus('self');
                    } else {
                        setStatus('taken');
                        setOwnerName(res.ownerName || "Another project");
                        setIsMounting(true); // Default to prompt mounting
                    }
                }
            } catch {
                setStatus('idle');
            }
        }, 600);

        return () => clearTimeout(timer);
    }, [domain, initialDomain, projectId]);

    const handleSave = async () => {
        setSaving(true);
        const toastId = toast.loading("Configuring routing...");

        try {
            const res = await configureDomain(projectId, domain, isMounting && mountPath ? mountPath : undefined);
            if (res.success) {
                toast.success("Routing updated successfully", { id: toastId });
            } else {
                toast.error(res.message || "Failed to update routing", { id: toastId });
            }
        } catch (e: any) {
            toast.error(e.message, { id: toastId });
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="space-y-4">
            <div className="flex flex-col gap-2">
                <h3 className="text-sm font-medium text-white flex items-center gap-2">
                    <Globe className="w-4 h-4 text-blue-400" />
                    Domain & Routing
                </h3>
                <p className="text-xs text-muted-foreground">
                    Connect a custom domain or mount this app as a sub-path of another project.
                </p>
            </div>

            <div className="space-y-4">
                <div className="relative">
                    <Input
                        placeholder="example.com"
                        value={domain}
                        onChange={(e) => setDomain(e.target.value)}
                        className={`bg-black/50 border-white/10 ${status === 'taken' ? 'border-yellow-500/50' : status === 'available' ? 'border-green-500/50' : ''}`}
                    />
                    {status === 'checking' && (
                        <div className="absolute right-3 top-2.5">
                            <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />
                        </div>
                    )}
                    {status === 'available' && (
                        <div className="absolute right-3 top-2.5">
                            <CheckCircle className="w-4 h-4 text-green-500" />
                        </div>
                    )}
                </div>

                {/* Status Messages */}
                {status === 'taken' && (
                    <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-md p-3 space-y-3 animate-in fade-in slide-in-from-top-1">
                        <div className="flex items-start gap-2">
                            <AlertCircle className="w-4 h-4 text-yellow-400 mt-0.5 shrink-0" />
                            <div className="text-sm">
                                <span className="font-medium text-yellow-200">Domain Managed by {ownerName}</span>
                                <p className="text-xs text-yellow-100/70 mt-1">
                                    You can mount this application as a sub-path (e.g., /api) under {domain}.
                                </p>
                            </div>
                        </div>

                        {isMounting && (
                            <div className="flex items-center gap-2 ml-6">
                                <CornerDownRight className="w-4 h-4 text-zinc-500" />
                                <div className="flex-1 flex items-center gap-2">
                                    <span className="text-sm text-zinc-400 font-mono">{domain}</span>
                                    <Input
                                        placeholder="/app"
                                        className="h-8 w-32 font-mono bg-black/30 border-white/10"
                                        value={mountPath}
                                        onChange={(e) => setMountPath(e.target.value)}
                                    />
                                </div>
                            </div>
                        )}
                    </div>
                )}

                {status === 'available' && domain && (
                    <div className="bg-green-500/10 border border-green-500/20 rounded-md p-3 flex items-start gap-2">
                        <CheckCircle className="w-4 h-4 text-green-400 mt-0.5" />
                        <div className="text-green-200 ml-2 text-xs pt-0.5">
                            Domain available. Use as primary domain.
                        </div>
                    </div>
                )}

                <Button
                    onClick={handleSave}
                    disabled={saving || (status === 'taken' && !mountPath) || (status === 'checking')}
                    className="w-full bg-white text-black hover:bg-white/90"
                >
                    {saving ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <ArrowRight className="w-4 h-4 mr-2" />}
                    Save Configuration
                </Button>
            </div>
        </div>
    );
}
