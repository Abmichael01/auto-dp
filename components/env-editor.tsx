
"use client";

import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Save, Plus, Trash2, Upload, FileText, List } from "lucide-react";
import { toast } from "sonner";
import { saveEnv } from "@/app/actions";

interface EnvEditorProps {
  projectName: string;
  initialEnv: string;
}

export function EnvEditor({ projectName, initialEnv }: EnvEditorProps) {
  const parseEnv = (content: string) => {
    return content.split('\n').filter(line => line.trim() && !line.startsWith('#')).map(line => {
      const [key, ...rest] = line.split('=');
      return { key: key.trim(), value: rest.join('=').trim() };
    });
  };

  const stringifyEnv = (pairs: { key: string, value: string }[]) => {
    return pairs.map(p => `${p.key}=${p.value}`).join('\n');
  };

  const [viewMode, setViewMode] = useState<'list' | 'raw'>('list');
  const [pairs, setPairs] = useState(parseEnv(initialEnv));
  const [rawText, setRawText] = useState(initialEnv);
  const [saving, setSaving] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Sync pairs to rawText when switching to raw mode or updating pairs
  useEffect(() => {
    if (viewMode === 'raw') {
      setRawText(stringifyEnv(pairs));
    }
  }, [viewMode]);

  const handleAdd = () => {
    setPairs([...pairs, { key: "", value: "" }]);
  };

  const handleRemove = (index: number) => {
    const newPairs = [...pairs];
    newPairs.splice(index, 1);
    setPairs(newPairs);
  };

  const handleChange = (index: number, field: 'key' | 'value', value: string) => {
    const newPairs = [...pairs];
    newPairs[index][field] = value;
    setPairs(newPairs);
  };

  const handleRawChange = (value: string) => {
    setRawText(value);
    // We don't sync back to pairs immediately to avoid cursor jumping, 
    // but we should sync before saving or switching back.
  };

  const handleSwitchMode = () => {
    if (viewMode === 'raw') {
      // Sync raw back to pairs
      setPairs(parseEnv(rawText));
      setViewMode('list');
    } else {
      setViewMode('raw');
    }
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      const newPairs = parseEnv(content);
      if (viewMode === 'list') {
        setPairs([...pairs, ...newPairs]);
      } else {
        setRawText(prev => prev + (prev ? '\n' : '') + content);
      }
      toast.success(`Imported ${newPairs.length} variables`);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleSave = async () => {
    setSaving(true);
    const toastId = toast.loading("Saving environment variables...");

    let content = "";
    if (viewMode === 'list') {
      content = pairs
        .filter(p => p.key.trim())
        .map(p => `${p.key.trim()}=${p.value.trim()}`)
        .join('\n');
    } else {
      content = rawText;
    }

    try {
      const res = await saveEnv(projectName, content);
      if (res.success) {
        toast.success("Environment variables saved. App restarting...", { id: toastId });
      } else {
        toast.error(`Failed: ${res.message}`, { id: toastId });
      }
    } catch (e: any) {
      toast.error(`Error: ${e.message}`, { id: toastId });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between mb-2">
        <h3 className="text-sm font-medium text-muted-foreground">Editor Mode</h3>
        <div className="flex bg-black/40 border border-white/10 rounded-lg p-1">
          <Button
            variant={viewMode === 'list' ? 'secondary' : 'ghost'}
            size="sm"
            className="h-8 text-xs"
            onClick={handleSwitchMode}
          >
            <List className="w-3.5 h-3.5 mr-1.5" /> List View
          </Button>
          <Button
            variant={viewMode === 'raw' ? 'secondary' : 'ghost'}
            size="sm"
            className="h-8 text-xs"
            onClick={handleSwitchMode}
          >
            <FileText className="w-3.5 h-3.5 mr-1.5" /> Raw View
          </Button>
        </div>
      </div>

      {viewMode === 'list' ? (
        <div className="space-y-2 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
          {pairs.length === 0 && (
            <div className="text-center py-8 border border-dashed border-white/5 rounded-lg text-muted-foreground text-sm">
              No environment variables set.
            </div>
          )}
          {pairs.map((pair, index) => (
            <div key={index} className="flex gap-2">
              <Input
                placeholder="KEY"
                value={pair.key}
                onChange={(e) => handleChange(index, 'key', e.target.value)}
                className="bg-black/50 border-white/10 font-mono text-xs w-1/3"
              />
              <Input
                placeholder="VALUE"
                value={pair.value}
                onChange={(e) => handleChange(index, 'value', e.target.value)}
                className="bg-black/50 border-white/10 font-mono text-xs flex-1"
              />
              <Button
                size="icon"
                variant="ghost"
                className="h-9 w-9 text-muted-foreground hover:text-red-400"
                onClick={() => handleRemove(index)}
              >
                <Trash2 className="w-4 h-4" />
              </Button>
            </div>
          ))}
        </div>
      ) : (
        <div className="relative">
          <Textarea
            value={rawText}
            onChange={(e) => handleRawChange(e.target.value)}
            placeholder="KEY=VALUE&#10;PORT=3000"
            className="min-h-[300px] bg-black/50 border-white/10 font-mono text-xs custom-scrollbar resize-none"
            spellCheck={false}
          />
          <div className="absolute top-2 right-2 text-[10px] text-muted-foreground bg-black/60 px-2 py-1 rounded">
            Direct Edit Mode
          </div>
        </div>
      )}

      <div className="flex justify-between pt-2">
        <div className="flex gap-2">
          {viewMode === 'list' && (
            <Button
              variant="outline"
              size="sm"
              onClick={handleAdd}
              className="border-white/10"
            >
              <Plus className="w-4 h-4 mr-2" />
              Add Variable
            </Button>
          )}
          <Button
            variant="outline"
            size="sm"
            className="border-white/10"
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload className="w-4 h-4 mr-2" />
            Import .env File
          </Button>
          <input
            type="file"
            accept=".env,text/*"
            ref={fileInputRef}
            className="hidden"
            onChange={handleImport}
          />
        </div>
        <Button
          onClick={handleSave}
          disabled={saving}
          className="bg-white text-black hover:bg-white/90"
        >
          <Save className="w-4 h-4 mr-2" />
          {saving ? "Saving..." : "Save & Restart"}
        </Button>
      </div>
    </div>
  );
}
