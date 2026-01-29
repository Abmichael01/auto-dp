"use client";

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { RefreshCcw, Loader2 } from 'lucide-react';
import { rollbackProject } from '@/app/actions/projects';
import { toast } from 'sonner';
import { useRouter } from 'next/navigation';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog";

interface RollbackButtonProps {
    projectId: string;
    deploymentId: string;
    commitHash?: string;
    deploymentDate: string;
}

export function RollbackButton({ projectId, deploymentId, commitHash, deploymentDate }: RollbackButtonProps) {
    const [isLoading, setIsLoading] = useState(false);
    const [open, setOpen] = useState(false);
    const router = useRouter();

    const handleRollback = async () => {
        setIsLoading(true);
        try {
            const res = await rollbackProject(projectId, deploymentId);
            if (res.success) {
                toast.success('Rollback initiated successfully');
                setOpen(false);
                router.push(`/project/${projectId}/deployments/${res.deploymentId}`);
            } else {
                toast.error(res.message || 'Rollback failed');
            }
        } catch (error) {
            toast.error('An unexpected error occurred');
        } finally {
            setIsLoading(false);
        }
    };

    if (!commitHash) return null;

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button variant="outline" size="sm" className="h-8 border-white/10 hover:bg-white/10 text-orange-400 hover:text-orange-300">
                    <RefreshCcw className="w-3.5 h-3.5 mr-2" />
                    Rollback
                </Button>
            </DialogTrigger>
            <DialogContent className="bg-zinc-900 border-zinc-800 text-zinc-100 sm:max-w-md">
                <DialogHeader>
                    <DialogTitle className="text-zinc-100">Confirm Rollback</DialogTitle>
                    <DialogDescription className="text-zinc-400">
                        Are you sure you want to rollback to the version from <strong>{new Date(deploymentDate).toLocaleString()}</strong>?
                        <br /><br />
                        <span className="font-mono text-xs bg-black/40 p-1 rounded">Commit: {commitHash}</span>
                        <br /><br />
                        This will trigger a new deployment immediately.
                    </DialogDescription>
                </DialogHeader>
                <DialogFooter className="gap-2 sm:gap-0">
                    <Button variant="ghost" onClick={() => setOpen(false)} disabled={isLoading} className="text-zinc-400 hover:text-zinc-100">
                        Cancel
                    </Button>
                    <Button variant="default" onClick={handleRollback} disabled={isLoading} className="bg-orange-600 hover:bg-orange-700 text-white">
                        {isLoading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <RefreshCcw className="w-4 h-4 mr-2" />}
                        Confirm Rollback
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
