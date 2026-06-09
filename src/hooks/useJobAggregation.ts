import { useEffect, useRef, useState, useCallback } from 'react';
import { io, Socket } from 'socket.io-client';
import { Job } from '@/types/job';

const SOCKET_URL = import.meta.env.VITE_API_URL
  ? new URL(import.meta.env.VITE_API_URL).origin
  : 'http://localhost:5000';

interface AggregationSource {
  serpapi: number;
  greenhouse: number;
  lever: number;
}

interface AggregationStats {
  inserted: number;
  updated: number;
  skipped: number;
}

interface UseJobAggregationReturn {
  triggerSearch: (query: string, location?: string) => Promise<void>;
  streamingJobs: Job[];
  isStreaming: boolean;
  sources: AggregationSource | null;
  stats: AggregationStats | null;
  error: string | null;
  clearStreamingJobs: () => void;
  isConnected: boolean;
}

export function useJobAggregation(): UseJobAggregationReturn {
  const socketRef = useRef<Socket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [streamingJobs, setStreamingJobs] = useState<Job[]>([]);
  const [isStreaming, setIsStreaming] = useState(false);
  const [sources, setSources] = useState<AggregationSource | null>(null);
  const [stats, setStats] = useState<AggregationStats | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Connect to Socket.io on mount
  useEffect(() => {
    const socket = io(SOCKET_URL, {
      transports: ['websocket', 'polling'],
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
    });

    socket.on('connect', () => {
      console.log('[useJobAggregation] Socket connected:', socket.id);
      setIsConnected(true);
    });

    socket.on('disconnect', () => {
      console.log('[useJobAggregation] Socket disconnected');
      setIsConnected(false);
    });

    socket.on('new_jobs', ({ source, jobs }: { source: string; jobs: Job[] }) => {
      console.log(`[useJobAggregation] new_jobs from ${source}:`, jobs.length);
      setStreamingJobs(prev => {
        // Deduplicate by _id / sourceUrl
        const existingIds = new Set(prev.map(j => j._id || j.sourceUrl));
        const fresh = jobs.filter(j => !existingIds.has(j._id || j.sourceUrl));
        return [...fresh, ...prev];
      });
    });

    socketRef.current = socket;

    return () => {
      socket.disconnect();
    };
  }, []);

  const triggerSearch = useCallback(async (query: string, location = '') => {
    setIsStreaming(true);
    setError(null);
    setStreamingJobs([]);
    setSources(null);
    setStats(null);

    try {
      const res = await fetch('http://localhost:5000/api/aggregate/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query, location }),
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.message || 'Aggregation failed');
      }

      const data = await res.json();
      setSources(data.sources);
      setStats(data.stats);

      // Merge final DB result (includes pre-existing seeded jobs matching query)
      if (data.jobs?.length) {
        setStreamingJobs(data.jobs);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to fetch aggregated jobs');
    } finally {
      setIsStreaming(false);
    }
  }, []);

  const clearStreamingJobs = useCallback(() => {
    setStreamingJobs([]);
    setSources(null);
    setStats(null);
    setError(null);
  }, []);

  return {
    triggerSearch,
    streamingJobs,
    isStreaming,
    sources,
    stats,
    error,
    clearStreamingJobs,
    isConnected,
  };
}
