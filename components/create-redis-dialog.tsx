"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Plus, Zap } from "lucide-react";
import { toast } from "sonner";
import { createRedisInstance } from "@/app/actions";
import { useRouter } from "next/navigation";

export function CreateRedisDialog() {
    const [open, setOpen] = useState(false);
    const [name, setName] = useState("");
    const [loading, setLoading] = useState(false);
    const router = useRouter();

    const handleCreate = async () => {
        if (!name) return;
        setLoading(true);
        const toastId = toast.loading("Provisioning Redis instance...");

        try {
            const res = await createRedisInstance(name);
            if (res.success) {
                toast.success("Redis instance created successfully!", { id: toastId });
                setOpen(false);
                setName("");
                router.refresh();
            } else {
                toast.error(res.error, { id: toastId });
            }
        } catch (e) {
            toast.error("Failed to create Redis instance", { id: toastId });
        } finally {
            setLoading(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button variant="outline" className="border-zinc-800 bg-zinc-950 text-white hover:bg-zinc-900">
                    <Plus className="w-4 h-4 mr-2" />
                    New Redis
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px] bg-black border-white/10 text-white">
                <DialogHeader>
                    <div className="flex items-center gap-2 text-red-400 mb-2">
                        <Zap className="w-4 h-4 fill-current" />
                        <span className="text-xs font-bold uppercase tracking-wider">Managed Cache</span>
                    </div>
                    <DialogTitle>Create Redis Instance</DialogTitle>
                    <DialogDescription className="text-muted-foreground">
                        Enter a name for your high-performance Redis cache.
                    </DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                    <Input
                        id="name"
                        placeholder="my_cache"
                        className="col-span-3 bg-white/5 border-white/10"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        disabled={loading}
                    />
                </div>
                <DialogFooter>
                    <Button type="submit" onClick={handleCreate} disabled={loading || !name} className="bg-red-500 hover:bg-red-600 text-white border-none w-full">
                        {loading ? "Provisioning..." : "Create Redis Instance"}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
