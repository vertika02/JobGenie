import React, { useState, useCallback } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { AlertCircle, CheckCircle2, XCircle, Loader2, Sparkles, ChevronDown, ChevronUp } from 'lucide-react';
import { AtsReport, AtsSuggestion, AtsPriority } from '@/types/ats';
import { Resume } from '@/types/resume';
import { getAtsScore } from '@/services/ai';

// ─── Resume → plain text serialiser ─────────────────────────────────────────

function resumeToText(resume: Resume): string {
  const { basics, education, workExperience, skills, certifications } = resume.content;
  const lines: string[] = [];

  // Basics
  if (basics.name) lines.push(basics.name);
  if (basics.email) lines.push(`Email: ${basics.email}`);
  if (basics.phone) lines.push(`Phone: ${basics.phone}`);
  if (basics.location) lines.push(`Location: ${basics.location}`);
  if (basics.summary) lines.push(`\nSummary:\n${basics.summary}`);

  // Experience
  if (workExperience?.length) {
    lines.push('\nWork Experience:');
    workExperience.forEach(w => {
      lines.push(`${w.position} at ${w.company} (${w.location}) — ${w.startDate} to ${w.current ? 'Present' : w.endDate}`);
      if (w.summary) lines.push(w.summary);
      if (w.highlights?.length) w.highlights.forEach(h => lines.push(`• ${h}`));
    });
  }

  // Education
  if (education?.length) {
    lines.push('\nEducation:');
    education.forEach(e => {
      lines.push(`${e.degree} in ${e.field} — ${e.institution} (${e.startDate} to ${e.endDate})`);
      if (e.gpa) lines.push(`GPA: ${e.gpa}`);
    });
  }

  // Skills
  if (skills?.length) {
    lines.push('\nSkills:');
    skills.forEach(s => lines.push(`${s.category}: ${s.items.join(', ')}`));
  }

  // Certifications
  if (certifications?.length) {
    lines.push('\nCertifications:');
    certifications.forEach(c => lines.push(`${c.name} — ${c.issuer} (${c.date})`));
  }

  return lines.join('\n');
}

// ─── Score helpers ────────────────────────────────────────────────────────────

function getScoreColor(score: number): { text: string; ring: string; bg: string; fill: string } {
  if (score >= 80) return { text: 'text-emerald-600', ring: 'ring-emerald-500', bg: 'bg-emerald-50', fill: '#10b981' };
  if (score >= 60) return { text: 'text-amber-600', ring: 'ring-amber-500', bg: 'bg-amber-50', fill: '#f59e0b' };
  if (score >= 40) return { text: 'text-orange-600', ring: 'ring-orange-500', bg: 'bg-orange-50', fill: '#f97316' };
  return { text: 'text-red-600', ring: 'ring-red-500', bg: 'bg-red-50', fill: '#ef4444' };
}

function getScoreLabel(score: number): string {
  if (score >= 80) return 'Excellent';
  if (score >= 60) return 'Good';
  if (score >= 40) return 'Fair';
  return 'Needs Work';
}

const PRIORITY_CONFIG: Record<AtsPriority, { label: string; color: string; icon: React.ReactNode }> = {
  high:   { label: 'High Priority',   color: 'bg-red-100 text-red-700 border-red-200',    icon: <XCircle size={13} className="text-red-500" /> },
  medium: { label: 'Medium Priority', color: 'bg-amber-100 text-amber-700 border-amber-200', icon: <AlertCircle size={13} className="text-amber-500" /> },
  low:    { label: 'Low Priority',    color: 'bg-blue-100 text-blue-700 border-blue-200',  icon: <CheckCircle2 size={13} className="text-blue-500" /> },
};

// ─── SVG Score Dial ──────────────────────────────────────────────────────────

