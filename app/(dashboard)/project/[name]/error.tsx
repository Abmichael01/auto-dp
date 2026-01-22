'use client';

import { useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { AlertTriangle } from 'lucide-react';

export default function Error({
    error,
    reset,
}: {
    error: Error & { digest?: string };
    reset: () => void;
}) {
    useEffect(() => {
        // Log the error to an error reporting service
        console.error('Project Page Crash:', error);
    }, [error]);

    return (
        <div className="flex flex-col items-center justify-center min-h-[60vh] text-center space-y-4 p-6">
            <div className="bg-red-500/10 p-4 rounded-full border border-red-500/20">
                <AlertTriangle className="w-8 h-8 text-red-500" />
            </div>
            <h2 className="text-xl font-semibold text-white">Something went wrong!</h2>
            <p className="text-zinc-400 max-w-md text-sm">
                {error.message || "An unexpected error occurred."}
            </p>
            {error.digest && (
                <p className="text-xs font-mono text-zinc-600">Digest: {error.digest}</p>
            )}
            <Button
                onClick={
                    // Attempt to recover by trying to re-render the segment
                    () => reset()
                }
                variant="outline"
            >
                Try again
            </Button>
        </div>
    );
}
