import React, { useState, useEffect } from "react";
import { 
  Briefcase, 
  FileText, 
  Sparkles, 
  GraduationCap, 
  MapPin, 
  Building, 
  Plus, 
  Check, 
  X, 
  Upload, 
  ChevronRight, 
  Copy, 
  AlertTriangle, 
  Info, 
  BookOpen, 
  Code, 
  Award, 
  RefreshCw, 
  Mail, 
  Phone, 
  Linkedin, 
  Github, 
  HelpCircle,
  TrendingUp,
  FileCheck,
  MessageSquare,
  Globe,
  Compass,
  AlertCircle
} from "lucide-react";
import { JobDescription, ResumeData, MatchResult, InterviewPrepResult } from "./types";
import JobList from "./components/JobList";

export default function App() {
  // Navigation / Tab states
  const [activeTab, setActiveTab] = useState<"matcher" | "placements" | "optimizer" | "interview" | "company" | "profile">("matcher");
  
  // Job Placements data states
  const [jobs, setJobs] = useState<{ predefined: JobDescription[]; custom: JobDescription[] }>({
    predefined: [],
    custom: []
  });
  const [selectedJob, setSelectedJob] = useState<JobDescription | null>(null);

  // Resume uploading & parsing states
  const [uploadMode, setUploadMode] = useState<"upload" | "paste">("upload");
  const [pastedText, setPastedText] = useState("");
  const [dragActive, setDragActive] = useState(false);
  const [resumeFileName, setResumeFileName] = useState<string | null>(null);
  
  // App state
  const [isLoading, setIsLoading] = useState(false);
  const [loadingStep, setLoadingStep] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Loaded data
  const [parsedResume, setParsedResume] = useState<ResumeData | null>(null);
  const [matchResult, setMatchResult] = useState<MatchResult | null>(null);
  const [interviewPrep, setInterviewPrep] = useState<InterviewPrepResult | null>(null);

  // Feedback states
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const [expandedQuestion, setExpandedQuestion] = useState<number | null>(0);

  // Fetch jobs on component mount
  useEffect(() => {
    fetchJobs();
  }, []);

  const fetchJobs = async () => {
    try {
      const res = await fetch("/api/jobs");
      if (!res.ok) throw new Error("Failed to load campus placements list.");
      const data = await res.json();
      setJobs(data);
      // Auto-select first job if none selected
      if (data.predefined && data.predefined.length > 0) {
        setSelectedJob(data.predefined[0]);
      }
    } catch (err: any) {
      console.error(err);
      setError("Failed to fetch placement jobs. Please refresh the page.");
    }
  };

  // Add custom placement job
  const handleAddCustomJob = async (jobData: any) => {
    try {
      const res = await fetch("/api/jobs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(jobData),
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || "Failed to create custom job.");
      }

      const newJob = await res.json();
      setJobs(prev => ({
        ...prev,
        custom: [newJob, ...prev.custom]
      }));
      setSelectedJob(newJob);
      setSuccessMsg(`Successfully added ${newJob.title} at ${newJob.company}!`);
      setTimeout(() => setSuccessMsg(null), 4000);
    } catch (err: any) {
      throw err;
    }
  };

  // Parse Resume API call
  const handleParseResume = async (payload: { textContent?: string; pdfBase64?: string; fileName?: string }) => {
    setIsLoading(true);
    setLoadingStep("AI is parsing resume content and extracting profile schema...");
    setError(null);
    try {
      const res = await fetch("/api/parse-resume", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || "Failed to parse resume.");
      }

      const { parsedData } = await res.json();
      setParsedResume(parsedData);
      
      // If we have a selected job, immediately run the matching engine
      if (selectedJob) {
        await triggerMatchEngine(parsedData, selectedJob);
      } else {
        setIsLoading(false);
      }
    } catch (err: any) {
      console.error(err);
      setError(`Parsing failed: ${err.message || "An unexpected error occurred"}`);
      setIsLoading(false);
    }
  };

  // Match resume with current selected job description
  const triggerMatchEngine = async (resume: ResumeData, job: JobDescription) => {
    setIsLoading(true);
    setLoadingStep(`Running AI matching and interview readiness analytics against ${job.company} - ${job.title}...`);
    try {
      const [matchRes, prepRes] = await Promise.all([
        fetch("/api/match", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ resumeData: resume, jobDescription: job }),
        }),
        fetch("/api/interview-prep", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ resumeData: resume, jobDescription: job }),
        })
      ]);

      if (!matchRes.ok) {
        const errData = await matchRes.json();
        throw new Error(errData.error || "Failed to run job matching analytics.");
      }
      if (!prepRes.ok) {
        const errData = await prepRes.json();
        throw new Error(errData.error || "Failed to generate interview preparation guide.");
      }

      const { matchResult: result } = await matchRes.json();
      const { prepResult: prep } = await prepRes.json();

      setMatchResult(result);
      setInterviewPrep(prep);
    } catch (err: any) {
      console.error(err);
      setError(`Matching evaluation failed: ${err.message || "An unexpected error occurred"}`);
    } finally {
      setIsLoading(false);
    }
  };

  // Handle PDF file selection
  const handleFileChange = (file: File) => {
    if (!file) return;
    setResumeFileName(file.name);
    
    if (file.type === "application/pdf") {
      const reader = new FileReader();
      reader.onload = async () => {
        try {
          const resultStr = reader.result as string;
          const base64String = resultStr.split(",")[1];
          await handleParseResume({ pdfBase64: base64String, fileName: file.name });
        } catch (err: any) {
          setError("Failed to convert PDF file to base64 format.");
        }
      };
      reader.readAsDataURL(file);
    } else {
      // Parse as plain text (txt etc)
      const reader = new FileReader();
      reader.onload = async () => {
        await handleParseResume({ textContent: reader.result as string, fileName: file.name });
      };
      reader.readAsText(file);
    }
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileChange(e.dataTransfer.files[0]);
    }
  };

  // Handle direct text paste submission
  const handlePasteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pastedText.trim()) {
      setError("Please paste your resume text before analyzing.");
      return;
    }
    setResumeFileName("Pasted_Resume_Text.txt");
    await handleParseResume({ textContent: pastedText });
  };

  // Handle switching job from selection
  const handleSelectJob = async (job: JobDescription) => {
    setSelectedJob(job);
    if (parsedResume) {
      await triggerMatchEngine(parsedResume, job);
    }
  };

  // Reset current analysis to do a new upload
  const handleReset = () => {
    setParsedResume(null);
    setMatchResult(null);
    setInterviewPrep(null);
    setResumeFileName(null);
    setPastedText("");
    setError(null);
  };

  // Trigger matching again for updated job or changes
  const handleReanalyze = async () => {
    if (parsedResume && selectedJob) {
      await triggerMatchEngine(parsedResume, selectedJob);
    }
  };

  const copyToClipboard = (text: string, index: number) => {
    navigator.clipboard.writeText(text);
    setCopiedIndex(index);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  return (
    <div className="min-h-screen bg-slate-50 flex font-sans text-slate-800">
      
      {/* SIDEBAR NAVIGATION (High Density style) */}
      <aside className="w-64 bg-slate-900 flex flex-col shrink-0 text-slate-300">
        <div className="p-5 flex-1">
          {/* Brand Header */}
          <div className="flex items-center gap-2.5 mb-8">
            <div className="w-8 h-8 bg-blue-500 rounded-lg flex items-center justify-center text-white font-bold shadow-md shadow-blue-500/20">
              <Sparkles className="h-4 w-4 text-white animate-pulse" />
            </div>
            <div>
              <span className="text-white font-extrabold text-base tracking-tight flex items-center gap-1">
                Campus <span className="text-blue-400">FitMatch</span>
              </span>
              <p className="text-[10px] text-slate-400 tracking-wider uppercase font-mono">
                AI Resume Placement Engine
              </p>
            </div>
          </div>

          {/* Nav Items */}
          <nav className="space-y-1">
            <button
              onClick={() => setActiveTab("matcher")}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-semibold transition-all duration-150 ${
                activeTab === "matcher" 
                  ? "bg-blue-600 text-white shadow-md shadow-blue-600/10" 
                  : "hover:bg-slate-800 text-slate-400 hover:text-white"
              }`}
            >
              <TrendingUp className="h-4.5 w-4.5" />
              <span>Resume Matcher</span>
            </button>
            <button
              onClick={() => setActiveTab("placements")}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-semibold transition-all duration-150 ${
                activeTab === "placements" 
                  ? "bg-blue-600 text-white shadow-md shadow-blue-600/10" 
                  : "hover:bg-slate-800 text-slate-400 hover:text-white"
              }`}
            >
              <Briefcase className="h-4.5 w-4.5" />
              <span>Placement Portal</span>
            </button>
            <button
              onClick={() => setActiveTab("optimizer")}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-semibold transition-all duration-150 relative ${
                activeTab === "optimizer" 
                  ? "bg-blue-600 text-white shadow-md shadow-blue-600/10" 
                  : "hover:bg-slate-800 text-slate-400 hover:text-white"
              }`}
            >
              <Sparkles className="h-4.5 w-4.5" />
              <span>Resume Optimizer</span>
              {matchResult && matchResult.keywordSuggestions.length > 0 && (
                <span className="absolute right-3 top-2.5 flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-blue-500"></span>
                </span>
              )}
            </button>
            <button
              onClick={() => setActiveTab("interview")}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-semibold transition-all duration-150 relative ${
                activeTab === "interview" 
                  ? "bg-blue-600 text-white shadow-md shadow-blue-600/10" 
                  : "hover:bg-slate-800 text-slate-400 hover:text-white"
              }`}
            >
              <MessageSquare className="h-4.5 w-4.5" />
              <span>Interview Prep</span>
              {interviewPrep && (
                <span className="absolute right-3 top-2.5 flex h-2 w-2">
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                </span>
              )}
            </button>
            <button
              onClick={() => setActiveTab("company")}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-semibold transition-all duration-150 relative ${
                activeTab === "company" 
                  ? "bg-blue-600 text-white shadow-md shadow-blue-600/10" 
                  : "hover:bg-slate-800 text-slate-400 hover:text-white"
              }`}
            >
              <Building className="h-4.5 w-4.5" />
              <span>Company Insights</span>
              {interviewPrep && (
                <span className="absolute right-3 top-2.5 flex h-2 w-2">
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-blue-400"></span>
                </span>
              )}
            </button>
            <button
              onClick={() => setActiveTab("profile")}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-semibold transition-all duration-150 ${
                activeTab === "profile" 
                  ? "bg-blue-600 text-white shadow-md shadow-blue-600/10" 
                  : "hover:bg-slate-800 text-slate-400 hover:text-white"
              }`}
            >
              <FileText className="h-4.5 w-4.5" />
              <span>Parsed Profile</span>
            </button>
          </nav>

          {/* Quick stats panel */}
          {matchResult && (
            <div className="mt-8 bg-slate-800/50 rounded-xl p-4 border border-slate-800">
              <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block mb-1">Current Match Score</span>
              <div className="flex items-baseline gap-1.5">
                <span className="text-3xl font-black text-white">{matchResult.score}%</span>
                <span className={`text-xs font-semibold ${matchResult.score >= 80 ? 'text-emerald-400' : matchResult.score >= 60 ? 'text-amber-400' : 'text-rose-400'}`}>
                  {matchResult.score >= 80 ? 'Excellent' : matchResult.score >= 60 ? 'Good' : 'Needs Work'}
                </span>
              </div>
              <p className="text-[11px] text-slate-400 mt-2 line-clamp-3">
                {matchResult.overallAssessment}
              </p>
            </div>
          )}
        </div>

        {/* Footer info in Sidebar */}
        <div className="mt-auto p-4 border-t border-slate-850 bg-slate-950/40 text-xs">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-slate-700 border border-slate-600 flex items-center justify-center text-white font-bold text-xs shrink-0">
              {parsedResume?.contactInfo?.name?.substring(0,2).toUpperCase() || "ST"}
            </div>
            <div className="overflow-hidden">
              <div className="text-white font-semibold truncate">
                {parsedResume?.contactInfo?.name || "Student Portal"}
              </div>
              <div className="text-[10px] text-slate-400 truncate">
                {parsedResume?.contactInfo?.email || "Season 2026 Drive"}
              </div>
            </div>
          </div>
        </div>
      </aside>

      {/* MAIN CONTENT WORKSPACE */}
      <main className="flex-1 flex flex-col min-w-0">
        
        {/* HEADER / CONTEXT BAR */}
        <header id="context-header" className="bg-white border-b border-slate-200 py-3.5 px-6 flex justify-between items-center shrink-0">
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-[10px] tracking-wider uppercase font-semibold text-blue-600 bg-blue-50 px-2 py-0.5 rounded">
                Active Placement Drive
              </span>
              <div className="flex items-center space-x-1 bg-emerald-50 px-2 py-0.5 rounded">
                <div className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-ping"></div>
                <span className="font-sans font-medium text-[9px] text-emerald-800">Live</span>
              </div>
            </div>
            
            {selectedJob ? (
              <h1 className="text-lg font-bold text-slate-900 mt-1 flex items-center gap-2">
                <span>Matching against:</span>
                <span className="text-blue-600">{selectedJob.title}</span>
                <span className="text-slate-400 text-sm font-normal">at {selectedJob.company}</span>
              </h1>
            ) : (
              <h1 className="text-lg font-bold text-slate-900 mt-1">Select a Job Placement Drive</h1>
            )}
          </div>

          <div className="flex gap-2">
            {parsedResume && (
              <button
                onClick={handleReset}
                className="px-3.5 py-1.5 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg text-xs font-bold shadow-xs text-slate-700 flex items-center gap-1.5 transition"
              >
                <RefreshCw className="h-3.5 w-3.5 text-slate-500" />
                Reset Resume
              </button>
            )}
            <button
              onClick={() => setActiveTab("placements")}
              className="px-3.5 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-bold shadow-xs flex items-center gap-1.5 transition"
            >
              <Briefcase className="h-3.5 w-3.5 text-slate-400" />
              Switch Placement Drive
            </button>
          </div>
        </header>

        {/* NOTIFICATIONS & MESSAGES */}
        {error && (
          <div className="mx-6 mt-4 bg-rose-50 border border-rose-200 text-rose-700 text-xs p-3.5 rounded-xl font-semibold flex items-center gap-2">
            <AlertTriangle className="h-4.5 w-4.5 shrink-0" />
            <span>{error}</span>
            <button onClick={() => setError(null)} className="ml-auto text-rose-400 hover:text-rose-600">
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {successMsg && (
          <div className="mx-6 mt-4 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs p-3.5 rounded-xl font-semibold flex items-center gap-2">
            <Check className="h-4.5 w-4.5 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* LOADING STATE VIEW */}
        {isLoading && (
          <div className="flex-1 flex flex-col items-center justify-center p-8 bg-slate-50/50 backdrop-blur-xs">
            <div className="bg-white border border-slate-200 p-8 rounded-2xl shadow-xl max-w-sm w-full text-center space-y-4 animate-pulse">
              <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center mx-auto text-blue-600">
                <RefreshCw className="h-6 w-6 animate-spin" />
              </div>
              <div>
                <h3 className="font-bold text-slate-900">Evaluating Resume Alignment</h3>
                <p className="text-xs text-slate-500 mt-1">{loadingStep}</p>
              </div>
              <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                <div className="bg-blue-600 h-full w-[65%] animate-infinite-scroll"></div>
              </div>
            </div>
          </div>
        )}

        {/* ACTIVE TABS VIEWS */}
        {!isLoading && (
          <div className="flex-1 overflow-y-auto p-6">
            
            {/* TAB 1: RESUME MATCHER CORE VIEW */}
            {activeTab === "matcher" && (
              <div className="grid grid-cols-12 gap-6 h-full">
                
                {/* 1. LEFT COLUMN: EXTRACTED PROFILE / RESUME UPLOAD ZONE (4/12) */}
                <section className="col-span-12 lg:col-span-4 flex flex-col gap-5">
                  
                  {/* RESUME RESUBMISSION / FILE SELECTOR */}
                  <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-[10px] uppercase font-mono font-bold text-slate-400 tracking-wider">
                        Resume Input Source
                      </span>
                      {resumeFileName && (
                        <span className="text-[10px] bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded font-bold border border-emerald-200">
                          Uploaded
                        </span>
                      )}
                    </div>
                    
                    {!parsedResume ? (
                      <div>
                        {/* Tab-styled Selector */}
                        <div className="flex border-b border-slate-100 mb-3">
                          <button
                            onClick={() => setUploadMode("upload")}
                            className={`flex-1 pb-2 text-xs font-bold border-b-2 text-center transition ${
                              uploadMode === "upload" 
                                ? "border-blue-500 text-blue-600" 
                                : "border-transparent text-slate-400 hover:text-slate-600"
                            }`}
                          >
                            Upload Resume
                          </button>
                          <button
                            onClick={() => setUploadMode("paste")}
                            className={`flex-1 pb-2 text-xs font-bold border-b-2 text-center transition ${
                              uploadMode === "paste" 
                                ? "border-blue-500 text-blue-600" 
                                : "border-transparent text-slate-400 hover:text-slate-600"
                            }`}
                          >
                            Paste Text Plain
                          </button>
                        </div>

                        {uploadMode === "upload" ? (
                          <div
                            onDragEnter={handleDrag}
                            onDragOver={handleDrag}
                            onDragLeave={handleDrag}
                            onDrop={handleDrop}
                            className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-all ${
                              dragActive 
                                ? "border-blue-500 bg-blue-50/20" 
                                : "border-slate-200 hover:border-slate-350 bg-slate-50/50"
                            }`}
                          >
                            <input
                              id="file-upload-input"
                              type="file"
                              className="hidden"
                              accept=".pdf,.txt"
                              onChange={(e) => {
                                if (e.target.files && e.target.files[0]) {
                                  handleFileChange(e.target.files[0]);
                                }
                              }}
                            />
                            <label htmlFor="file-upload-input" className="cursor-pointer space-y-2 block">
                              <div className="w-10 h-10 bg-blue-50 rounded-xl flex items-center justify-center mx-auto text-blue-600">
                                <Upload className="h-5 w-5" />
                              </div>
                              <div>
                                <p className="text-xs font-bold text-slate-800">
                                  Drag & drop resume here
                                </p>
                                <p className="text-[10px] text-slate-400 mt-1">
                                  Supports PDF & TXT formats directly
                                </p>
                              </div>
                              <span className="inline-block px-3 py-1 bg-white border border-slate-200 text-slate-600 text-[10px] font-bold rounded-lg shadow-2xs hover:bg-slate-50 mt-2">
                                Browse Files
                              </span>
                            </label>
                          </div>
                        ) : (
                          <form onSubmit={handlePasteSubmit} className="space-y-3">
                            <textarea
                              rows={5}
                              required
                              value={pastedText}
                              onChange={(e) => setPastedText(e.target.value)}
                              placeholder="Paste the full text copy of your resume here..."
                              className="w-full border border-slate-200 rounded-xl p-3 text-xs focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500 font-sans"
                            />
                            <button
                              type="submit"
                              className="w-full py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold text-xs shadow-xs transition"
                            >
                              Parse Plain Text Resume
                            </button>
                          </form>
                        )}
                      </div>
                    ) : (
                      <div className="flex items-center justify-between bg-slate-50 border border-slate-150 p-2.5 rounded-lg">
                        <div className="flex items-center gap-2 overflow-hidden">
                          <FileText className="h-5 w-5 text-blue-600 shrink-0" />
                          <div className="text-left overflow-hidden">
                            <p className="text-xs font-bold text-slate-800 truncate">
                              {resumeFileName || "Active Resume"}
                            </p>
                            <p className="text-[10px] text-slate-400">
                              Analyzed against drive criteria
                            </p>
                          </div>
                        </div>
                        <button
                          onClick={handleReset}
                          className="p-1 hover:bg-slate-200 text-slate-400 hover:text-slate-600 rounded"
                          title="Upload new resume"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )}
                  </div>

                  {/* PARSED CANDIDATE DETAILS CARD */}
                  <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col flex-1 shadow-xs overflow-hidden">
                    <div className="flex items-center justify-between mb-4 border-b border-slate-100 pb-2">
                      <h2 className="font-bold text-xs uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                        <FileCheck className="h-4 w-4 text-blue-600" />
                        Candidate Profile
                      </h2>
                      {parsedResume && (
                        <button 
                          onClick={() => setActiveTab("profile")}
                          className="text-[10px] text-blue-600 hover:underline font-bold"
                        >
                          View Full
                        </button>
                      )}
                    </div>

                    {!parsedResume ? (
                      <div className="flex-1 flex flex-col items-center justify-center text-center py-10 text-slate-400 space-y-2">
                        <FileText className="h-10 w-10 text-slate-300 stroke-1" />
                        <div>
                          <p className="text-xs font-bold">No Active Profile</p>
                          <p className="text-[10px] mt-0.5">Please upload or paste your resume to begin evaluation.</p>
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-4 flex-1 overflow-y-auto pr-1 text-left text-xs text-slate-600">
                        
                        {/* Personal info */}
                        <div className="pb-3 border-b border-slate-50">
                          <div className="text-sm font-black text-slate-800">
                            {parsedResume.contactInfo.name}
                          </div>
                          <div className="flex flex-wrap gap-x-3 gap-y-1 mt-1.5 text-slate-400 text-[10px]">
                            {parsedResume.contactInfo.email && (
                              <span className="flex items-center gap-1">
                                <Mail className="h-3 w-3" />
                                {parsedResume.contactInfo.email}
                              </span>
                            )}
                            {parsedResume.contactInfo.phone && (
                              <span className="flex items-center gap-1">
                                <Phone className="h-3 w-3" />
                                {parsedResume.contactInfo.phone}
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Education info */}
                        <div>
                          <label className="text-[10px] text-slate-400 block uppercase font-bold mb-1 tracking-wider">
                            Education
                          </label>
                          {parsedResume.education && parsedResume.education.length > 0 ? (
                            parsedResume.education.map((edu, idx) => (
                              <div key={idx} className="border-l-2 border-slate-100 pl-2.5 py-0.5 mb-2">
                                <div className="font-bold text-slate-800">{edu.degree} in {edu.major}</div>
                                <div className="text-slate-500 font-medium text-[11px]">{edu.school}</div>
                                <div className="text-[10px] text-slate-400 flex justify-between mt-0.5">
                                  <span>Grad: {edu.gradYear || "N/A"}</span>
                                  {edu.gpa && <span>GPA/Marks: {edu.gpa}</span>}
                                </div>
                              </div>
                            ))
                          ) : (
                            <p className="text-[11px] text-slate-400 italic">No education items listed.</p>
                          )}
                        </div>

                        {/* Technical Skills Extracted */}
                        <div>
                          <label className="text-[10px] text-slate-400 block uppercase font-bold mb-1.5 tracking-wider">
                            Extracted Skills ({parsedResume.skills.technical.length + parsedResume.skills.tools.length})
                          </label>
                          <div className="flex flex-wrap gap-1">
                            {parsedResume.skills.technical.slice(0, 8).map((skill, idx) => (
                              <span key={idx} className="px-2 py-0.5 bg-slate-100 text-slate-700 rounded text-[11px] font-medium font-mono">
                                {skill}
                              </span>
                            ))}
                            {parsedResume.skills.tools.slice(0, 5).map((tool, idx) => (
                              <span key={idx} className="px-2 py-0.5 bg-blue-50/40 text-blue-800 rounded text-[11px] font-medium font-mono border border-blue-50">
                                {tool}
                              </span>
                            ))}
                            {(parsedResume.skills.technical.length + parsedResume.skills.tools.length) > 13 && (
                              <span className="text-[10px] text-slate-400 self-center pl-1 font-semibold">
                                +{(parsedResume.skills.technical.length + parsedResume.skills.tools.length) - 13} more
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Key projects summary */}
                        <div>
                          <label className="text-[10px] text-slate-400 block uppercase font-bold mb-1 tracking-wider">
                            Projects & Milestones
                          </label>
                          <div className="space-y-1.5 max-h-[140px] overflow-y-auto pr-1">
                            {parsedResume.projects && parsedResume.projects.length > 0 ? (
                              parsedResume.projects.slice(0, 2).map((proj, idx) => (
                                <div key={idx} className="p-2 border border-slate-100 rounded bg-slate-50/50">
                                  <div className="text-[11px] font-bold text-slate-800">{proj.title}</div>
                                  <p className="text-[10px] text-slate-400 line-clamp-2 mt-0.5 leading-relaxed">
                                    {proj.description || proj.bullets?.[0]}
                                  </p>
                                </div>
                              ))
                            ) : (
                              <p className="text-[11px] text-slate-400 italic">No project listings found.</p>
                            )}
                          </div>
                        </div>

                      </div>
                    )}
                  </div>
                </section>

                {/* 2. MIDDLE COLUMN: MATCH SCORE & COMPONENT ALIGNMENT (5/12) */}
                <section className="col-span-12 lg:col-span-5 flex flex-col gap-5">
                  
                  {/* MAIN SCORE WIDGET */}
                  <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col items-center justify-center shadow-xs relative overflow-hidden text-center min-h-[310px]">
                    
                    {/* SVG background graphic */}
                    <div className="absolute -top-4 -right-4 p-4 opacity-5 text-slate-900 pointer-events-none">
                      <Briefcase className="w-28 h-28" />
                    </div>

                    {!matchResult ? (
                      <div className="space-y-3 py-6 max-w-xs">
                        <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-full flex items-center justify-center mx-auto">
                          <HelpCircle className="h-6 w-6 stroke-1.5" />
                        </div>
                        <h3 className="font-bold text-slate-800 text-sm">Matching Status: Idle</h3>
                        <p className="text-xs text-slate-500 leading-relaxed">
                          Once you submit your resume, the system analyzes alignment with <strong>{selectedJob?.title}</strong> instantly.
                        </p>
                      </div>
                    ) : (
                      <>
                        <span className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-widest mb-4 block">
                          NLP Match Diagnostics
                        </span>

                        {/* Radial progress circle */}
                        <div className="relative flex items-center justify-center">
                          <svg className="w-36 h-36 transform -rotate-90">
                            <circle 
                              cx="72" 
                              cy="72" 
                              r="64" 
                              stroke="#f1f5f9" 
                              strokeWidth="8" 
                              fill="transparent" 
                            />
                            <circle 
                              cx="72" 
                              cy="72" 
                              r="64" 
                              stroke={matchResult.score >= 80 ? "#10b981" : matchResult.score >= 60 ? "#3b82f6" : "#f43f5e"} 
                              strokeWidth="9" 
                              fill="transparent" 
                              strokeDasharray="401.92" 
                              strokeDashoffset={401.92 - (401.92 * matchResult.score) / 100} 
                              className="transition-all duration-1000 ease-out"
                              strokeLinecap="round"
                            />
                          </svg>
                          <div className="absolute flex flex-col items-center">
                            <span className="text-4xl font-black text-slate-900 leading-none">{matchResult.score}%</span>
                            <span className="text-[10px] font-bold text-blue-600 uppercase tracking-wider mt-1">Match Index</span>
                          </div>
                        </div>

                        {/* Analysis caption */}
                        <div className="mt-4 max-w-sm">
                          <span className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider mb-2 ${
                            matchResult.score >= 80 
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' 
                              : matchResult.score >= 60 
                                ? 'bg-blue-50 text-blue-700 border border-blue-200' 
                                : 'bg-rose-50 text-rose-700 border border-rose-200'
                          }`}>
                            {matchResult.score >= 80 ? 'Highly Aligned' : matchResult.score >= 60 ? 'Candidate Fit' : 'Requires Tailoring'}
                          </span>
                          <p className="text-xs text-slate-600 leading-relaxed font-sans text-center">
                            {matchResult.overallAssessment}
                          </p>
                        </div>
                      </>
                    )}
                  </div>

                  {/* DETAILED COMPONENTS ALIGNMENT BAR GRAPH */}
                  <div className="bg-white border border-slate-200 rounded-xl p-5 flex-1 shadow-xs text-left">
                    <h2 className="font-bold text-xs uppercase tracking-wider text-slate-400 mb-4 flex items-center gap-1.5">
                      <TrendingUp className="h-4 w-4 text-slate-500" />
                      Component Fit Scorecard
                    </h2>

                    {!matchResult ? (
                      <div className="space-y-4 py-6">
                        {[1, 2, 3].map((n) => (
                          <div key={n} className="space-y-2 opacity-40">
                            <div className="flex justify-between text-xs font-semibold bg-slate-100 h-4 w-28 rounded"></div>
                            <div className="w-full bg-slate-100 h-2 rounded-full"></div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="space-y-5">
                        
                        {/* Skills Fit */}
                        <div>
                          <div className="flex justify-between text-xs mb-1 font-semibold text-slate-700">
                            <span className="flex items-center gap-1">
                              <Code className="h-3.5 w-3.5 text-blue-600" />
                              Technical Skills Align
                            </span>
                            <span className={matchResult.matchBreakdown.skillsMatch >= 80 ? "text-emerald-600" : matchResult.matchBreakdown.skillsMatch >= 60 ? "text-blue-600" : "text-rose-600"}>
                              {matchResult.matchBreakdown.skillsMatch}%
                            </span>
                          </div>
                          <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                            <div 
                              style={{ width: `${matchResult.matchBreakdown.skillsMatch}%` }}
                              className={`h-full transition-all duration-700 ${
                                matchResult.matchBreakdown.skillsMatch >= 80 ? "bg-emerald-500" : matchResult.matchBreakdown.skillsMatch >= 60 ? "bg-blue-500" : "bg-rose-500"
                              }`}
                            ></div>
                          </div>
                        </div>

                        {/* Experience Relevance */}
                        <div>
                          <div className="flex justify-between text-xs mb-1 font-semibold text-slate-700">
                            <span className="flex items-center gap-1">
                              <Briefcase className="h-3.5 w-3.5 text-blue-600" />
                              Projects & Experience Fit
                            </span>
                            <span className={matchResult.matchBreakdown.experienceMatch >= 80 ? "text-emerald-600" : matchResult.matchBreakdown.experienceMatch >= 60 ? "text-blue-600" : "text-rose-600"}>
                              {matchResult.matchBreakdown.experienceMatch}%
                            </span>
                          </div>
                          <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                            <div 
                              style={{ width: `${matchResult.matchBreakdown.experienceMatch}%` }}
                              className={`h-full transition-all duration-700 ${
                                matchResult.matchBreakdown.experienceMatch >= 80 ? "bg-emerald-500" : matchResult.matchBreakdown.experienceMatch >= 60 ? "bg-blue-500" : "bg-rose-500"
                              }`}
                            ></div>
                          </div>
                        </div>

                        {/* Education Match */}
                        <div>
                          <div className="flex justify-between text-xs mb-1 font-semibold text-slate-700">
                            <span className="flex items-center gap-1">
                              <GraduationCap className="h-3.5 w-3.5 text-blue-600" />
                              Educational Fit
                            </span>
                            <span className={matchResult.matchBreakdown.educationMatch >= 80 ? "text-emerald-600" : matchResult.matchBreakdown.educationMatch >= 60 ? "text-blue-600" : "text-rose-600"}>
                              {matchResult.matchBreakdown.educationMatch}%
                            </span>
                          </div>
                          <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                            <div 
                              style={{ width: `${matchResult.matchBreakdown.educationMatch}%` }}
                              className={`h-full transition-all duration-700 ${
                                matchResult.matchBreakdown.educationMatch >= 80 ? "bg-emerald-500" : matchResult.matchBreakdown.educationMatch >= 60 ? "bg-blue-500" : "bg-rose-500"
                              }`}
                            ></div>
                          </div>
                          <p className="text-[10px] text-slate-400 mt-1.5 bg-slate-50 p-2 rounded border border-slate-100">
                            {matchResult.educationalFit}
                          </p>
                        </div>

                      </div>
                    )}
                  </div>
                </section>

                {/* 3. RIGHT COLUMN: KEYWORD SUGGESTIONS & OPTIMIZATION TIPS (3/12) */}
                <section className="col-span-12 lg:col-span-3 flex flex-col gap-5">
                  
                  {/* MISSING KEYWORDS PANEL */}
                  <div className="bg-blue-50/50 border border-blue-100 rounded-xl p-4 shadow-xs text-left">
                    <h2 className="font-bold text-xs text-blue-900 uppercase tracking-wider mb-2.5 flex items-center justify-between">
                      <span>Target Keywords</span>
                      {matchResult && (
                        <span className="text-[9px] bg-blue-100 text-blue-800 font-mono font-bold px-1.5 py-0.5 rounded">
                          {matchResult.missingSkills.length} Needed
                        </span>
                      )}
                    </h2>

                    {!matchResult ? (
                      <div className="flex flex-wrap gap-1.5 py-2">
                        {["Kubernetes", "TypeScript", "REST APIs", "AWS"].map((k) => (
                          <span key={k} className="px-2 py-1 bg-white border border-blue-100 rounded text-[10px] text-blue-400 font-bold opacity-60">
                            {k}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {matchResult.keywordSuggestions.length === 0 ? (
                          <p className="text-[11px] text-emerald-800 bg-emerald-50 p-2 rounded font-medium">
                            ✓ Outstanding! No critical keywords or core technologies are missing from your resume profile.
                          </p>
                        ) : (
                          <>
                            <div className="flex flex-wrap gap-1.5">
                              {matchResult.keywordSuggestions.slice(0, 6).map((item, idx) => (
                                <span 
                                  key={idx} 
                                  className={`px-2 py-0.5 border rounded text-[10px] font-extrabold tracking-tight shadow-2xs ${
                                    item.priority === 'high' 
                                      ? 'bg-rose-50 border-rose-200 text-rose-700' 
                                      : 'bg-amber-50 border-amber-200 text-amber-700'
                                  }`}
                                  title={item.description}
                                >
                                  {item.keyword}
                                </span>
                              ))}
                            </div>
                            <button 
                              onClick={() => setActiveTab("optimizer")} 
                              className="text-[10px] font-bold text-blue-700 hover:underline flex items-center mt-2.5 gap-0.5"
                            >
                              View keyword placement guides
                              <ChevronRight className="h-3 w-3" />
                            </button>
                          </>
                        )}
                      </div>
                    )}
                  </div>

                  {/* ACTIONABLE RESUME TIPS LIST */}
                  <div className="bg-white border border-slate-200 rounded-xl p-5 flex-1 shadow-xs text-left flex flex-col justify-between">
                    <div>
                      <h2 className="font-bold text-xs uppercase tracking-wider text-slate-400 mb-3.5 flex items-center gap-1.5">
                        <Award className="h-4 w-4 text-slate-500" />
                        A/B Optimization Tips
                      </h2>

                      {!matchResult ? (
                        <div className="space-y-3.5 opacity-40">
                          {[1, 2, 3].map((n) => (
                            <div key={n} className="flex gap-2.5 items-start">
                              <div className="w-5 h-5 bg-slate-100 rounded-lg shrink-0"></div>
                              <div className="h-3.5 bg-slate-100 w-full rounded"></div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="space-y-3.5 max-h-[220px] overflow-y-auto pr-1">
                          {matchResult.resumeTips.slice(0, 4).map((tip, idx) => (
                            <div key={idx} className="flex gap-2.5 items-start text-xs text-slate-600 leading-relaxed">
                              <div className={`w-4.5 h-4.5 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0 mt-0.5 ${
                                idx === 0 
                                  ? 'bg-amber-50 text-amber-600 border border-amber-100' 
                                  : idx === 1 
                                    ? 'bg-emerald-50 text-emerald-600 border border-emerald-100' 
                                    : 'bg-blue-50 text-blue-600 border border-blue-100'
                              }`}>
                                {idx + 1}
                              </div>
                              <p className="font-sans">
                                {tip}
                              </p>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <button 
                      onClick={() => setActiveTab("optimizer")}
                      disabled={!matchResult}
                      className="w-full mt-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-bold text-xs shadow-md shadow-blue-500/10 disabled:bg-slate-200 disabled:text-slate-400 disabled:shadow-none transition flex items-center justify-center gap-1.5"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      Optimize My Bullet Points
                    </button>
                  </div>
                </section>

              </div>
            )}

            {/* TAB 2: ACTIVE COMPANY PLACEMENT JOBS LIST (Full Screen) */}
            {activeTab === "placements" && (
              <div className="max-w-4xl mx-auto">
                <JobList
                  jobs={jobs}
                  selectedJobId={selectedJob?.id || null}
                  onSelectJob={handleSelectJob}
                  onAddCustomJob={handleAddCustomJob}
                />
              </div>
            )}

            {/* TAB 3: RESUME OPTIMIZER CENTER (AI Bullet Rewrites & Missing Keywords Placement Guides) */}
            {activeTab === "optimizer" && (
              <div className="max-w-4xl mx-auto space-y-6 text-left">
                
                {/* Intro card */}
                <div className="bg-gradient-to-r from-slate-900 to-slate-850 rounded-2xl p-6 text-white shadow-lg relative overflow-hidden">
                  <div className="absolute right-0 top-0 opacity-15 p-6 pointer-events-none">
                    <Sparkles className="w-24 h-24 text-blue-400" />
                  </div>
                  <span className="text-[10px] bg-blue-500/20 text-blue-300 font-mono font-bold px-2.5 py-1 rounded-full uppercase tracking-wider">
                    Resume Tailoring Studio
                  </span>
                  <h2 className="text-xl font-bold mt-2">Optimize Resume for {selectedJob?.company}</h2>
                  <p className="text-slate-300 text-xs mt-1 max-w-2xl leading-relaxed">
                    Generic resumes trigger ATS rejections. Use the customized keyword integration layout and high-impact action bullets crafted below based on your actual achievements.
                  </p>
                </div>

                {!matchResult ? (
                  <div className="bg-white border border-slate-200 rounded-xl p-8 text-center space-y-3">
                    <FileText className="h-10 w-10 text-slate-300 mx-auto" />
                    <div>
                      <h3 className="font-bold text-slate-800 text-sm">Evaluation Report Empty</h3>
                      <p className="text-xs text-slate-500 max-w-sm mx-auto mt-0.5">
                        Please upload your resume in the **Resume Matcher** tab to generate active bullet point suggestions.
                      </p>
                    </div>
                  </div>
                ) : (
                  <>
                    {/* Part 1: Bullet Point Suggestion Grid */}
                    <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
                      <h3 className="font-sans font-bold text-sm text-slate-900 mb-1 flex items-center gap-1.5">
                        <Sparkles className="h-4.5 w-4.5 text-blue-600 animate-spin-slow" />
                        AI-Suggested Experience Bullet Rewrites
                      </h3>
                      <p className="text-xs text-slate-500 mb-4">
                        Copy these tailored statements directly into your Google Doc or LaTeX resume to replace weaker bullets.
                      </p>

                      <div className="space-y-4">
                        {matchResult.tailoredBullets.map((bullet, idx) => (
                          <div key={idx} className="border border-slate-150 rounded-xl overflow-hidden shadow-2xs">
                            <div className="bg-slate-50 px-4 py-2 flex items-center justify-between border-b border-slate-150">
                              <span className="font-mono text-[10px] font-bold text-slate-500 uppercase tracking-wide flex items-center gap-1.5">
                                <BookOpen className="h-3.5 w-3.5 text-blue-600" />
                                Target Section: {bullet.sectionTitle}
                              </span>
                              <button
                                onClick={() => copyToClipboard(bullet.suggestedBullet, idx)}
                                className="text-xs font-semibold text-blue-600 hover:text-blue-800 flex items-center gap-1.5 transition"
                              >
                                {copiedIndex === idx ? (
                                  <>
                                    <Check className="h-3.5 w-3.5 text-emerald-500" />
                                    <span className="text-emerald-600">Copied!</span>
                                  </>
                                ) : (
                                  <>
                                    <Copy className="h-3.5 w-3.5 text-slate-400" />
                                    <span>Copy Bullet</span>
                                  </>
                                )}
                              </button>
                            </div>
                            
                            <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                              {/* Original */}
                              <div className="space-y-1 bg-rose-50/20 p-2.5 rounded-lg border border-rose-100/50">
                                <span className="font-extrabold text-[9px] text-rose-600 block uppercase tracking-wider">
                                  Your Original Resume Bullet
                                </span>
                                <p className="text-slate-500 line-through">
                                  {bullet.originalText || "Generic project description or summary bullet point."}
                                </p>
                              </div>
                              {/* Suggested */}
                              <div className="space-y-1 bg-emerald-50/20 p-2.5 rounded-lg border border-emerald-100/60">
                                <span className="font-extrabold text-[9px] text-emerald-700 block uppercase tracking-wider">
                                  Suggested ATS-Optimized Bullet
                                </span>
                                <p className="text-slate-800 font-medium">
                                  {bullet.suggestedBullet}
                                </p>
                              </div>
                            </div>

                            <div className="bg-blue-50/30 px-4 py-2 border-t border-slate-100 text-[11px] text-slate-600 flex items-start gap-2">
                              <Info className="h-4 w-4 text-blue-600 shrink-0 mt-0.5" />
                              <p>
                                <strong>Rationale:</strong> {bullet.explanation}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Part 2: Missing Keywords Action Guide */}
                    <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
                      <h3 className="font-sans font-bold text-sm text-slate-900 mb-1">
                        Critical Keyword Gap Placement Guides
                      </h3>
                      <p className="text-xs text-slate-500 mb-4">
                        Actionable guides explaining how to integrate missing criteria naturally into your professional summaries.
                      </p>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {matchResult.keywordSuggestions.map((item, idx) => (
                          <div key={idx} className="border border-slate-100 p-4 rounded-xl space-y-2 relative bg-slate-50/30">
                            <span className={`absolute right-3 top-3 text-[9px] font-extrabold px-2 py-0.5 rounded-full uppercase tracking-wider ${
                              item.priority === 'high' 
                                ? 'bg-rose-100 text-rose-800' 
                                : item.priority === 'medium' 
                                  ? 'bg-amber-100 text-amber-800' 
                                  : 'bg-slate-100 text-slate-800'
                            }`}>
                              {item.priority} priority
                            </span>

                            <div className="flex items-center gap-1.5">
                              <span className="font-sans font-extrabold text-sm text-slate-900">
                                {item.keyword}
                              </span>
                              <span className="text-[10px] text-slate-400 capitalize font-mono">
                                ({item.category})
                              </span>
                            </div>

                            <p className="text-xs text-slate-600 leading-relaxed">
                              {item.description}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  </>
                )}
              </div>
            )}

            {/* TAB 4: FULL EXTRACTED PROFILE SCHEMATIC PREVIEW */}
            {activeTab === "profile" && (
              <div className="max-w-4xl mx-auto space-y-6 text-left">
                
                <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
                  <div className="flex justify-between items-center mb-4 pb-3 border-b border-slate-100">
                    <div>
                      <h2 className="font-sans font-bold text-base text-slate-900">
                        Full Extracted Profile Schema
                      </h2>
                      <p className="text-xs text-slate-500">
                        Extracted directly from resume text using Google Gemini's advanced structural OCR parsing.
                      </p>
                    </div>
                    {parsedResume && (
                      <span className="text-[10px] bg-emerald-50 border border-emerald-200 text-emerald-800 font-bold px-2.5 py-1 rounded-full">
                        OCR Schema Verified
                      </span>
                    )}
                  </div>

                  {!parsedResume ? (
                    <div className="text-center py-12 text-slate-400">
                      <FileText className="h-10 w-10 mx-auto text-slate-350 stroke-1" />
                      <p className="text-xs font-bold mt-2">No Active Resume Loaded</p>
                      <p className="text-[10px] text-slate-400">Upload in the primary tab to view structural output.</p>
                    </div>
                  ) : (
                    <div className="space-y-6 text-xs text-slate-700">
                      {/* Demographics */}
                      <div className="space-y-2">
                        <h3 className="font-bold text-xs uppercase tracking-wider text-slate-400">Contact & Demographics</h3>
                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 bg-slate-50 p-4 rounded-xl border border-slate-100">
                          <div>
                            <span className="text-[10px] text-slate-400 block font-bold">Candidate Name</span>
                            <span className="font-semibold text-slate-800">{parsedResume.contactInfo.name || "N/A"}</span>
                          </div>
                          <div>
                            <span className="text-[10px] text-slate-400 block font-bold">Email Address</span>
                            <span className="font-semibold text-slate-800">{parsedResume.contactInfo.email || "N/A"}</span>
                          </div>
                          <div>
                            <span className="text-[10px] text-slate-400 block font-bold">Phone Connection</span>
                            <span className="font-semibold text-slate-800">{parsedResume.contactInfo.phone || "N/A"}</span>
                          </div>
                          <div>
                            <span className="text-[10px] text-slate-400 block font-bold">LinkedIn URL</span>
                            {parsedResume.contactInfo.linkedin ? (
                              <a href={parsedResume.contactInfo.linkedin} target="_blank" rel="noreferrer" className="text-blue-600 hover:underline">
                                {parsedResume.contactInfo.linkedin}
                              </a>
                            ) : "N/A"}
                          </div>
                          <div>
                            <span className="text-[10px] text-slate-400 block font-bold">GitHub Portfolio</span>
                            {parsedResume.contactInfo.github ? (
                              <a href={parsedResume.contactInfo.github} target="_blank" rel="noreferrer" className="text-blue-600 hover:underline">
                                {parsedResume.contactInfo.github}
                              </a>
                            ) : "N/A"}
                          </div>
                          <div>
                            <span className="text-[10px] text-slate-400 block font-bold">Candidate Location</span>
                            <span className="font-semibold text-slate-800">{parsedResume.contactInfo.location || "N/A"}</span>
                          </div>
                        </div>
                      </div>

                      {/* Education history list */}
                      <div className="space-y-2">
                        <h3 className="font-bold text-xs uppercase tracking-wider text-slate-400">Education Details</h3>
                        <div className="space-y-3">
                          {parsedResume.education.map((edu, idx) => (
                            <div key={idx} className="border border-slate-100 p-4 rounded-xl bg-white space-y-1 shadow-2xs">
                              <div className="flex justify-between items-start">
                                <span className="font-bold text-slate-800 text-sm">{edu.degree} in {edu.major}</span>
                                {edu.gradYear && <span className="text-slate-400 font-medium">Graduated: {edu.gradYear}</span>}
                              </div>
                              <p className="text-slate-600 font-medium">{edu.school}</p>
                              {edu.gpa && (
                                <p className="text-[11px] text-blue-600 font-mono">
                                  Scored GPA / Percentage: {edu.gpa}
                                </p>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Experiences history */}
                      <div className="space-y-2">
                        <h3 className="font-bold text-xs uppercase tracking-wider text-slate-400">Work Experience / Internships</h3>
                        {parsedResume.experience && parsedResume.experience.length > 0 ? (
                          <div className="space-y-3">
                            {parsedResume.experience.map((exp, idx) => (
                              <div key={idx} className="border border-slate-100 p-4 rounded-xl bg-white space-y-2 shadow-2xs">
                                <div className="flex justify-between items-start">
                                  <div>
                                    <span className="font-bold text-slate-800 text-sm">{exp.role}</span>
                                    <span className="text-slate-400 text-xs ml-2">at {exp.company}</span>
                                  </div>
                                  <span className="text-slate-400 font-medium">{exp.duration}</span>
                                </div>
                                {exp.highlights && exp.highlights.length > 0 && (
                                  <ul className="list-disc pl-4 space-y-1 text-slate-600">
                                    {exp.highlights.map((h, hidx) => (
                                      <li key={hidx} className="leading-relaxed">{h}</li>
                                    ))}
                                  </ul>
                                )}
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="text-slate-400 italic bg-slate-50 p-4 rounded-xl border border-slate-100">No core work experience specified.</p>
                        )}
                      </div>

                      {/* Projects history */}
                      <div className="space-y-2">
                        <h3 className="font-bold text-xs uppercase tracking-wider text-slate-400">Significant Projects</h3>
                        {parsedResume.projects && parsedResume.projects.length > 0 ? (
                          <div className="space-y-3">
                            {parsedResume.projects.map((proj, idx) => (
                              <div key={idx} className="border border-slate-100 p-4 rounded-xl bg-white space-y-2 shadow-2xs">
                                <div className="flex justify-between items-start">
                                  <span className="font-bold text-slate-800 text-sm">{proj.title}</span>
                                  <div className="flex gap-1">
                                    {proj.technologies && proj.technologies.map((t, tid) => (
                                      <span key={tid} className="bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded text-[10px] font-mono">
                                        {t}
                                      </span>
                                    ))}
                                  </div>
                                </div>
                                {proj.description && <p className="text-slate-600 font-medium leading-relaxed">{proj.description}</p>}
                                {proj.bullets && proj.bullets.length > 0 && (
                                  <ul className="list-disc pl-4 space-y-1 text-slate-600">
                                    {proj.bullets.map((b, bidx) => (
                                      <li key={bidx} className="leading-relaxed">{b}</li>
                                    ))}
                                  </ul>
                                )}
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="text-slate-400 italic bg-slate-50 p-4 rounded-xl border border-slate-100">No projects specified.</p>
                        )}
                      </div>

                    </div>
                  )}
                </div>

              </div>
            )}

            {/* TAB 5: INTERVIEW PREP MATERIAL (10 Tailored Questions & Gaps Analysis) */}
            {activeTab === "interview" && (
              <div className="max-w-5xl mx-auto space-y-6 text-left">
                
                {/* Intro card */}
                <div className="bg-gradient-to-r from-blue-900 via-indigo-900 to-slate-900 rounded-2xl p-6 text-white shadow-lg relative overflow-hidden">
                  <div className="absolute right-0 top-0 opacity-15 p-6 pointer-events-none">
                    <MessageSquare className="w-24 h-24 text-blue-300" />
                  </div>
                  <span className="text-[10px] bg-emerald-500/20 text-emerald-300 font-mono font-bold px-2.5 py-1 rounded-full uppercase tracking-wider">
                    AI Placement Interview Prep
                  </span>
                  <h2 className="text-xl font-bold mt-2">Personalized Interview Readiness Coaching</h2>
                  <p className="text-slate-300 text-xs mt-1 max-w-2xl leading-relaxed">
                    Based on your projects, technical skills, and experience matched against the requirements for the <strong>{selectedJob?.title}</strong> role at <strong>{selectedJob?.company}</strong>.
                  </p>
                </div>

                {!interviewPrep ? (
                  <div className="bg-white border border-slate-200 rounded-xl p-8 text-center space-y-4">
                    <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-full flex items-center justify-center mx-auto">
                      <HelpCircle className="h-6 w-6 stroke-1.5" />
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-800 text-sm">No Interview Material Generated</h3>
                      <p className="text-xs text-slate-500 max-w-md mx-auto mt-1 leading-relaxed">
                        Please upload or paste your resume in the **Resume Matcher** tab to run the full alignment parser and auto-generate 10 custom interview questions and gaps analysis!
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-12 gap-6">
                    
                    {/* LEFT COLUMN: 10 Tailored Questions (7/12) */}
                    <div className="col-span-12 lg:col-span-7 space-y-4">
                      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
                        <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
                          <div>
                            <h3 className="font-sans font-bold text-sm text-slate-900 flex items-center gap-1.5">
                              <MessageSquare className="h-4.5 w-4.5 text-blue-600" />
                              Tailored Interview Questions (10)
                            </h3>
                            <p className="text-[11px] text-slate-500 mt-0.5">
                              Tailored specifically to your resume & the job description.
                            </p>
                          </div>
                          <span className="text-[10px] bg-blue-50 border border-blue-100 text-blue-700 font-bold px-2 py-0.5 rounded font-mono">
                            AI GENERATED
                          </span>
                        </div>

                        <div className="space-y-3">
                          {interviewPrep.questions.map((q, idx) => {
                            const isExpanded = expandedQuestion === idx;
                            return (
                              <div 
                                key={idx} 
                                className={`border rounded-xl transition-all duration-200 overflow-hidden ${
                                  isExpanded 
                                    ? "border-blue-300 bg-blue-50/10 shadow-xs" 
                                    : "border-slate-150 bg-white hover:bg-slate-50/50"
                                }`}
                              >
                                {/* Accordion Header */}
                                <button
                                  onClick={() => setExpandedQuestion(isExpanded ? null : idx)}
                                  className="w-full text-left p-4 flex items-start gap-3"
                                >
                                  <div className={`w-6 h-6 rounded-lg flex items-center justify-center font-mono text-[11px] font-bold shrink-0 mt-0.5 ${
                                    isExpanded 
                                      ? "bg-blue-600 text-white" 
                                      : "bg-slate-100 text-slate-500"
                                  }`}>
                                    {idx + 1}
                                  </div>
                                  <div className="flex-1 space-y-1">
                                    <p className="text-xs font-bold text-slate-800 leading-snug">
                                      {q.question}
                                    </p>
                                    <div className="flex items-center gap-2">
                                      <span className={`text-[9px] px-1.5 py-0.5 rounded-sm font-extrabold uppercase tracking-wider ${
                                        q.type === 'technical' 
                                          ? 'bg-blue-100 text-blue-800' 
                                          : q.type === 'behavioral' 
                                            ? 'bg-indigo-100 text-indigo-800' 
                                            : 'bg-amber-100 text-amber-800'
                                      }`}>
                                        {q.type}
                                      </span>
                                    </div>
                                  </div>
                                </button>

                                {/* Accordion Content */}
                                {isExpanded && (
                                  <div className="px-4 pb-4 pt-1 border-t border-slate-100 space-y-3 text-xs">
                                    <div className="bg-slate-50 p-3 rounded-lg border border-slate-100 space-y-1">
                                      <span className="font-extrabold text-[9px] text-slate-400 uppercase tracking-wider flex items-center gap-1">
                                        <Info className="h-3 w-3" />
                                        Interviewer's Evaluation Intent
                                      </span>
                                      <p className="text-slate-600 leading-relaxed">
                                        {q.intent}
                                      </p>
                                    </div>

                                    <div className="bg-emerald-50/30 p-3 rounded-lg border border-emerald-100/50 space-y-1">
                                      <span className="font-extrabold text-[9px] text-emerald-700 uppercase tracking-wider flex items-center gap-1">
                                        <Sparkles className="h-3 w-3" />
                                        Recommended Answer Strategy
                                      </span>
                                      <p className="text-slate-800 leading-relaxed font-medium">
                                        {q.sampleAnswerPointer}
                                      </p>
                                    </div>
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>

                    {/* RIGHT COLUMN: GAPS & MITIGATION SUGGESTIONS (5/12) */}
                    <div className="col-span-12 lg:col-span-5 space-y-4">
                      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
                        <div className="border-b border-slate-100 pb-3 mb-4">
                          <h3 className="font-sans font-bold text-sm text-slate-900 flex items-center gap-1.5">
                            <AlertCircle className="h-4.5 w-4.5 text-rose-500" />
                            Core Skills & Experience Gaps (AI Analysis)
                          </h3>
                          <p className="text-[11px] text-slate-500 mt-0.5">
                            Identified job specifications missing or underdeveloped in your profile, with strategies to address them.
                          </p>
                        </div>

                        <div className="space-y-4">
                          {interviewPrep.gaps.length === 0 ? (
                            <div className="bg-emerald-50 border border-emerald-200 p-4 rounded-xl text-center text-xs text-emerald-800 font-semibold space-y-2">
                              <Check className="h-6 w-6 text-emerald-600 mx-auto" />
                              <p>Outstanding Match Profile!</p>
                              <p className="text-[11px] text-emerald-700 font-normal">
                                Our evaluation found no critical skills or experience gaps between your resume and this job description.
                              </p>
                            </div>
                          ) : (
                            interviewPrep.gaps.map((gap, idx) => (
                              <div key={idx} className="border border-slate-100 p-4 rounded-xl space-y-3 bg-slate-50/30 relative text-left">
                                <span className="absolute top-4 right-4 text-[9px] font-extrabold px-1.5 py-0.5 bg-rose-50 border border-rose-100 text-rose-700 rounded-full">
                                  SKILL GAP
                                </span>

                                <div className="space-y-1">
                                  <h4 className="font-sans font-extrabold text-sm text-slate-900">
                                    {gap.skill}
                                  </h4>
                                  <div className="text-[11px] text-slate-600 flex items-start gap-1">
                                    <strong className="text-slate-500 shrink-0 uppercase tracking-wider text-[9px] mt-0.5">Role Importance:</strong>
                                    <span>{gap.importance}</span>
                                  </div>
                                </div>

                                <div className="border-t border-slate-100 pt-2.5 space-y-1.5 text-left">
                                  <span className="font-extrabold text-[9px] text-blue-600 uppercase tracking-wider block">
                                    Mitigation / Interview Strategy
                                  </span>
                                  <p className="text-xs text-slate-700 leading-relaxed bg-white p-2.5 rounded-lg border border-slate-150">
                                    {gap.mitigationStrategy}
                                  </p>
                                </div>
                              </div>
                            ))
                          )}
                        </div>
                      </div>
                    </div>

                  </div>
                )}
              </div>
            )}

            {/* TAB 6: COMPANY INSIGHTS (Overview, News, Achievements, Culture & Interview Process) */}
            {activeTab === "company" && (
              <div className="max-w-4xl mx-auto space-y-6 text-left">
                
                {/* Intro card */}
                <div className="bg-gradient-to-r from-slate-900 to-slate-800 rounded-2xl p-6 text-white shadow-lg relative overflow-hidden">
                  <div className="absolute right-0 top-0 opacity-15 p-6 pointer-events-none">
                    <Building className="w-24 h-24 text-slate-400" />
                  </div>
                  <span className="text-[10px] bg-blue-500/20 text-blue-300 font-mono font-bold px-2.5 py-1 rounded-full uppercase tracking-wider">
                    Company Intelligence Portal
                  </span>
                  <h2 className="text-xl font-bold mt-2">Target Employer Briefing: {selectedJob?.company}</h2>
                  <p className="text-slate-300 text-xs mt-1 max-w-2xl leading-relaxed">
                    Critical intelligence about the target firm, helping you stand out in behavioral alignment and write high-impact cover letters.
                  </p>
                </div>

                {!interviewPrep ? (
                  <div className="bg-white border border-slate-200 rounded-xl p-8 text-center space-y-4">
                    <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-full flex items-center justify-center mx-auto">
                      <Building className="h-6 w-6 stroke-1.5" />
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-800 text-sm">No Company Insights Loaded</h3>
                      <p className="text-xs text-slate-500 max-w-md mx-auto mt-1 leading-relaxed">
                        Please upload or paste your resume in the **Resume Matcher** tab to activate structural analyses and compile employer background insights.
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
                    
                    {/* LEFT COLUMN: Overview & Achievements (7/12) */}
                    <div className="md:col-span-7 space-y-5">
                      
                      {/* Overview */}
                      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4">
                        <div className="border-b border-slate-100 pb-2.5">
                          <span className="text-[10px] text-blue-600 uppercase font-mono font-bold tracking-wider">
                            Employer Dossier
                          </span>
                          <h3 className="text-base font-bold text-slate-900 mt-0.5">
                            {selectedJob?.company} Overview
                          </h3>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div className="bg-slate-50 p-3 rounded-lg border border-slate-100">
                            <span className="text-[9px] text-slate-400 uppercase font-bold tracking-wider block">Industry</span>
                            <span className="text-xs font-bold text-slate-800">{interviewPrep.companyInsights.industry}</span>
                          </div>
                          <div className="bg-slate-50 p-3 rounded-lg border border-slate-100">
                            <span className="text-[9px] text-slate-400 uppercase font-bold tracking-wider block">Position Level</span>
                            <span className="text-xs font-bold text-slate-800">{selectedJob?.experienceLevel || "Entry-Level / Campus Placement"}</span>
                          </div>
                        </div>

                        <div className="text-xs text-slate-700 leading-relaxed space-y-2">
                          <p className="font-sans">
                            {interviewPrep.companyInsights.overview}
                          </p>
                        </div>
                      </div>

                      {/* Recent Achievements */}
                      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-3">
                        <div className="border-b border-slate-100 pb-2.5">
                          <span className="text-[10px] text-blue-600 uppercase font-mono font-bold tracking-wider">
                            Market Breakthroughs
                          </span>
                          <h3 className="text-base font-bold text-slate-900 mt-0.5">
                            Recent Achievements & News
                          </h3>
                        </div>

                        <div className="space-y-3">
                          {interviewPrep.companyInsights.recentAchievements.map((ach, idx) => (
                            <div key={idx} className="flex gap-3 items-start text-xs text-slate-700 leading-relaxed p-3 border border-slate-100 rounded-xl bg-slate-50/20">
                              <div className="w-5 h-5 bg-blue-50 text-blue-600 rounded-lg flex items-center justify-center font-bold font-mono text-[11px] shrink-0 mt-0.5">
                                ★
                              </div>
                              <p className="font-sans">
                                {ach}
                              </p>
                            </div>
                          ))}
                        </div>
                      </div>

                    </div>

                    {/* RIGHT COLUMN: Culture & Interview Process (5/12) */}
                    <div className="md:col-span-5 space-y-5">
                      
                      <div className="bg-gradient-to-b from-slate-900 to-slate-850 rounded-xl p-5 text-white shadow-xs space-y-4">
                        <div className="border-b border-slate-800 pb-3">
                          <span className="text-[10px] text-blue-400 uppercase font-mono font-bold tracking-wider">
                            hiring pipeline
                          </span>
                          <h3 className="text-base font-bold text-white mt-0.5">
                            Interview Process & Culture
                          </h3>
                        </div>

                        <div className="space-y-4 text-xs">
                          <div className="space-y-2 bg-slate-800/40 p-3.5 rounded-lg border border-slate-800">
                            <span className="text-[9px] text-blue-400 uppercase font-bold tracking-wider block">
                              What they evaluate:
                            </span>
                            <p className="text-slate-300 leading-relaxed font-sans">
                              {interviewPrep.companyInsights.cultureAndInterview}
                            </p>
                          </div>

                          <div className="space-y-1 text-slate-400 text-[11px] leading-relaxed bg-slate-950/20 p-3 rounded-lg">
                            <span className="font-bold text-white block mb-1">💡 Preparation Pro-Tip:</span>
                            Integrate their core cultural concepts directly into your responses to behavioral questions to demonstrate instant cultural alignment!
                          </div>
                        </div>
                      </div>

                    </div>

                  </div>
                )}
              </div>
            )}

          </div>
        )}

      </main>
    </div>
  );
}
