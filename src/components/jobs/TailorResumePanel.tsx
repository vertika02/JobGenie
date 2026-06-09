import React, { useState } from 'react';
import { Sparkles, Loader2, Copy, CheckCheck, AlertCircle } from 'lucide-react';
import { tailorResume } from '../../services/ai';
import { useAuth } from '../../context/AuthContext';

interface TailorResumePanelProps {
  jobDescription: string;
}

// Hardcoded test profile — Phase 2 will pull this from the real user profile
const TEST_PROFILE_SUMMARY =
  'Experienced software engineer with 5 years in React and Node.js. ' +
  'Built scalable web applications, REST APIs, and led cross-functional teams. ' +
  'Strong background in TypeScript, MongoDB, and cloud deployment.';

const TailorResumePanel: React.FC<TailorResumePanelProps> = ({ jobDescription }) => {
  const { isAuthenticated } = useAuth();
  const [tailoredText, setTailoredText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  const handleTailor = async () => {
    if (!isAuthenticated) {
      setError('Please sign in to use AI Resume Tailoring.');
      return;
    }

    setIsLoading(true);
    setError('');
    setTailoredText('');

    try {
      const result = await tailorResume(TEST_PROFILE_SUMMARY, jobDescription);
      setTailoredText(result);
    } catch (err: any) {
      const msg = err?.response?.data?.message || 'Failed to generate tailored resume. Please try again.';
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopy = async () => {
    if (!tailoredText) return;
    await navigator.clipboard.writeText(tailoredText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="mt-8 rounded-2xl border border-violet-200 bg-gradient-to-br from-violet-50 to-purple-50 p-6 shadow-sm">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <div className="flex items-center justify-center w-8 h-8 rounded-full bg-violet-100">
            <Sparkles size={16} className="text-violet-600" />
          </div>
          <div>
            <h3 className="text-base font-semibold text-gray-900">AI Resume Tailoring</h3>
            <p className="text-xs text-gray-500">Powered by Google Gemini</p>
          </div>
        </div>

        <button
          id="tailor-resume-btn"
          onClick={handleTailor}
          disabled={isLoading}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-700 disabled:opacity-60 disabled:cursor-not-allowed text-white text-sm font-medium transition-colors duration-150"
        >
          {isLoading ? (
            <>
              <Loader2 size={14} className="animate-spin" />
              Tailoring…
            </>
          ) : (
            <>
              <Sparkles size={14} />
              Tailor Resume ✨
            </>
          )}
        </button>
      </div>

      {/* Error state */}
      {error && (
        <div className="flex items-start gap-2 rounded-lg bg-red-50 border border-red-200 p-3 text-sm text-red-700 mb-4">
          <AlertCircle size={15} className="mt-0.5 shrink-0" />
          {error}
        </div>
      )}

      {/* Result textarea */}
      {tailoredText && (
        <div className="mt-2">
          <div className="flex items-center justify-between mb-2">
            <p className="text-xs font-medium text-violet-700 uppercase tracking-wide">
              Tailored Summary — ready to copy
            </p>
            <button
              id="copy-tailored-text-btn"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-medium bg-violet-100 hover:bg-violet-200 text-violet-700 transition-colors"
            >
              {copied ? (
                <><CheckCheck size={12} /> Copied!</>
              ) : (
                <><Copy size={12} /> Copy text</>
              )}
            </button>
          </div>
          <textarea
            id="tailored-resume-output"
            value={tailoredText}
            onChange={(e) => setTailoredText(e.target.value)}
            rows={8}
            className="w-full rounded-lg border border-violet-200 bg-white p-3 text-sm text-gray-800 leading-relaxed resize-y focus:outline-none focus:ring-2 focus:ring-violet-400"
          />
          <p className="mt-1.5 text-xs text-gray-400">
            You can edit the text above before copying.
          </p>
        </div>
      )}

      {/* Idle hint */}
      {!tailoredText && !isLoading && !error && (
        <p className="text-sm text-gray-500">
          Click <strong>Tailor Resume ✨</strong> to rewrite your profile summary so it better matches this job description.
        </p>
      )}
    </div>
  );
};

export default TailorResumePanel;
