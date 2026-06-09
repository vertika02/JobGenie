import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Zap, X, ChevronUp } from 'lucide-react';

interface SourceCounts {
  serpapi: number;
  greenhouse: number;
  lever: number;
}

interface LiveJobFeedProps {
  newJobCount: number;
  isStreaming: boolean;
  sources: SourceCounts | null;
  onScrollToTop?: () => void;
  onDismiss?: () => void;
}

const LiveJobFeed: React.FC<LiveJobFeedProps> = ({
  newJobCount,
  isStreaming,
  sources,
  onScrollToTop,
  onDismiss,
}) => {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (isStreaming || newJobCount > 0) {
      setVisible(true);
    }
  }, [isStreaming, newJobCount]);

  const handleDismiss = () => {
    setVisible(false);
    onDismiss?.();
  };

  const totalSources = sources
    ? [
        sources.serpapi > 0 && `Google Jobs (${sources.serpapi})`,
        sources.greenhouse > 0 && `Greenhouse (${sources.greenhouse})`,
        sources.lever > 0 && `Lever (${sources.lever})`,
      ].filter(Boolean)
    : [];

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0, y: 60, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 60, scale: 0.95 }}
          transition={{ type: 'spring', stiffness: 400, damping: 30 }}
          className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 flex items-center gap-3 px-5 py-3 rounded-2xl shadow-2xl border border-violet-300/40 backdrop-blur-md"
          style={{
            background: 'linear-gradient(135deg, rgba(124,58,237,0.92) 0%, rgba(79,70,229,0.92) 100%)',
          }}
        >
          {/* Animated dot */}
          <span className="relative flex h-3 w-3 shrink-0">
            {isStreaming && (
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75" />
            )}
            <span
              className={`relative inline-flex rounded-full h-3 w-3 ${
                isStreaming ? 'bg-red-400' : 'bg-green-400'
              }`}
            />
          </span>

          <Zap size={16} className="text-yellow-300 shrink-0" />

          <div className="text-white text-sm font-medium leading-tight">
            {isStreaming ? (
              <span>Scanning all sources<span className="animate-pulse">…</span></span>
            ) : (
              <span>
                <strong>{newJobCount}</strong> new job{newJobCount !== 1 ? 's' : ''} found
                {totalSources.length > 0 && (
                  <span className="text-violet-200 font-normal">
                    {' '}· {totalSources.join(' · ')}
                  </span>
                )}
              </span>
            )}
          </div>

          {/* Scroll to top */}
          {!isStreaming && onScrollToTop && (
            <button
              onClick={onScrollToTop}
              className="flex items-center gap-1 bg-white/20 hover:bg-white/30 text-white text-xs font-medium px-3 py-1.5 rounded-xl transition-colors"
            >
              <ChevronUp size={13} />
              View
            </button>
          )}

          {/* Dismiss */}
          <button
            onClick={handleDismiss}
            className="text-white/70 hover:text-white transition-colors"
            aria-label="Dismiss"
          >
            <X size={16} />
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default LiveJobFeed;
