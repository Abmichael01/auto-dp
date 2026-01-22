"use client"

import { useEffect, useRef, useState, useMemo } from "react"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Download, Maximize2, Minimize2, Search, Copy, Trash2, ChevronRight, ChevronDown } from "lucide-react"
import { cn } from "@/lib/utils"
import { toast } from "sonner"

interface LogViewerProps {
  logs: string;
  isStreaming?: boolean;
  className?: string;
}

interface LogGroup {
  name: string;
  lines: string[];
  isOpen: boolean;
  isError: boolean;
}

export function LogViewer({ logs: initialLogs, isStreaming = false, className }: LogViewerProps) {
  const [autoScroll, setAutoScroll] = useState(true)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [searchTerm, setSearchTerm] = useState("")
  const scrollRef = useRef<HTMLDivElement>(null)
  const endRef = useRef<HTMLDivElement>(null)

  // State for group toggles
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});

  // Parse logs into groups
  const groups = useMemo(() => {
    try {
      const rawLines = (initialLogs || "").split('\n');
      const result: LogGroup[] = [];
      let currentGroup: LogGroup | null = null;
      const KNOWN_TAGS = ['[CONFIG]', '[SSL]', '[GIT]', '[INSTALL]', '[BUILD]', '[START]'];

      for (const line of rawLines) {
        const trimmed = line.trim();
        if (!trimmed) continue;

        const tag = KNOWN_TAGS.find(t => line.startsWith(t));

        if (tag) {
          if (currentGroup) result.push(currentGroup);
          const name = tag.replace('[', '').replace(']', '');
          currentGroup = {
            name,
            lines: [line],
            isOpen: !collapsedGroups[name],
            isError: false
          };
        } else if (currentGroup) {
          currentGroup.lines.push(line);
          if (line.toLowerCase().includes('error') || line.toLowerCase().includes('failed')) {
            currentGroup.isError = true;
          }
        } else {
          currentGroup = {
            name: 'SYSTEM',
            lines: [line],
            isOpen: !collapsedGroups['SYSTEM'],
            isError: false
          };
        }
      }

      if (currentGroup) result.push(currentGroup);

      if (result.length === 0 && rawLines.length > 0) {
        return [{
          name: 'OUTPUT',
          lines: rawLines.filter(l => l.trim()),
          isOpen: true,
          isError: false
        }];
      }

      return result;
    } catch (e) {
      console.error("Log parsing error:", e);
      return [{
        name: 'RAW',
        lines: (initialLogs || "").split('\n'),
        isOpen: true,
        isError: false
      }];
    }
  }, [initialLogs, collapsedGroups]);

  // Auto-scroll to bottom
  useEffect(() => {
    if (autoScroll && endRef.current) {
      endRef.current.scrollIntoView({ behavior: "smooth", block: "nearest" })
    }
  }, [initialLogs, autoScroll])

  // Stop auto-scroll when user scrolls up
  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const target = e.target as HTMLDivElement
    const isAtBottom = target.scrollHeight - target.scrollTop <= target.clientHeight + 50
    setAutoScroll(isAtBottom)
  }

  const downloadLogs = () => {
    try {
      const blob = new Blob([initialLogs], { type: 'text/plain' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `logs-${new Date().toISOString()}.txt`
      a.click()
      URL.revokeObjectURL(url)
    } catch (e) {
      toast.error("Failed to download logs");
    }
  }

  const toggleGroup = (groupName: string) => {
    setCollapsedGroups(prev => ({
      ...prev,
      [groupName]: !prev[groupName]
    }));
  };

  const hasSearch = searchTerm.length > 0;

  return (
    <div className={cn(
      "flex flex-col gap-3 transition-all",
      isFullscreen && "fixed inset-0 z-50 bg-black/95 p-6",
      className
    )}>
      {/* Controls */}
      <div className="flex items-center gap-2 justify-between">
        <div className="flex items-center gap-2 flex-1">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40" />
            <input
              type="text"
              placeholder="Search logs..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-white/5 border border-white/10 rounded-lg pl-10 pr-4 py-2 text-sm text-white placeholder:text-white/40 focus:outline-none focus:border-white/20"
            />
          </div>
          {isStreaming && (
            <div className="flex items-center gap-2 text-xs text-green-400 animate-pulse">
              <div className="w-2 h-2 rounded-full bg-green-500" />
              Live
            </div>
          )}
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setAutoScroll(!autoScroll)}
            className={cn("text-xs", autoScroll && "text-blue-400")}
          >
            Auto-scroll: {autoScroll ? "ON" : "OFF"}
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={downloadLogs}
            className="text-white/40 hover:text-white"
            title="Download"
          >
            <Download className="w-4 h-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setIsFullscreen(!isFullscreen)}
            className="text-white/40 hover:text-white"
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </Button>
        </div>
      </div>

      {/* Log Display */}
      <Card className="flex-1 bg-black border-white/10 overflow-hidden font-mono text-sm relative">
        <ScrollArea
          className={cn("h-full", isFullscreen ? "h-[calc(100vh-8rem)]" : "h-[500px]")}
          onScroll={handleScroll}
        >
          <div ref={scrollRef} className="pb-4">
            {groups.map((group, groupIdx) => {
              // Filtering
              const filteredLines = filterLines(group.lines, searchTerm);
              if (hasSearch && filteredLines.length === 0) return null;

              const isCollapsed = collapsedGroups[group.name] === true; // Default open (undefined -> false)
              const isOpen = hasSearch ? true : !isCollapsed;

              return (
                <div key={`${group.name}-${groupIdx}`} className="border-b border-white/5 last:border-0">
                  <div
                    onClick={() => !hasSearch && toggleGroup(group.name)}
                    className={cn(
                      "flex items-center gap-2 px-4 py-3 cursor-pointer hover:bg-white/5 transition-colors sticky top-0 bg-black/50 backdrop-blur z-10 select-none",
                      group.isError && "text-red-400"
                    )}
                  >
                    {isOpen ? <ChevronDown className="w-4 h-4 opacity-50" /> : <ChevronRight className="w-4 h-4 opacity-50" />}
                    <span className={cn("font-bold text-xs uppercase tracking-wider", group.name === 'SYSTEM' ? 'text-blue-400' : 'text-purple-400')}>
                      {group.name}
                    </span>
                    {group.isError && <span className="text-[10px] bg-red-500/20 text-red-400 px-1.5 py-0.5 rounded">ERROR</span>}
                  </div>

                  {isOpen && (
                    <div className="px-4 py-2 space-y-0.5">
                      {(hasSearch ? filteredLines : group.lines).map((line, lineIdx) => {
                        const cleanLine = line.replace(/^\[[A-Z]+\]\s*/, '');
                        const isErr = line.toLowerCase().includes('error') || line.toLowerCase().includes('failed');
                        const isWarn = line.toLowerCase().includes('warn');

                        return (
                          <div key={lineIdx} className={cn(
                            "flex gap-3 text-[13px] leading-relaxed break-all",
                            isErr ? "text-red-300" : isWarn ? "text-yellow-300" : "text-white/70"
                          )}>
                            <span className="opacity-20 select-none w-6 text-right shrink-0">{lineIdx + 1}</span>
                            <span>{cleanLine}</span>
                          </div>
                        )
                      })}
                    </div>
                  )}
                </div>
              );
            })}
            <div ref={endRef} />
          </div>
        </ScrollArea>
      </Card>

      {/* Stats footer */}
      <div className="flex justify-between text-xs text-white/30 px-2">
        <span>{groups.length} steps</span>
        <span>{(initialLogs || "").split('\n').length} lines total</span>
      </div>
    </div>
  )
}

function filterLines(lines: string[], term: string) {
  if (!term) return lines;
  return lines.filter(l => l.toLowerCase().includes(term.toLowerCase()));
}
