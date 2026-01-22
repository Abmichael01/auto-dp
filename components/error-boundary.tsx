"use client";

import React, { Component, ErrorInfo, ReactNode } from "react";
import { AlertTriangle } from "lucide-react";

interface Props {
    children: ReactNode;
    fallback?: ReactNode;
}

interface State {
    hasError: boolean;
    error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
    public state: State = {
        hasError: false,
        error: null,
    };

    public static getDerivedStateFromError(error: Error): State {
        return { hasError: true, error };
    }

    public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
        console.error("Uncaught error:", error, errorInfo);
    }

    public render() {
        if (this.state.hasError) {
            return this.props.fallback || (
                <div className="flex flex-col items-center justify-center p-6 text-center text-zinc-500 bg-zinc-900/50 rounded-lg border border-red-500/20 m-4">
                    <AlertTriangle className="w-10 h-10 text-red-500 mb-2" />
                    <h3 className="text-lg font-semibold text-zinc-300">Something went wrong</h3>
                    <p className="text-sm max-w-md mt-1 mb-4">
                        The log viewer encountered an error while rendering.
                    </p>
                    <pre className="text-xs bg-black/50 p-2 rounded text-red-400 overflow-auto max-w-full text-left">
                        {this.state.error?.message}
                    </pre>
                    <button
                        onClick={() => this.setState({ hasError: false })}
                        className="mt-4 px-4 py-2 bg-zinc-800 hover:bg-zinc-700 text-white rounded text-sm transition-colors"
                    >
                        Try Again
                    </button>
                </div>
            );
        }

        return this.props.children;
    }
}
