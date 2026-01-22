"use client"

import { useState } from "react"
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
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { Trash2 } from "lucide-react"
import { deleteApp } from "@/app/actions"
import { useRouter } from "next/navigation"

interface DeleteProjectDialogProps {
  projectId: string;
  projectName: string;
  variant?: "button" | "icon";
  size?: "sm" | "default" | "lg";
  className?: string;
}

export function DeleteProjectDialog({ 
  projectId, 
  projectName,
  variant = "button",
  size = "sm",
  className 
}: DeleteProjectDialogProps) {
  const [isDeleting, setIsDeleting] = useState(false)
  const [open, setOpen] = useState(false)
  const router = useRouter()

  const handleDelete = async () => {
    setIsDeleting(true)
    try {
      await deleteApp(projectId, projectName)
      setOpen(false)
      router.refresh()
    } catch (error) {
      console.error("Failed to delete project:", error)
    } finally {
      setIsDeleting(false)
    }
  }

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger asChild>
        {variant === "icon" ? (
          <Button
            variant="outline"
            size={size}
            className={className}
            type="button"
          >
            <Trash2 className="w-3 h-3" />
          </Button>
        ) : (
          <Button
            variant="destructive"
            size={size}
            className={className}
            type="button"
          >
            <Trash2 className="w-3 h-3 mr-2" />
            Delete
          </Button>
        )}
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
          <AlertDialogDescription>
            This will permanently delete the project <span className="font-semibold text-white">"{projectName}"</span>.
            <br /><br />
            This action will:
            <ul className="list-disc list-inside mt-2 space-y-1">
              <li>Stop all running processes</li>
              <li>Delete all project files from /srv/{projectName}</li>
              <li>Remove the project from the database</li>
              <li>Delete all deployment history</li>
            </ul>
            <br />
            <span className="text-red-400 font-semibold">This action cannot be undone.</span>
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
          <AlertDialogAction
            onClick={(e) => {
              e.preventDefault()
              handleDelete()
            }}
            disabled={isDeleting}
            className="bg-red-600 hover:bg-red-700 text-white"
          >
            {isDeleting ? "Deleting..." : "Yes, delete project"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
