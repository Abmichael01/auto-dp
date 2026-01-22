"use client"

import { motion } from "framer-motion"
import { cn } from "@/lib/utils"
import { Activity, CircleOff, AlertCircle, Loader2 } from "lucide-react"

interface StatusIndicatorProps {
  status: 'running' | 'stopped' | 'error' | 'deploying';
  size?: 'sm' | 'md' | 'lg';
  showLabel?: boolean;
  className?: string;
}

export function StatusIndicator({ 
  status, 
  size = 'md', 
  showLabel = false,
  className 
}: StatusIndicatorProps) {
  const sizes = {
    sm: 'w-2 h-2',
    md: 'w-3 h-3',
    lg: 'w-4 h-4',
  }

  const iconSizes = {
    sm: 'w-3 h-3',
    md: 'w-4 h-4',
    lg: 'w-5 h-5',
  }

  const config = {
    running: {
      color: 'bg-green-500',
      borderColor: 'border-green-500/20',
      textColor: 'text-green-400',
      icon: Activity,
      label: 'Running',
    },
    stopped: {
      color: 'bg-gray-500',
      borderColor: 'border-gray-500/20',
      textColor: 'text-gray-400',
      icon: CircleOff,
      label: 'Stopped',
    },
    error: {
      color: 'bg-red-500',
      borderColor: 'border-red-500/20',
      textColor: 'text-red-400',
      icon: AlertCircle,
      label: 'Error',
    },
    deploying: {
      color: 'bg-blue-500',
      borderColor: 'border-blue-500/20',
      textColor: 'text-blue-400',
      icon: Loader2,
      label: 'Deploying',
    },
  }

  const { color, borderColor, textColor, icon: Icon, label } = config[status]

  if (showLabel) {
    return (
      <div className={cn("flex items-center gap-2", className)}>
        <div className="relative">
          {status === 'deploying' && (
            <motion.div
              className={cn("absolute inset-0 rounded-full", color, "opacity-50")}
              animate={{ scale: [1, 1.5, 1] }}
              transition={{ duration: 1.5, repeat: Infinity }}
            />
          )}
          <motion.div
            className={cn(
              "rounded-full border",
              sizes[size],
              color,
              borderColor,
              status === 'running' && "shadow-lg shadow-green-500/50"
            )}
            animate={status === 'running' ? { 
              boxShadow: [
                '0 0 0 0 rgba(34, 197, 94, 0.4)',
                '0 0 0 6px rgba(34, 197, 94, 0)',
              ]
            } : status === 'error' ? {
              opacity: [1, 0.5, 1]
            } : {}}
            transition={status === 'running' ? {
              duration: 2,
              repeat: Infinity,
              ease: "easeInOut"
            } : status === 'error' ? {
              duration: 1,
              repeat: Infinity
            } : {}}
          />
        </div>
        <span className={cn("text-xs font-medium uppercase tracking-wider", textColor)}>
          {label}
        </span>
        {status === 'deploying' && (
          <Loader2 className={cn(iconSizes[size], textColor, "animate-spin")} />
        )}
      </div>
    )
  }

  return (
    <div className={cn("relative inline-block", className)}>
      {status === 'deploying' && (
        <motion.div
          className={cn("absolute inset-0 rounded-full", color, "opacity-50")}
          animate={{ scale: [1, 1.5, 1] }}
          transition={{ duration: 1.5, repeat: Infinity }}
        />
      )}
      <motion.div
        className={cn(
          "rounded-full",
          sizes[size],
          color,
          status === 'running' && "shadow-lg shadow-green-500/50"
        )}
        animate={status === 'running' ? { 
          boxShadow: [
            '0 0 0 0 rgba(34, 197, 94, 0.4)',
            '0 0 0 6px rgba(34, 197, 94, 0)',
          ]
        } : status === 'error' ? {
          opacity: [1, 0.5, 1]
        } : {}}
        transition={status === 'running' ? {
          duration: 2,
          repeat: Infinity,
          ease: "easeInOut"
        } : status === 'error' ? {
          duration: 1,
          repeat: Infinity
        } : {}}
      />
    </div>
  )
}
