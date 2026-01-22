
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
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { createDatabase } from "@/app/actions";
import { useRouter } from "next/navigation";

export function CreateDatabaseDialog() {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleCreate = async () => {
      if (!name) return;
      setLoading(true);
      const toastId = toast.loading("Creating database...");
      
      try {
          const res = await createDatabase(name);
          if (res.success) {
              toast.success("Database created successfully!", { id: toastId });
              setOpen(false);
              setName("");
              router.refresh();
          } else {
              toast.error(res.error, { id: toastId });
          }
      } catch (e) {
          toast.error("Failed to create database", { id: toastId });
      } finally {
          setLoading(false);
      }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="bg-white text-black hover:bg-white/90">
             <Plus className="w-4 h-4 mr-2" />
             New Database
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px] bg-black border-white/10 text-white">
        <DialogHeader>
          <DialogTitle>Create Database</DialogTitle>
          <DialogDescription className="text-muted-foreground">
            Enter a name for your new PostgreSQL database.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <Input
            id="name"
            placeholder="my_database"
            className="col-span-3 bg-white/5 border-white/10"
            value={name}
            onChange={(e) => setName(e.target.value)}
            disabled={loading}
          />
        </div>
        <DialogFooter>
          <Button type="submit" onClick={handleCreate} disabled={loading || !name} className="bg-white text-black hover:bg-white/90">
            {loading ? "Creating..." : "Create Database"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
