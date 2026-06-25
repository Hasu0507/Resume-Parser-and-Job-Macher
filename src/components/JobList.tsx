import React, { useState } from "react";
import { JobDescription } from "../types";
import { Search, Briefcase, MapPin, Building, Plus, Filter, Check, X, Code, Sparkles } from "lucide-react";

interface JobListProps {
  jobs: { predefined: JobDescription[]; custom: JobDescription[] };
  selectedJobId: string | null;
  onSelectJob: (job: JobDescription) => void;
  onAddCustomJob: (jobData: any) => Promise<void>;
}

export default function JobList({ jobs, selectedJobId, onSelectJob, onAddCustomJob }: JobListProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [typeFilter, setTypeFilter] = useState<string>("All");
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Form states for custom job
  const [company, setCompany] = useState("");
  const [title, setTitle] = useState("");
  const [department, setDepartment] = useState("");
  const [location, setLocation] = useState("");
  const [jobType, setJobType] = useState("Full-time");
  const [expLevel, setExpLevel] = useState("Entry Level");
  const [description, setDescription] = useState("");
  const [requiredSkills, setRequiredSkills] = useState("");
  const [preferredSkills, setPreferredSkills] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  const allJobs = [...jobs.custom, ...jobs.predefined];

  const filteredJobs = allJobs.filter((job) => {
    const matchesSearch =
      job.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      job.company.toLowerCase().includes(searchTerm.toLowerCase()) ||
      job.description.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesType = typeFilter === "All" || job.type === typeFilter;

    return matchesSearch && matchesType;
  });

  const handleSubmitCustomJob = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!company || !title || !description) {
      setError("Please fill out Company, Job Title, and Description.");
      return;
    }

    setIsSubmitting(true);
    setError("");
    try {
      await onAddCustomJob({
        company,
        title,
        department,
        location,
        type: jobType,
        experienceLevel: expLevel,
        description,
        requiredSkills,
        preferredSkills,
      });

      // Clear form
      setCompany("");
      setTitle("");
      setDepartment("");
      setLocation("");
      setJobType("Full-time");
      setExpLevel("Entry Level");
      setDescription("");
      setRequiredSkills("");
      setPreferredSkills("");
      setIsModalOpen(false);
    } catch (err: any) {
      setError(err.message || "Something went wrong adding custom job.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div id="job-list-container" className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h2 className="font-sans font-bold text-lg text-gray-900 flex items-center gap-2">
            <Briefcase className="h-5 w-5 text-blue-600" />
            Active Campus Placements
          </h2>
          <p className="text-gray-500 text-xs mt-0.5">
            Select a job description below to match your resume against.
          </p>
        </div>
        <button
          id="btn-add-custom-job"
          onClick={() => setIsModalOpen(true)}
          className="inline-flex items-center justify-center gap-1.5 bg-blue-50 text-blue-700 hover:bg-blue-100 px-4 py-2 rounded-xl text-sm font-semibold transition-all duration-200"
        >
          <Plus className="h-4 w-4" />
          Add Custom JD
        </button>
      </div>

      {/* Search and Filters */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-3 mb-5">
        <div className="md:col-span-8 relative">
          <Search className="absolute left-3 top-2.5 h-4.5 w-4.5 text-gray-400" />
          <input
            id="search-jobs"
            type="text"
            placeholder="Search roles, companies or tech stacks..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500 font-sans transition-all"
          />
        </div>
        <div className="md:col-span-4 relative flex items-center">
          <Filter className="absolute left-3 top-2.5 h-4 w-4 text-gray-400 pointer-events-none" />
          <select
            id="filter-type"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="w-full pl-9 pr-4 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500 font-sans appearance-none bg-white transition-all"
          >
            <option value="All">All Job Types</option>
            <option value="Full-time">Full-time Only</option>
            <option value="Internship">Internships Only</option>
          </select>
        </div>
      </div>

      {/* Jobs Grid/List */}
      <div className="space-y-3 max-h-[460px] overflow-y-auto pr-1">
        {filteredJobs.length === 0 ? (
          <div className="text-center py-10 border border-dashed border-gray-150 rounded-xl">
            <p className="text-gray-400 text-sm">No matching positions found.</p>
            <p className="text-gray-400 text-xs mt-1">Try adjusting your filters or click Add Custom JD.</p>
          </div>
        ) : (
          filteredJobs.map((job) => {
            const isSelected = selectedJobId === job.id;
            return (
              <div
                id={`job-card-${job.id}`}
                key={job.id}
                onClick={() => onSelectJob(job)}
                className={`group border rounded-xl p-4 cursor-pointer transition-all duration-200 text-left relative ${
                  isSelected
                    ? "border-blue-500 bg-blue-50/40 shadow-xs ring-1 ring-blue-500/20"
                    : "border-gray-100 hover:border-gray-350 hover:bg-gray-50/30"
                }`}
              >
                {/* Selected Accent Bar */}
                {isSelected && (
                  <div className="absolute left-0 top-0 bottom-0 w-1 bg-blue-600 rounded-l-xl"></div>
                )}

                <div className="flex justify-between items-start gap-2">
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="font-sans font-bold text-gray-900 group-hover:text-blue-700 transition-colors">
                        {job.title}
                      </span>
                      {job.isCustom && (
                        <span className="text-[10px] font-mono font-medium px-2 py-0.5 rounded bg-amber-50 border border-amber-200 text-amber-700">
                          Custom
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1 text-xs text-gray-500">
                      <span className="flex items-center gap-1">
                        <Building className="h-3.5 w-3.5 text-gray-400" />
                        {job.company}
                      </span>
                      <span className="flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 text-gray-400" />
                        {job.location}
                      </span>
                      <span className="bg-gray-100 text-gray-600 px-2 py-0.5 rounded font-medium text-[11px]">
                        {job.type}
                      </span>
                    </div>
                  </div>
                  {isSelected && (
                    <span className="bg-blue-600 text-white rounded-full p-1 animate-scale">
                      <Check className="h-3.5 w-3.5" />
                    </span>
                  )}
                </div>

                {/* Skills Preview */}
                <div className="mt-3 flex flex-wrap gap-1">
                  {job.requiredSkills.slice(0, 4).map((skill, idx) => (
                    <span
                      key={idx}
                      className="bg-gray-100 text-gray-600 text-[10px] px-2 py-0.5 rounded font-mono"
                    >
                      {skill}
                    </span>
                  ))}
                  {job.requiredSkills.length > 4 && (
                    <span className="text-gray-400 text-[10px] self-center ml-1">
                      +{job.requiredSkills.length - 4} more
                    </span>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Add Custom Job Modal/Dialog */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full border border-gray-100 shadow-2xl p-6 relative animate-fade-in-up max-h-[90vh] overflow-y-auto">
            <button
              onClick={() => setIsModalOpen(false)}
              className="absolute right-4 top-4 text-gray-400 hover:text-gray-600 p-1.5 rounded-lg hover:bg-gray-100 transition-all"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="flex items-center gap-2 mb-4">
              <div className="bg-blue-50 text-blue-700 p-2 rounded-lg">
                <Sparkles className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-sans font-bold text-lg text-gray-900">Add Custom Job Description</h3>
                <p className="text-xs text-gray-500">Paste job requirements directly to tailor your resume.</p>
              </div>
            </div>

            {error && (
              <div className="mb-4 bg-rose-50 border border-rose-200 text-rose-700 text-xs px-3.5 py-2.5 rounded-xl font-medium">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmitCustomJob} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Company Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Netflix, Stripe, Local Startup"
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    className="w-full border border-gray-200 rounded-xl px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500 font-sans"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Job Title *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Frontend Engineer Intern"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full border border-gray-200 rounded-xl px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500 font-sans"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Department</label>
                  <input
                    type="text"
                    placeholder="e.g. Platform Engineering"
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    className="w-full border border-gray-200 rounded-xl px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500 font-sans"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Location</label>
                  <input
                    type="text"
                    placeholder="e.g. Bangalore, India (Hybrid)"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    className="w-full border border-gray-200 rounded-xl px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500 font-sans"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Job Type</label>
                  <select
                    value={jobType}
                    onChange={(e) => setJobType(e.target.value)}
                    className="w-full border border-gray-200 rounded-xl px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500 font-sans bg-white"
                  >
                    <option value="Full-time">Full-time</option>
                    <option value="Internship">Internship</option>
                    <option value="Contract">Contract</option>
                    <option value="Part-time">Part-time</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Experience Level</label>
                  <input
                    type="text"
                    placeholder="e.g. Entry Level (0-1 years)"
                    value={expLevel}
                    onChange={(e) => setExpLevel(e.target.value)}
                    className="w-full border border-gray-200 rounded-xl px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500 font-sans"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Job Description *</label>
                <textarea
                  rows={4}
                  required
                  placeholder="Paste the responsibilities, project scopes, and role context here..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full border border-gray-200 rounded-xl px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500 font-sans"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Required Skills (comma separated)</label>
                  <input
                    type="text"
                    placeholder="React, TypeScript, CSS, Git"
                    value={requiredSkills}
                    onChange={(e) => setRequiredSkills(e.target.value)}
                    className="w-full border border-gray-200 rounded-xl px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500 font-sans"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Preferred Skills (comma separated)</label>
                  <input
                    type="text"
                    placeholder="Docker, Next.js, Redux"
                    value={preferredSkills}
                    onChange={(e) => setPreferredSkills(e.target.value)}
                    className="w-full border border-gray-200 rounded-xl px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500 font-sans"
                  />
                </div>
              </div>

              <div className="pt-2 flex justify-end gap-3 border-t border-gray-100 mt-6">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-gray-600 hover:bg-gray-100 rounded-xl transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold rounded-xl shadow-md disabled:bg-blue-300 transition"
                >
                  {isSubmitting ? "Saving..." : "Add Position"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
