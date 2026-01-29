"use client";

import { useEffect, useRef, useState, useMemo } from "react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Search,
  Pause,
  Play,
  Trash2,
  Download,
  Maximize2,
  Minimize2,
  AlertTriangle,
  CheckCircle,
  Ban,
  ChevronDown,
  ChevronRight,
  Globe,
  Clock,
  Monitor,
  ExternalLink,
  DownloadCloud
} from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { motion, AnimatePresence } from "framer-motion";
import { ErrorBoundary } from "./error-boundary";

interface RuntimeLogsProps {
  projectName: string;
}

interface LogEntry {
  id: number;
  timestamp: string;
  level: 'info' | 'error' | 'warning' | 'success' | 'debug' | 'http';
  message: string;
  raw: string;
  httpData?: HttpRequest;
}

interface HttpRequest {
  ip: string;
  timestamp: string;
  method: string;
  path: string;
  protocol: string;
  status: number;
  size: number;
  referrer: string;
  userAgent: string;
  browser: string;
  os: string;
  queryParams: Record<string, string>;
}

export function RuntimeLogs({ projectName }: RuntimeLogsProps) {
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [isConnected, setIsConnected] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterLevel, setFilterLevel] = useState<string>("all");
  const [isFullscreen, setIsFullscreen] = useState(false);

  const viewportRef = useRef<HTMLDivElement>(null);
  const eventSourceRef = useRef<EventSource | null>(null);

  // Auto-scroll
  useEffect(() => {
    if (!isPaused && viewportRef.current) {
      const scrollable = viewportRef.current.querySelector('[data-radix-scroll-area-viewport]');
      if (scrollable) {
        scrollable.scrollTop = scrollable.scrollHeight;
      }
    }
  }, [logs, isPaused]);

  useEffect(() => {
    let retryTimeout: NodeJS.Timeout;

    const connect = () => {
      if (eventSourceRef.current?.readyState === 1) return;

      const url = `/auto-dp-admin/api/projects/${projectName}/logs/stream`;
      const es = new EventSource(url);
      eventSourceRef.current = es;

      es.onopen = () => {
        setIsConnected(true);
        setLogs(prev => [...prev, {
          id: Date.now(),
          timestamp: new Date().toLocaleTimeString(),
          level: 'success',
          message: `Connected to log stream...`,
          raw: ''
        }]);
      };

      es.onmessage = (event) => {
        if (isPaused) return;

        try {
          let rawLine = event.data;

          // Attempt to unwrap JSON stringified content (e.g. from server-side JSON.stringify)
          try {
            if (rawLine.startsWith('"') && rawLine.endsWith('"')) {
              rawLine = JSON.parse(rawLine);
            }
          } catch (e) {
            // Ignore parse error, use rawLine as is
          }

          // Parse outside setLogs to catch errors
          const entry = parseLogLine(rawLine);

          setLogs(prev => {
            if (prev.length > 0 && prev[prev.length - 1].raw === rawLine) return prev;

            const newLogs = [...prev, entry];
            if (newLogs.length > 2000) return newLogs.slice(-2000);
            return newLogs;
          });
        } catch (e) {
          console.error("Log parsing error:", e);
        }
      };

      es.onerror = () => {
        setIsConnected(false);
        es.close();
        retryTimeout = setTimeout(connect, 3000);
      };
    };

    connect();

    return () => {
      eventSourceRef.current?.close();
      clearTimeout(retryTimeout);
    };
  }, [projectName, isPaused]);

  // Parse log line - detect HTTP access logs
  const parseLogLine = (line: string): LogEntry => {
    const id = Date.now() + Math.random();

    // Check if it's an HTTP access log (starts with [HTTP])
    if (line.startsWith('[HTTP] ')) {
      const httpLine = line.substring(7); // Remove '[HTTP] ' prefix
      const httpData = parseNginxAccessLog(httpLine);

      if (httpData) {
        return {
          id,
          timestamp: httpData.timestamp,
          level: 'http',
          message: `${httpData.method} ${httpData.path}`,
          raw: line,
          httpData
        };
      }
    }

    // Regular log parsing
    let level: LogEntry['level'] = 'info';
    let message = line;
    let timestamp = new Date().toLocaleTimeString();

    const lower = line.toLowerCase();
    if (lower.includes('error') || lower.includes('fail') || lower.includes('exception')) level = 'error';
    else if (lower.includes('warn')) level = 'warning';
    else if (lower.includes('debug')) level = 'debug';
    else if (lower.includes('success') || lower.includes('ready')) level = 'success';

    // Extract timestamp from syslog format
    const sysLogRegex = /^([A-Z][a-z]{2}\s+\d+\s+\d{2}:\d{2}:\d{2})\s+(\S+)\s+(.+?):\s+(.*)$/;
    const match = line.match(sysLogRegex);
    if (match) {
      timestamp = match[1];
      message = match[4];
    }

    return { id, timestamp, level, message, raw: line };
  };

  // Parse Nginx combined log format
  const parseNginxAccessLog = (line: string): HttpRequest | null => {
    // Combined log format: IP - - [timestamp] "METHOD /path HTTP/x.x" status size "referrer" "user-agent"
    const regex = /^(\S+)\s+-\s+-\s+\[([^\]]+)\]\s+"(\w+)\s+([^\s]+)\s+([^"]+)"\s+(\d+)\s+(\d+)\s+"([^"]*)"\s+"([^"]*)"/;
    const match = line.match(regex);

    if (!match) return null;

    const [, ip, timestamp, method, path, protocol, status, size, referrer, userAgent] = match;

    // Parse browser and OS from user agent
    const { browser, os } = parseUserAgent(userAgent);

    // Extract Query Params
    const [cleanPath, queryString] = path.split('?');
    const queryParams: Record<string, string> = {};
    if (queryString) {
      new URLSearchParams(queryString).forEach((value, key) => {
        queryParams[key] = value;
      });
    }

    return {
      ip,
      timestamp: formatTimestamp(timestamp),
      method,
      path: cleanPath,
      protocol,
      status: parseInt(status),
      size: parseInt(size),
      referrer: referrer === '-' ? '' : referrer,
      userAgent,
      browser,
      os,
      queryParams
    };
  };

  const parseUserAgent = (ua: string): { browser: string; os: string } => {
    let browser = 'Unknown';
    let os = 'Unknown';

    // Browser detection
    if (ua.includes('Edg/')) browser = 'Edge';
    else if (ua.includes('Chrome/')) browser = 'Chrome';
    else if (ua.includes('Firefox/')) browser = 'Firefox';
    else if (ua.includes('Safari/') && !ua.includes('Chrome')) browser = 'Safari';
    else if (ua.includes('OPR/') || ua.includes('Opera')) browser = 'Opera';

    // OS detection
    if (ua.includes('Windows NT 10')) os = 'Windows 10/11';
    else if (ua.includes('Windows')) os = 'Windows';
    else if (ua.includes('Mac OS X')) os = 'macOS';
    else if (ua.includes('Linux')) os = 'Linux';
    else if (ua.includes('Android')) os = 'Android';
    else if (ua.includes('iPhone') || ua.includes('iPad')) os = 'iOS';

    return { browser, os };
  };

  const formatTimestamp = (ts: string): string => {
    // Input: "21/Jan/2026:13:00:52 +0000"
    // Output: "13:00:52"
    const match = ts.match(/(\d{2}:\d{2}:\d{2})/);
    return match ? match[1] : ts;
  };

  // Filter Logic
  const filteredLogs = useMemo(() => {
    return logs.filter(log => {
      const matchesSearch = log.message.toLowerCase().includes(searchQuery.toLowerCase()) ||
        log.raw.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesLevel = filterLevel === "all" || log.level === filterLevel ||
        (filterLevel === "http" && log.level === "http");
      return matchesSearch && matchesLevel;
    });
  }, [logs, searchQuery, filterLevel]);

  const clearLogs = () => setLogs([]);

  const downloadLogs = () => {
    const content = logs.map(l => l.raw).join('\n');
    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${projectName}-logs-${new Date().toISOString()}.txt`;
    a.click();
  };

  return (
    <motion.div
      layout
      className={`flex flex-col bg-zinc-950 border border-white/10 rounded-lg overflow-hidden transition-all duration-300 ${isFullscreen ? 'fixed inset-4 z-50 shadow-2xl ring-1 ring-white/10' : 'h-[600px] w-full'}`}
    >
      {/* Header Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 p-3 bg-zinc-900/50 border-b border-white/5 backdrop-blur-md">
        <div className="flex items-center gap-3">
          <Badge variant={isConnected ? "outline" : "destructive"} className={`h-6 gap-2 ${isConnected ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20" : ""}`}>
            <span className={`w-1.5 h-1.5 rounded-full ${isConnected ? 'bg-emerald-400 animate-pulse' : 'bg-red-500'}`} />
            {isConnected ? 'Live' : 'Disconnected'}
          </Badge>
          <span className="text-xs text-zinc-500 font-mono hidden sm:inline-block">
            {logs.length} events
          </span>
        </div>

        <div className="flex-1 max-w-sm mx-auto hidden sm:block">
          <div className="relative group">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-zinc-500 group-focus-within:text-zinc-300 transition-colors" />
            <Input
              placeholder="Search logs..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="bg-zinc-900/50 border-zinc-800 text-sm pl-9 h-9 focus:bg-zinc-900 focus:ring-1 focus:ring-zinc-700 transition-all"
            />
          </div>
        </div>

        <div className="flex items-center gap-1">
          <Select value={filterLevel} onValueChange={setFilterLevel}>
            <SelectTrigger className="w-[100px] h-8 bg-zinc-900/50 border-zinc-800 text-xs text-zinc-400 focus:ring-0">
              <SelectValue placeholder="Level" />
            </SelectTrigger>
            <SelectContent className="bg-zinc-900 border-zinc-800">
              <SelectItem value="all">All Levels</SelectItem>
              <SelectItem value="http" className="text-cyan-400">HTTP</SelectItem>
              <SelectItem value="error" className="text-red-400">Errors</SelectItem>
              <SelectItem value="warning" className="text-yellow-400">Warnings</SelectItem>
              <SelectItem value="info" className="text-blue-400">Info</SelectItem>
            </SelectContent>
          </Select>

          <div className="h-4 w-px bg-zinc-800 mx-2" />

          <Button variant="ghost" size="icon" onClick={() => setIsPaused(!isPaused)} className="h-8 w-8 text-zinc-400 hover:text-white hover:bg-white/5">
            {isPaused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
          </Button>
          <Button variant="ghost" size="icon" onClick={clearLogs} className="h-8 w-8 text-zinc-400 hover:text-red-400 hover:bg-red-500/10">
            <Trash2 className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" onClick={downloadLogs} className="h-8 w-8 text-zinc-400 hover:text-white hover:bg-white/5">
            <Download className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" onClick={() => window.open(`/auto-dp-admin/api/projects/${projectName}/logs/download`, '_blank')} className="h-8 w-8 text-zinc-400 hover:text-white hover:bg-white/5" title="Download Full Server Log">
            <DownloadCloud className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" onClick={() => setIsFullscreen(!isFullscreen)} className="h-8 w-8 text-zinc-400 hover:text-white hover:bg-white/5">
            {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
          </Button>
        </div>
      </div>

      {/* Mobile Search */}
      <div className="sm:hidden p-2 border-b border-white/5 bg-zinc-900/30">
        <Input
          placeholder="Search..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="bg-black/50 border-zinc-800 text-sm h-8"
        />
      </div>

      {/* Log Viewer - Fix scrolling with min-h-0 */}
      <div className="flex-1 min-h-0 bg-[#09090b] relative">
        <ScrollArea className="h-full w-full font-mono text-[13px]" ref={viewportRef}>
          <div className="min-h-full p-2 space-y-1">
            <ErrorBoundary>
              {filteredLogs.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-32 text-zinc-600">
                  <Ban className="w-12 h-12 mb-4 opacity-20" />
                  <p className="text-sm">No logs found</p>
                  {searchQuery && <Button variant="link" onClick={() => setSearchQuery("")} className="text-xs text-blue-500">Clear Search</Button>}
                </div>
              ) : (
                filteredLogs.map((log) => (
                  <div key={log.id}>
                    {log.level === 'http' && log.httpData ? (
                      <HttpLogLine log={log} />
                    ) : (
                      <AppLogLine log={log} />
                    )}
                  </div>
                ))
              )}
            </ErrorBoundary>
          </div>
        </ScrollArea>
      </div>
    </motion.div>
  );
}

// HTTP Access Log Line - Collapsible Card
function HttpLogLine({ log }: { log: LogEntry }) {
  const [isExpanded, setIsExpanded] = useState(false);

  // Safe access to httpData
  const http = log.httpData;
  if (!http) return null; // Should not happen given component usage, but safe guard

  const queryParams = http.queryParams || {};
  const queryParamCount = Object.keys(queryParams).length;

  // Status color
  const statusColor = http.status >= 500 ? 'text-red-400 border-red-500/30 bg-red-500/10' :
    http.status >= 400 ? 'text-yellow-400 border-yellow-500/30 bg-yellow-500/10' :
      http.status >= 300 ? 'text-blue-400 border-blue-500/30 bg-blue-500/10' :
        'text-emerald-400 border-emerald-500/30 bg-emerald-500/10';

  // Method color
  const methodColors: Record<string, string> = {
    GET: 'text-blue-400 bg-blue-400/10 border-blue-400/20',
    POST: 'text-emerald-400 bg-emerald-400/10 border-emerald-400/20',
    PUT: 'text-orange-400 bg-orange-400/10 border-orange-400/20',
    PATCH: 'text-purple-400 bg-purple-400/10 border-purple-400/20',
    DELETE: 'text-red-400 bg-red-400/10 border-red-400/20',
    HEAD: 'text-zinc-400 bg-zinc-400/10 border-zinc-400/20',
    OPTIONS: 'text-cyan-400 bg-cyan-400/10 border-cyan-400/20',
  };

  return (
    <div className={`group rounded-md border border-white/5 transition-all overflow-hidden ${isExpanded ? 'bg-white/[0.04]' : 'bg-transparent hover:bg-white/[0.02]'}`}>
      {/* Header Row - Clickable */}
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="w-full flex items-center gap-3 px-3 py-1.5 text-left select-none"
      >
        <span className={`transition-transform duration-200 text-zinc-500 ${isExpanded ? 'rotate-90' : ''}`}>
          <ChevronRight className="w-3.5 h-3.5" />
        </span>

        <span className="text-[11px] text-zinc-600 font-mono w-16 shrink-0">{http.timestamp}</span>

        <Badge variant="outline" className={`h-5 w-14 justify-center text-[10px] font-bold border ${methodColors[http.method] || 'text-zinc-400 border-zinc-800'}`}>
          {http.method}
        </Badge>

        <span className={`px-1.5 py-0.5 rounded text-[11px] font-mono border ${statusColor}`}>
          {http.status}
        </span>

        <div className="flex-1 min-w-0 flex items-center gap-2">
          <span className="text-zinc-300 truncate font-medium text-sm" title={http.path}>
            {http.path}
          </span>
          {queryParamCount > 0 && (
            <Badge variant="secondary" className="h-4 px-1 text-[9px] bg-zinc-800 text-zinc-400 gap-0.5 font-normal">
              <span>?</span>
              {queryParamCount}
            </Badge>
          )}
        </div>

        <span className="text-zinc-600 text-[10px] shrink-0 font-mono hidden sm:block">
          {formatBytes(http.size)}
        </span>
      </button>

      <AnimatePresence>
        {isExpanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <div className="px-4 pb-4 pt-2 border-t border-white/5 space-y-4">
              {/* Query Params */}
              {queryParamCount > 0 && (
                <div>
                  <h4 className="text-[10px] uppercase tracking-wider text-zinc-500 font-semibold mb-2">Query Parameters</h4>
                  <div className="bg-black/40 rounded border border-white/5 overflow-hidden">
                    {Object.entries(queryParams).map(([k, v]) => (
                      <div key={k} className="flex border-b border-white/5 last:border-0 px-3 py-1.5 text-xs">
                        <span className="w-32 text-blue-400 shrink-0 font-mono">{k}</span>
                        <span className="text-zinc-300 break-all font-mono">{v}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Request Details Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <h4 className="text-[10px] uppercase tracking-wider text-zinc-500 font-semibold mb-2">Request Details</h4>
                  <div className="space-y-1.5">
                    <DetailRow label="Client IP" value={http.ip} icon={Globe} />
                    <DetailRow label="Protocol" value={http.protocol} icon={Monitor} />
                    <DetailRow label="Payload Size" value={formatBytes(http.size)} icon={Clock} />
                    <DetailRow label="Browser" value={`${http.browser} on ${http.os}`} icon={Monitor} />
                  </div>
                </div>

                <div>
                  <h4 className="text-[10px] uppercase tracking-wider text-zinc-500 font-semibold mb-2">Headers (Detected)</h4>
                  <div className="space-y-2">
                    {http.referrer && (
                      <div className="group">
                        <div className="text-[10px] text-zinc-500 mb-0.5 flex items-center gap-1">
                          <ExternalLink className="w-3 h-3" /> Referer
                        </div>
                        <div className="text-xs text-cyan-400 break-all bg-cyan-950/20 border border-cyan-900/30 rounded px-2 py-1 font-mono">
                          {http.referrer}
                        </div>
                      </div>
                    )}
                    <div className="group">
                      <div className="text-[10px] text-zinc-500 mb-0.5">User-Agent</div>
                      <div className="text-[10px] text-zinc-400 break-all bg-white/5 rounded px-2 py-1 font-mono">
                        {http.userAgent}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function DetailRow({ label, value, icon: Icon }: { label: string, value: string, icon: any }) {
  return (
    <div className="flex items-center gap-2 text-xs">
      <Icon className="w-3.5 h-3.5 text-zinc-600" />
      <span className="text-zinc-500 w-24 shrink-0">{label}:</span>
      <span className="text-zinc-300 font-mono">{value}</span>
    </div>
  );
}

// Regular App Log Line
function AppLogLine({ log }: { log: LogEntry }) {
  let colorClass = "text-zinc-400";
  let Icon = CheckCircle;

  switch (log.level) {
    case 'error': colorClass = "text-red-400"; Icon = AlertTriangle; break;
    case 'warning': colorClass = "text-yellow-400"; Icon = AlertTriangle; break;
    case 'success': colorClass = "text-emerald-400"; break;
    case 'debug': colorClass = "text-blue-400"; break;
  }

  return (
    <div className={`group flex items-start gap-3 py-1 px-3 rounded-sm hover:bg-white/[0.02] transition-colors ${log.level === 'error' ? 'bg-red-500/[0.03] border-l-2 border-red-500/50' : ''}`}>
      <span className="shrink-0 text-zinc-600 w-[70px] select-none text-[11px] pt-[2px] font-mono">
        {log.timestamp}
      </span>
      {(log.level === 'error' || log.level === 'warning') && (
        <Icon className={`w-3.5 h-3.5 shrink-0 mt-0.5 ${colorClass}`} />
      )}
      <span className={`break-words flex-1 leading-relaxed text-sm ${colorClass === "text-zinc-400" ? "text-zinc-300" : colorClass}`}>
        {log.message}
      </span>
    </div>
  );
}

// Helper
function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
}
