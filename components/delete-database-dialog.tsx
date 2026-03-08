
"use client";

import { useState } from "react";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import { deleteDatabase, deleteRedisInstance } from "@/app/actions";
import { useRouter } from "next/navigation";

export function DeleteDatabaseDialog({ dbName, type = 'postgres' }: { dbName: string, type?: 'postgres' | 'redis' }) {
    const [loading, setLoading] = useState(false);
    const [open, setOpen] = useState(false);
    const router = useRouter();

    const handleDelete = async () => {
        setLoading(true);
        const toastId = toast.loading(`Deleting ${dbName}...`);
        try {
            const res = type === 'postgres'
                ? await deleteDatabase(dbName)
                : await deleteRedisInstance(dbName);

            if (res.success) {
                toast.success(`${type === 'postgres' ? 'Database' : 'Redis instance'} deleted`, { id: toastId });
                setOpen(false);
                router.refresh();
            } else {
                toast.error(res.error, { id: toastId });
            }
        } catch (e) {
            toast.error("Failed to delete", { id: toastId });
        } finally {
            setLoading(false);
        }
    };

    return (
        <AlertDialog open={open} onOpenChange={setOpen}>
            <AlertDialogTrigger asChild>
                <Button variant="ghost" size="icon" className="h-4 w-4 text-muted-foreground hover:text-red-500">
                    <Trash2 className="w-4 h-4" />
                </Button>
            </AlertDialogTrigger>
            <AlertDialogContent className="bg-black border-white/10 text-white">
                <AlertDialogHeader>
                    <AlertDialogTitle>Delete Database?</AlertDialogTitle>
                    <AlertDialogDescription>
                        This action cannot be undone. This will permanently delete the database <span className="font-mono text-white">{dbName}</span> and all its data.
                    </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                    <AlertDialogCancel className="bg-transparent border-white/10 text-white hover:bg-white/10 hover:text-white">Cancel</AlertDialogCancel>
                    <AlertDialogAction onClick={(e) => { e.preventDefault(); handleDelete(); }} className="bg-red-500 hover:bg-red-600 text-white border-none">
                        {loading ? "Deleting..." : "Delete"}
                    </AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    );
}
