
"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ShieldCheck, Globe, AlertTriangle, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { checkDomainDns, enableProjectSsl } from "@/app/actions";

interface SslManagerProps {
  projectName: string;
  domain?: string; // Optional, if we can parse it passed down
}

export function SslManager({ projectName, domain: initialDomain }: SslManagerProps) {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [checkingDns, setCheckingDns] = useState(false);
  const [dnsStatus, setDnsStatus] = useState<{valid: boolean, ip?: string} | null>(null);

  const handleCheckDns = async () => {
      // detailed interactive check not fully implemented here as we need to parse config/domain
      // simpler: just rely on the server action inside enableProjectSsl or add a manual check if user inputs domain
  };

  const handleEnableSsl = async () => {
    if (!email) {
        toast.error("Please enter an email for Let's Encrypt notifications.");
        return;
    }
    
    setLoading(true);
    const toastId = toast.loading("Verifying DNS and requesting certificate...");

    try {
        const res = await enableProjectSsl(projectName, email);
        if (res.success) {
            toast.success("SSL Certificate installed successfully! Site is now HTTPS.", { id: toastId });
        } else {
            toast.error(`SSL Setup Failed: ${res.error}`, { id: toastId, duration: 8000 });
        }
    } catch (e: any) {
        toast.error(`Error: ${e.message}`, { id: toastId });
    } finally {
        setLoading(false);
    }
  };

  return (
    <div className="space-y-4">
        <div className="flex flex-col gap-2">
            <h3 className="text-sm font-medium text-white flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-green-400" />
                SSL Configuration (Let's Encrypt)
            </h3>
            <p className="text-xs text-muted-foreground">
                Automatically secure your site with HTTPS. 
                <br />
                <span className="text-yellow-400/80 flex items-center gap-1 mt-1">
                    <AlertTriangle className="w-3 h-3" />
                    Ensure your domain DNS points to this server IP before proceeding.
                </span>
            </p>
        </div>

        <div className="flex gap-2">
            <Input 
                placeholder="admin@example.com (Required for expiry alerts)" 
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="bg-black/50 border-white/10 text-xs"
                disabled={loading}
            />
            <Button 
                onClick={handleEnableSsl}
                disabled={loading || !email}
                className="bg-white text-black hover:bg-white/90 whitespace-nowrap"
            >
                {loading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <ShieldCheck className="w-4 h-4 mr-2" />}
                {loading ? "Installing..." : "Enable HTTPS"}
            </Button>
        </div>
    </div>
  );
}
