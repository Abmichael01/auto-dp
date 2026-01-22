"use client"

import { useEffect, useState, useRef } from "react"
import { LogViewer } from "@/components/log-viewer"

interface RealTimeLogsProps {
  deploymentId: string;
  initialLogs: string;
  initialStatus: string;
}

export function RealTimeLogs({ deploymentId, initialLogs, initialStatus }: RealTimeLogsProps) {
  const [logs, setLogs] = useState(initialLogs)
  const [status, setStatus] = useState(initialStatus)
  const [isStreaming, setIsStreaming] = useState(false)
  const logsLengthRef = useRef(initialLogs.length)
  const pollIntervalRef = useRef<NodeJS.Timeout | null>(null)

  useEffect(() => {
    // Only poll if deployment is in progress
    const shouldPoll = status === 'building' || status === 'deploying'
    
    if (!shouldPoll) {
      setIsStreaming(false)
      if (pollIntervalRef.current) {
        clearInterval(pollIntervalRef.current)
        pollIntervalRef.current = null
      }
      return
    }

    setIsStreaming(true)

    const fetchLogs = async () => {
      try {
        const response = await fetch(
          `/auto-dp-admin/api/deployments/${deploymentId}/stream?lastLength=${logsLengthRef.current}`
        )
        
        if (!response.ok) return
        
        const data = await response.json()
        
        // Update status
        if (data.status !== status) {
          setStatus(data.status)
        }
        
        // Append new logs only
        if (data.hasNewContent) {
          setLogs(data.logs)
          logsLengthRef.current = data.logsLength
        }
        
        // Stop polling if deployment finished
        if (data.status === 'success' || data.status === 'failed') {
          setIsStreaming(false)
          if (pollIntervalRef.current) {
            clearInterval(pollIntervalRef.current)
            pollIntervalRef.current = null
          }
        }
      } catch (error) {
        console.error('Failed to fetch logs:', error)
      }
    }

    // Initial fetch
    fetchLogs()
    
    // Poll every 1 second for very fast updates
    pollIntervalRef.current = setInterval(fetchLogs, 1000)

    return () => {
      if (pollIntervalRef.current) {
        clearInterval(pollIntervalRef.current)
      }
    }
  }, [deploymentId, status])

  return (
    <div className="space-y-2">
      {isStreaming && (
        <div className="flex items-center gap-2 text-xs text-blue-400 animate-pulse">
          <div className="w-2 h-2 rounded-full bg-blue-500" />
          Streaming logs (updates every 1 second)...
        </div>
      )}
      <LogViewer logs={logs} isStreaming={isStreaming} />
    </div>
  )
}