const ScoreDial: React.FC<{ score: number }> = ({ score }) => {
  const colors = getScoreColor(score);
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (score / 100) * circumference;

  return (
    <div className="relative flex items-center justify-center w-40 h-40">
      <svg viewBox="0 0 120 120" className="w-40 h-40 -rotate-90">
        {/* Track */}
        <circle cx="60" cy="60" r={radius} fill="none" stroke="#e5e7eb" strokeWidth="10" />
        {/* Progress */}
        <circle
          cx="60" cy="60" r={radius}
          fill="none"
          stroke={colors.fill}
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          style={{ transition: 'stroke-dashoffset 1s ease-in-out' }}
        />
      </svg>
      {/* Centre text */}
      <div className="absolute flex flex-col items-center">
        <span className={`text-3xl font-extrabold leading-none ${colors.text}`}>{score}</span>
        <span className="text-xs text-gray-400 font-medium mt-0.5">/ 100</span>
      </div>
    </div>
  );
};

// ─── Keyword Chips ───────────────────────────────────────────────────────────

const KeywordChip: React.FC<{ label: string; variant: 'matched' | 'missing' }> = ({ label, variant }) => (
  <span
    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium border ${
      variant === 'matched'
        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
        : 'bg-red-50 text-red-700 border-red-200'
    }`}
  >
    {variant === 'matched' ? '✓' : '✗'} {label}
  </span>
);

// ─── Suggestion Card ─────────────────────────────────────────────────────────

const SuggestionCard: React.FC<{ suggestion: AtsSuggestion }> = ({ suggestion }) => {
  const cfg = PRIORITY_CONFIG[suggestion.priority];
  return (
    <div className={`flex items-start gap-3 p-3.5 rounded-xl border ${cfg.color}`}>
      <span className="shrink-0 mt-0.5">{cfg.icon}</span>
      <div className="min-w-0">
        <p className="text-xs font-semibold uppercase tracking-wide opacity-70 mb-0.5">{suggestion.category}</p>
        <p className="text-sm leading-relaxed">{suggestion.message}</p>
      </div>
    </div>
  );
};

// ─── Main Modal ───────────────────────────────────────────────────────────────

interface AtsScoreModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  resume: Resume | null;
}

const AtsScoreModal: React.FC<AtsScoreModalProps> = ({ open, onOpenChange, resume }) => {
  const [jobDescription, setJobDescription] = useState('');
  const [report, setReport] = useState<AtsReport | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showAllSuggestions, setShowAllSuggestions] = useState(false);

  const handleAnalyze = useCallback(async () => {
    if (!resume) return;

    const resumeText = resumeToText(resume);
    if (resumeText.trim().length < 50) {
      setError('Your resume has very little content. Please fill in at least the basic information before analysing.');
      return;
    }

    setLoading(true);
    setError('');
    setReport(null);

    try {
      const result = await getAtsScore(resumeText, jobDescription);
      setReport(result);
    } catch (err: any) {
      setError(err?.response?.data?.message || err?.message || 'Failed to analyse resume. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [resume, jobDescription]);

  const colors = report ? getScoreColor(report.score) : null;

  const highPriority = report?.suggestions.filter(s => s.priority === 'high') ?? [];
  const otherPriority = report?.suggestions.filter(s => s.priority !== 'high') ?? [];
  const visibleSuggestions = showAllSuggestions
    ? report?.suggestions
    : [...highPriority, ...otherPriority.slice(0, 2)];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto p-0">
        {/* ── Header ── */}
        <DialogHeader className="px-6 pt-6 pb-4 border-b sticky top-0 bg-white z-10">
          <DialogTitle className="flex items-center gap-2 text-lg font-bold text-gray-900">
            <span className="flex items-center justify-center w-8 h-8 rounded-full bg-violet-100">
              <Sparkles size={16} className="text-violet-600" />
            </span>
            ATS Score &amp; Insights
          </DialogTitle>
          <p className="text-sm text-gray-500 mt-1">
            Powered by Google Gemini · Paste a job description for a targeted analysis
          </p>
        </DialogHeader>

        <div className="px-6 py-5 space-y-6">
          {/* ── Job Description Input ── */}
          {!report && (
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                Job Description <span className="text-gray-400 font-normal">(optional but recommended)</span>
              </label>
              <textarea
                id="ats-job-description"
                value={jobDescription}
                onChange={e => setJobDescription(e.target.value)}
                placeholder="Paste the job description here for a targeted keyword match analysis..."
                rows={5}
                className="w-full rounded-xl border border-gray-200 bg-gray-50 p-3 text-sm text-gray-800 leading-relaxed resize-y focus:outline-none focus:ring-2 focus:ring-violet-400 focus:border-transparent transition-all"
              />
            </div>
          )}

          {/* ── Error ── */}
          {error && (
            <div className="flex items-start gap-2 rounded-xl bg-red-50 border border-red-200 p-3.5 text-sm text-red-700">
              <AlertCircle size={16} className="mt-0.5 shrink-0 text-red-500" />
              {error}
            </div>
          )}

          {/* ── Analyze button (pre-result) ── */}
          {!report && (
            <button
              id="ats-analyze-btn"
              onClick={handleAnalyze}
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 py-3 px-6 rounded-xl font-semibold text-sm text-white transition-all duration-200 disabled:opacity-60 disabled:cursor-not-allowed"
              style={{ background: 'linear-gradient(135deg, #7c3aed 0%, #4f46e5 100%)', boxShadow: '0 4px 15px rgba(124,58,237,0.35)' }}
            >
              {loading ? (
                <><Loader2 size={16} className="animate-spin" />Analysing with Gemini AI…</>
              ) : (
                <><Sparkles size={16} />Analyse Resume</>
              )}
            </button>
          )}

          {/* ── Results ── */}
          {report && colors && (
            <div className="space-y-6">
              {/* Score + Grade row */}
              <div className={`flex flex-col sm:flex-row items-center gap-6 p-5 rounded-2xl ${colors.bg} border border-opacity-20`}
                style={{ borderColor: colors.fill }}>
                <ScoreDial score={report.score} />
                <div className="flex-1 text-center sm:text-left">
                  <div className="flex items-baseline justify-center sm:justify-start gap-3 mb-1">
                    <span className={`text-5xl font-black ${colors.text}`}>{report.grade}</span>
                    <span className={`text-lg font-semibold ${colors.text} opacity-70`}>{getScoreLabel(report.score)}</span>
                  </div>
                  <p className="text-sm text-gray-600 leading-relaxed mt-2">{report.summary}</p>

                  {/* Re-analyse button */}
                  <button
                    onClick={() => { setReport(null); setJobDescription(''); }}
                    className="mt-4 text-xs text-violet-600 hover:text-violet-800 underline underline-offset-2 font-medium"
                  >
                    ← Run a new analysis
                  </button>
                </div>
              </div>

              {/* Keywords */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Matched */}
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
                  <h4 className="text-sm font-bold text-emerald-700 mb-3 flex items-center gap-1.5">
                    <CheckCircle2 size={15} />
                    Matched Keywords ({report.matched_keywords.length})
                  </h4>
                  {report.matched_keywords.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5">
                      {report.matched_keywords.map(kw => (
                        <KeywordChip key={kw} label={kw} variant="matched" />
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-emerald-600 italic">No keyword matches found. Add more relevant skills.</p>
                  )}
                </div>

                {/* Missing */}
                <div className="rounded-xl border border-red-200 bg-red-50 p-4">
                  <h4 className="text-sm font-bold text-red-700 mb-3 flex items-center gap-1.5">
                    <XCircle size={15} />
                    Missing Keywords ({report.missing_keywords.length})
                  </h4>
                  {report.missing_keywords.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5">
                      {report.missing_keywords.map(kw => (
                        <KeywordChip key={kw} label={kw} variant="missing" />
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-red-600 italic">Great — no critical keywords missing!</p>
                  )}
                </div>
              </div>

              {/* Suggestions */}
              {report.suggestions.length > 0 && (
                <div>
                  <h4 className="text-sm font-bold text-gray-800 mb-3">
                    Actionable Suggestions ({report.suggestions.length})
                  </h4>
                  <div className="space-y-2.5">
                    {visibleSuggestions?.map((s, i) => (
                      <SuggestionCard key={i} suggestion={s} />
                    ))}
                  </div>

                  {report.suggestions.length > 3 && (
                    <button
                      onClick={() => setShowAllSuggestions(prev => !prev)}
                      className="mt-3 flex items-center gap-1.5 text-sm text-violet-600 hover:text-violet-800 font-medium"
                    >
                      {showAllSuggestions ? (
                        <><ChevronUp size={14} />Show less</>
                      ) : (
                        <><ChevronDown size={14} />Show all {report.suggestions.length} suggestions</>
                      )}
                    </button>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default AtsScoreModal;
