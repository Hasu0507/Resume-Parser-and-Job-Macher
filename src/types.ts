export interface JobDescription {
  id: string;
  company: string;
  title: string;
  department: string;
  location: string;
  type: string; // "Full-time" | "Internship" | "Contract" etc.
  description: string;
  requiredSkills: string[];
  preferredSkills: string[];
  experienceLevel: string;
  isCustom?: boolean;
}

export interface ContactInfo {
  name: string;
  email: string;
  phone: string;
  linkedin?: string;
  github?: string;
  location?: string;
}

export interface Education {
  degree: string;
  major: string;
  school: string;
  gpa?: string;
  gradYear?: string;
}

export interface Skills {
  technical: string[];
  soft: string[];
  tools: string[];
}

export interface Experience {
  role: string;
  company: string;
  duration: string;
  highlights: string[];
}

export interface Project {
  title: string;
  technologies: string[];
  description: string;
  bullets: string[];
}

export interface ResumeData {
  contactInfo: ContactInfo;
  education: Education[];
  skills: Skills;
  experience: Experience[];
  projects: Project[];
}

export interface KeywordSuggestion {
  keyword: string;
  category: "technical" | "soft" | "domain";
  description: string; // why it's important or how to frame it
  priority: "high" | "medium" | "low";
}

export interface TailoredBullet {
  sectionTitle: string; // Name of project or experience role
  originalText: string;
  suggestedBullet: string;
  explanation: string;
}

export interface MatchResult {
  score: number; // 0 - 100
  matchBreakdown: {
    skillsMatch: number;      // 0 - 100
    experienceMatch: number;  // 0 - 100
    educationMatch: number;   // 0 - 100
  };
  matchedSkills: string[];
  missingSkills: string[];
  keywordSuggestions: KeywordSuggestion[];
  resumeTips: string[];
  tailoredBullets: TailoredBullet[];
  educationalFit: string;
  overallAssessment: string;
}

export interface InterviewQuestion {
  question: string;
  type: "technical" | "behavioral" | "experience";
  intent: string;
  sampleAnswerPointer: string;
}

export interface SkillGap {
  skill: string;
  importance: string;
  mitigationStrategy: string;
}

export interface CompanyInsights {
  overview: string;
  industry: string;
  recentAchievements: string[];
  cultureAndInterview: string;
}

export interface InterviewPrepResult {
  questions: InterviewQuestion[];
  gaps: SkillGap[];
  companyInsights: CompanyInsights;
}

