
"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Save, AlertCircle, CheckCircle } from "lucide-react";
import { toast } from "sonner";
import { saveNginxConfig } from "@/app/actions";

interface NginxEditorProps {
  projectName: string;
  initialConfig: string;
}

export function NginxEditor({ projectName, initialConfig }: NginxEditorProps) {
  const [config, setConfig] = useState(initialConfig);
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    const toastId = toast.loading("Validating and reloading Nginx...");
    
    try {
      const res = await saveNginxConfig(projectName, config);
      if (res.success) {
        toast.success("Nginx configuration updated successfully!", { id: toastId });
      } else {
        toast.error(`Failed: ${res.error}`, { id: toastId, duration: 5000 });
      }
    } catch (e: any) {
       toast.error(`Error: ${e.message}`, { id: toastId });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
        <textarea
            value={config}
            onChange={(e) => setConfig(e.target.value)}
            className="w-full h-64 bg-black/50 border border-white/10 rounded-xl p-4 font-mono text-xs focus:outline-none focus:border-white/20 text-white resize-y"
            spellCheck={false}
        />
        <div className="flex justify-end">
            <Button 
                onClick={handleSave} 
                disabled={saving}
                className="bg-white text-black hover:bg-white/90"
            >
                <Save className="w-4 h-4 mr-2" />
                {saving ? "Verifying..." : "Save Config"}
            </Button>
        </div>
    </div>
  );
}
