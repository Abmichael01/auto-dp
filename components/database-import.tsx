
"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Upload, FileUp } from "lucide-react";
import { toast } from "sonner";
import { importDatabaseDump } from "@/app/actions";
import { useRouter } from "next/navigation";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";

export function DatabaseImport({ dbName }: { dbName: string }) {
    const [file, setFile] = useState<File | null>(null);
    const [uploading, setUploading] = useState(false);
    const router = useRouter();

    const handleUpload = async () => {
        if (!file) return;
        setUploading(true);
        const formData = new FormData();
        formData.append('file', file);
        
        const toastId = toast.loading("Uploading and importing SQL...");

        try {
            const res = await importDatabaseDump(dbName, formData);
            if (res.success) {
                toast.success("Import completed successfully", { id: toastId });
                setFile(null);
                router.refresh(); // Refresh to show new tables if any
            } else {
                toast.error(res.error, { id: toastId });
            }
        } catch (e) {
            toast.error("Import failed", { id: toastId });
        } finally {
            setUploading(false);
        }
    };

    return (
        <Card className="bg-white/5 border-white/10">
            <CardHeader>
                <CardTitle className="text-sm uppercase text-muted-foreground">Import Data</CardTitle>
                <CardDescription>Upload a .sql file to restore or seed data.</CardDescription>
            </CardHeader>
            <CardContent>
                <div className="flex gap-4 items-center">
                    <Input 
                        type="file" 
                        accept=".sql"
                        onChange={(e) => setFile(e.target.files?.[0] || null)}
                        className="bg-black/50 border-white/10 text-xs" 
                    />
                    <Button 
                        onClick={handleUpload} 
                        disabled={!file || uploading}
                        className="bg-white text-black hover:bg-white/90"
                    >
                        <Upload className="w-4 h-4 mr-2" />
                        {uploading ? "Importing..." : "Import .sql"}
                    </Button>
                </div>
            </CardContent>
        </Card>
    );
}
