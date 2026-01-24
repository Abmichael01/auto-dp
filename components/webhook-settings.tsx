
"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Eye, EyeOff, Copy, RefreshCw, Check } from "lucide-react";
import { toast } from "sonner";
import { rotateWebhookSecret } from "@/app/actions";

interface WebhookSettingsProps {
    projectName: string;
    initialSecret: string;
}

export function WebhookSettings({ projectName, initialSecret }: WebhookSettingsProps) {
    const [showSecret, setShowSecret] = useState(false);
    const [origin, setOrigin] = useState("");
    const [copyingUrl, setCopyingUrl] = useState(false);
    const [rotating, setRotating] = useState(false);

    useEffect(() => {
        setOrigin(window.location.origin);
    }, []);

    const webhookUrl = `${origin}/auto-dp-admin/api/webhooks/deploy`;

    const handleCopy = async (text: string, isUrl: boolean) => {
        try {
            // Try modern API first
            if (navigator.clipboard && window.isSecureContext) {
                await navigator.clipboard.writeText(text);
            } else {
                // Fallback for HTTP
                const textArea = document.createElement("textarea");
                textArea.value = text;
                textArea.style.position = "fixed";
                textArea.style.left = "-9999px";
                textArea.style.top = "0";
                document.body.appendChild(textArea);
                textArea.focus();
                textArea.select();
                try {
                    document.execCommand('copy');
                } catch (err) {
                    console.error('Fallback copy failed', err);
                    throw new Error('Copy failed');
                }
                document.body.removeChild(textArea);
            }

            if (isUrl) {
                setCopyingUrl(true);
                setTimeout(() => setCopyingUrl(false), 2000);
                toast.success("Webhook URL copied!");
            } else {
                toast.success("Secret copied to clipboard");
            }
        } catch (err) {
            toast.error("Failed to copy to clipboard");
        }
    };

    const handleRotate = async () => {
        setRotating(true);
        try {
            await rotateWebhookSecret(projectName);
            toast.success("Webhook secret rotated successfully");
        } catch (error) {
            toast.error("Failed to rotate secret");
        } finally {
            setRotating(false);
        }
    };

    return (
        <div className="space-y-4">
            <div className="space-y-2">
                <label className="text-xs uppercase text-muted-foreground font-semibold tracking-wider">Webhook URL</label>
                <div className="flex gap-2">
                    <Input
                        readOnly
                        value={webhookUrl}
                        className="bg-black/50 border-white/10 font-mono text-xs"
                    />
                    <Button
                        size="sm"
                        variant="outline"
                        className="border-white/10"
                        onClick={() => handleCopy(webhookUrl, true)}
                    >
                        {copyingUrl ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4 mr-2" />}
                        {copyingUrl ? "Copied" : "Copy"}
                    </Button>
                </div>
            </div>

            <div className="space-y-2">
                <label className="text-xs uppercase text-muted-foreground font-semibold tracking-wider">Webhook Secret</label>
                <div className="flex gap-2">
                    <Input
                        readOnly
                        type={showSecret ? "text" : "password"}
                        value={initialSecret}
                        className="bg-black/50 border-white/10 font-mono text-xs"
                    />
                    <Button
                        size="sm"
                        variant="outline"
                        className="border-white/10 w-24"
                        onClick={() => setShowSecret(!showSecret)}
                    >
                        {showSecret ? <EyeOff className="w-4 h-4 mr-2" /> : <Eye className="w-4 h-4 mr-2" />}
                        {showSecret ? "Hide" : "Reveal"}
                    </Button>

                    <Button
                        size="sm"
                        variant="outline"
                        className="border-white/10"
                        onClick={handleRotate}
                        disabled={rotating}
                    >
                        <RefreshCw className={`w-4 h-4 mr-2 ${rotating ? 'animate-spin' : ''}`} />
                        Rotate
                    </Button>
                </div>
                <p className="text-xs text-muted-foreground">
                    Add this URL and Secret to your GitHub Repository Settings -&gt; Webhooks.
                </p>
            </div>
        </div>
    );
}
