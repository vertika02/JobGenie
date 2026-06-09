import React, { useState, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
// import { Filter } from 'lucide-react';
import Layout from '../components/layout/Layout';
import SearchBar from '../components/common/SearchBar';
import JobList from '../components/jobs/JobList';
import LiveJobFeed from '../components/jobs/LiveJobFeed';
// import JobFilters from '../components/jobs/JobFilters';
import { saveJob, unsaveJob } from '../services/jobs';
// import Button from '../components/common/Button';
import { useJobSearch } from '../hooks/useJobs';
import { useJobAggregation } from '../hooks/useJobAggregation';
// import { JobType, ExperienceLevel } from '../types/job';
import { useAuth } from '../context/AuthContext';
import { getSavedJobs } from '../services/jobs';
import { getUserProfile } from '../services/auth';
import { useMemo } from 'react';
import { Zap, Wifi, WifiOff } from 'lucide-react';

const JobSearchPage: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  
  // Get search params from URL
  const searchParams = new URLSearchParams(location.search);
  const queryParam = searchParams.get('query') || '';
  const locationParam = searchParams.get('location') || '';

  // State for managing job search
  const [savedJobIds, setSavedJobIds] = useState<string[]>(user?.savedJobs || []);

  // ── Aggregation (new) ─────────────────────────────────────────────────────
  const topRef = useRef<HTMLDivElement>(null);
  const {
    triggerSearch,
    streamingJobs,
    isStreaming,
    sources,
    stats,
    error: aggError,
    clearStreamingJobs,
    isConnected,
  } = useJobAggregation();

  const handleAggregateSearch = () => {
    triggerSearch(queryParam || 'Software Engineer', locationParam);
  };
  // ─────────────────────────────────────────────────────────────────────────

  // Initialize saved jobs from user data and update when user changes
  React.useEffect(() => {
    
    if (user) { 
      
    }
  }, [user]);  // Depend on entire user object
  
  
  // Initialize job search hook with initial URL params
const initialParams = useMemo(() => ({
  query: queryParam,
  location: locationParam
}), [queryParam, locationParam]);

const { jobs, totalJobs, currentPage, isLoading, error, updateSearch, nextPage, prevPage, setJobs } = useJobSearch(
  initialParams,
  savedJobIds
);

  
  // Update URL and trigger search
  const updateUrlAndSearch = (params: Record<string, string | undefined>) => {
    const urlParams = new URLSearchParams(location.search);
    Object.entries(params).forEach(([key, value]) => {
      if (value) {
        urlParams.set(key, value);
      } else {
        urlParams.delete(key);
      }
    });
    navigate({ search: urlParams.toString() }, { replace: true });
  };
  
  // Handle search submission
  const handleSearch = (query: string) => {
    updateUrlAndSearch({ query });
    
    updateSearch({
      query,
      location: locationParam,
    });
  };
  
  // Handle location search
  const handleLocationSearch = (locationValue: string) => {
    updateUrlAndSearch({ location: locationValue });
    
    updateSearch({
      query: queryParam,
      location: locationValue,

    });
  };
  

  // Handle job saving
  const handleSaveJob = async (jobId: string) => {
    if (!user) {
      navigate('/login?redirect=/jobs');
      return;
    }

    try {
      const job = jobs.find(j => j._id === jobId);
      if (!job) return;

      const savedJobIds = user?.savedJobs.map(saved  => saved._id) || [];
      console.log('Job ID:', jobId);
      console.log('Saved job IDs:', savedJobIds);
      const isSaved = savedJobIds.includes(jobId);
      console.log('Job found:', job);
      console.log(isSaved ? 'Job is already saved' : 'Job is not saved', {
        jobId,
        currentIsSaved: isSaved,
        jobIsSaved: job.isSaved,
        inSavedJobIds: savedJobIds.includes(jobId)
      });
      
      if (isSaved) {
        await unsaveJob(jobId);
        setSavedJobIds(prev => prev.filter(id => id !== jobId));
        console.log('Job unsaved:', jobId);
        console.log('Updated saved job IDs:', savedJobIds.filter(id => id !== jobId));
      } else {
        await saveJob(jobId);
        setSavedJobIds(prev => [...prev, jobId]);
      }

      // Reload page to get updated saved jobs
      window.location.reload();

      // Update the jobs list immediately
      console.log('Updating jobs list with new saved state');
      setJobs(jobs.map(j => {
        if (j._id === jobId) {
          const newState = !isSaved;
          console.log(`Updating job ${j._id} saved state to:`, newState);
          return { ...j, isSaved: newState };
        }
        return j;
      }));

      // Refresh user profile to get updated savedJobs
      console.log('Fetching updated user profile');
      const updatedUser = await getUserProfile();
      if (updatedUser?.savedJobs) {
        console.log('Updating savedJobIds from user profile:', updatedUser.savedJobs);
        setSavedJobIds(updatedUser.savedJobs);
      }
    } catch (error) {
      console.error('Error saving/unsaving job:', error);
    }
  };
  
  return (
    <Layout>
      {/* Live Feed Floating Banner */}
      <LiveJobFeed
        newJobCount={streamingJobs.length}
        isStreaming={isStreaming}
        sources={sources}
        onScrollToTop={() => topRef.current?.scrollIntoView({ behavior: 'smooth' })}
        onDismiss={clearStreamingJobs}
      />

      <div ref={topRef} className="bg-gray-50 min-h-screen pt-24 pb-16">
        <div className="container mx-auto px-4">
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Find Your Perfect Job</h1>
            <p className="text-gray-600">Discover opportunities that match your experience and preferences</p>
          </div>
          
          {/* Search Bar + Aggregate Button */}
          <div className="flex flex-col md:flex-row gap-4 mb-8">
            <div className="flex-grow">
              <SearchBar
                placeholder="Job title, keywords, or company"
                onSearch={handleSearch}
                initialValue={queryParam}
                debounceMs={500}
              />
            </div>
            
            <div className="md:w-64">
              <SearchBar
                placeholder="Location"
                onSearch={handleLocationSearch}
                initialValue={locationParam}
                debounceMs={500}
              />
            </div>

            {/* ── Search All Sources button (NEW) ─────────────────────── */}
            <button
              id="aggregate-search-btn"
              onClick={handleAggregateSearch}
              disabled={isStreaming}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl font-semibold text-sm text-white transition-all duration-200 disabled:opacity-60 disabled:cursor-not-allowed shrink-0"
              style={{
                background: isStreaming
                  ? 'linear-gradient(135deg, #7c3aed 0%, #4f46e5 100%)'
                  : 'linear-gradient(135deg, #7c3aed 0%, #4f46e5 100%)',
                boxShadow: isStreaming ? 'none' : '0 4px 15px rgba(124,58,237,0.4)',
              }}
            >
              {isStreaming ? (
                <><span className="animate-spin inline-block w-4 h-4 border-2 border-white/40 border-t-white rounded-full" />Scanning…</>
              ) : (
                <><Zap size={15} className="fill-yellow-300 text-yellow-300" />Search All Sources</>
              )}
            </button>

            {/* WebSocket connection indicator */}
            <div
              title={isConnected ? 'Live updates connected' : 'Live updates disconnected'}
              className="flex items-center shrink-0"
            >
              {isConnected
                ? <Wifi size={18} className="text-green-500" />
                : <WifiOff size={18} className="text-gray-400" />}
            </div>
          </div>
          
          <div className="flex flex-col md:flex-row gap-8">
            {/* Job Listings */}
            <div className="flex-grow">

              {/* ── Streaming results (NEW) ──────────────────────────────── */}
              {streamingJobs.length > 0 && (
                <div className="mb-6">
                  <div className="flex items-center gap-2 mb-3">
                    <span className="relative flex h-2.5 w-2.5">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-violet-400 opacity-75" />
                      <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-violet-500" />
                    </span>
                    <p className="text-sm font-semibold text-violet-700">
                      {streamingJobs.length} live results
                      {sources && (
                        <span className="text-violet-400 font-normal">
                          {' '}· {[
                            sources.serpapi > 0 && `Google Jobs (${sources.serpapi})`,
                            sources.greenhouse > 0 && `Greenhouse (${sources.greenhouse})`,
                            sources.lever > 0 && `Lever (${sources.lever})`,
                          ].filter(Boolean).join(' · ')}
                        </span>
                      )}
                      {stats && (
                        <span className="text-gray-400 font-normal text-xs ml-2">
                          +{stats.inserted} new · {stats.updated} updated
                        </span>
                      )}
                    </p>
                    <button
                      onClick={clearStreamingJobs}
                      className="ml-auto text-xs text-gray-400 hover:text-gray-600 underline underline-offset-2"
                    >
                      Clear
                    </button>
                  </div>
                  {aggError && (
                    <p className="text-sm text-red-500 mb-2">{aggError}</p>
                  )}
                  <JobList
                    jobs={streamingJobs}
                    isLoading={isStreaming}
                    savedJobs={savedJobIds}
                    onSaveJob={handleSaveJob}
                  />
                  <hr className="my-8 border-dashed border-gray-300" />
                  <p className="text-xs text-gray-400 mb-4">── Database results below ──</p>
                </div>
              )}
              {/* ─────────────────────────────────────────────────────────── */}

              {/* Results info */}
              {!isLoading && (
                <div className="bg-white rounded-lg shadow-sm p-4 mb-6">
                  <div className="flex justify-between items-center">
                    <p className="text-gray-600">
                      {totalJobs === 0 ? 'No jobs found' : `Showing ${(currentPage - 1) * 10 + 1}-${Math.min(currentPage * 10, totalJobs)} of ${totalJobs} jobs`}
                    </p>
                    
                  </div>
                </div>
              )}
              
              {/* Job list */}
              <JobList
                jobs={jobs}
                isLoading={isLoading}
                error={error}
                savedJobs={savedJobIds}
                onSaveJob={handleSaveJob}
              />
              
              {/* Pagination */}
              {!isLoading && totalJobs > 0 && (
                <div className="mt-8 flex justify-center">
                  <div className="inline-flex rounded-md shadow-sm">
                    <button
                      onClick={prevPage}
                      disabled={currentPage === 1}
                      className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-l-md hover:bg-gray-50 disabled:opacity-50 disabled:pointer-events-none"
                    >
                      Previous
                    </button>
                    <span className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border-t border-b border-gray-300">
                      Page {currentPage}
                    </span>
                    <button
                      onClick={nextPage}
                      disabled={currentPage * 10 >= totalJobs}
                      className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-r-md hover:bg-gray-50 disabled:opacity-50 disabled:pointer-events-none"
                    >
                      Next
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
};

export default JobSearchPage;