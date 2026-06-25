import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";
import { JobDescription } from "./src/types";

dotenv.config();

// Predefined placements job descriptions
const PREDEFINED_JOBS: JobDescription[] = [
  {
    id: "google-swe",
    company: "Google",
    title: "Associate Software Engineer",
    department: "Engineering",
    location: "Bangalore, India",
    type: "Full-time",
    experienceLevel: "Entry Level (0-2 years)",
    description: "As an Associate Software Engineer, you will work on Google's core search, cloud infrastructure, or consumer application products. You will build distributed systems, design robust APIs, optimize database queries, and write highly performant, clean code. Campus hires are expected to have strong foundations in algorithms, data structures, and computer science concepts, with a drive to solve large-scale complex problems.",
    requiredSkills: ["Data Structures", "Algorithms", "Java", "Python", "C++", "Object-Oriented Design", "Problem Solving"],
    preferredSkills: ["Distributed Systems", "Cloud Computing (GCP)", "SQL", "Git", "Docker", "RESTful APIs"]
  },
  {
    id: "microsoft-frontend",
    company: "Microsoft",
    title: "Software Engineer - Frontend Specialist",
    department: "Developer Division",
    location: "Hyderabad, India",
    type: "Full-time",
    experienceLevel: "Entry Level (0-2 years)",
    description: "We are seeking a talented frontend-focused software engineer to build modern, highly responsive user experiences for Microsoft Azure, Teams, or Office 365. You will collaborate with designers to build accessible UI, optimize client-side rendering speeds, manage complex global applications states, and deliver robust web interfaces. Strong engineering hygiene and passion for the latest web technologies are essential.",
    requiredSkills: ["TypeScript", "JavaScript", "React", "HTML5", "CSS3", "Tailwind CSS", "DOM Manipulation"],
    preferredSkills: ["Redux", "Webpack/Vite", "Next.js", "Web Accessibility (a11y)", "Jest", "CI/CD pipelines"]
  },
  {
    id: "amazon-analyst",
    company: "Amazon",
    title: "Business / Data Analyst",
    department: "Operations & Logistics",
    location: "Chennai, India",
    type: "Full-time",
    experienceLevel: "Entry Level (0-2 years)",
    description: "Amazon is looking for a data-driven analyst to help optimize supply chains and inventory management. You will extract and manipulate data from relational databases, design operational dashboards, perform exploratory data analysis, build forecasting models, and present actionable insights to senior leadership. Excellent communication skills and strong quantitative capabilities are required.",
    requiredSkills: ["SQL", "Python", "Excel (Advanced)", "Tableau", "Data Visualization", "Data Modeling", "Statistics"],
    preferredSkills: ["Pandas", "NumPy", "AWS Redshift", "R", "Machine Learning Basics", "A/B Testing"]
  },
  {
    id: "deloitte-consultant",
    company: "Deloitte",
    title: "Technology Consultant (Analyst)",
    department: "Consulting",
    location: "Mumbai, India",
    type: "Full-time",
    experienceLevel: "Entry Level (0-2 years)",
    description: "Join Deloitte's technology consulting practice to help major global clients undergo digital transformations. You will participate in client workshops, gather business requirements, design enterprise solution architectures, configure SaaS applications, and act as a bridge between business goals and engineering implementation. This role requires rapid learning, solid analytical skills, and client-ready communication.",
    requiredSkills: ["Systems Analysis", "Requirement Gathering", "Agile Methodologies", "Business Process Modeling", "Communication", "Analytical Skills"],
    preferredSkills: ["Salesforce", "SAP", "SQL", "PowerBI", "Project Management", "UI/UX Design Basics"]
  },
  {
    id: "netflix-devops",
    company: "Netflix",
    title: "DevOps & Cloud Associate",
    department: "Platform Engineering",
    location: "Remote / Los Angeles, CA",
    type: "Internship",
    experienceLevel: "Internship (0-1 years)",
    description: "Netflix is looking for a Cloud Infrastructure & DevOps intern to join our platform team. You will write Infrastructure-as-Code scripts, automate continuous integration and deployment pipelines, configure container orchestration tools, monitor microservice health telemetry, and help optimize cloud expenses. We value a strong growth mindset and systems-level thinking.",
    requiredSkills: ["Linux / Unix", "Python", "Docker", "Git", "Bash Scripting", "Networking Fundamentals"],
    preferredSkills: ["AWS", "Kubernetes", "Terraform", "Jenkins / GitHub Actions", "Prometheus / Grafana"]
  }
];

// Custom in-memory jobs list (starts empty, populated by users)
let customJobs: JobDescription[] = [];

// Initialize Gemini SDK lazily
let geminiClient: GoogleGenAI | null = null;

function getGeminiClient() {
  if (!geminiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      console.warn("Warning: GEMINI_API_KEY environment variable is not defined.");
    }
    geminiClient = new GoogleGenAI({
      apiKey: apiKey || "MOCK_KEY",
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return geminiClient;
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Middleware to support larger payloads (like base64 PDFs)
  app.use(express.json({ limit: "15mb" }));
  app.use(express.urlencoded({ limit: "15mb", extended: true }));

  // --- API Routes ---

  // Health check
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", time: new Date().toISOString() });
  });

  // Get active jobs list
  app.get("/api/jobs", (req, res) => {
    res.json({
      predefined: PREDEFINED_JOBS,
      custom: customJobs
    });
  });

  // Add a new custom placement job description
  app.post("/api/jobs", (req, res) => {
    try {
      const { company, title, department, location, type, experienceLevel, description, requiredSkills, preferredSkills } = req.body;
      
      if (!company || !title || !description) {
        return res.status(400).json({ error: "Company, title, and description are required fields." });
      }

      const newJob: JobDescription = {
        id: `custom-${Date.now()}`,
        company,
        title,
        department: department || "General",
        location: location || "Remote / On-site",
        type: type || "Full-time",
        experienceLevel: experienceLevel || "Entry Level",
        description,
        requiredSkills: Array.isArray(requiredSkills) ? requiredSkills : requiredSkills ? requiredSkills.split(",").map((s: string) => s.trim()) : [],
        preferredSkills: Array.isArray(preferredSkills) ? preferredSkills : preferredSkills ? preferredSkills.split(",").map((s: string) => s.trim()) : [],
        isCustom: true
      };

      customJobs.unshift(newJob);
      res.status(201).json(newJob);
    } catch (error: any) {
      res.status(500).json({ error: error.message || "Failed to add custom job" });
    }
  });

  // Parse Resume Endpoint (takes either text content OR base64 PDF data)
  app.post("/api/parse-resume", async (req, res) => {
    try {
      const { textContent, pdfBase64, fileName } = req.body;

      if (!textContent && !pdfBase64) {
        return res.status(400).json({ error: "Please provide either textContent or pdfBase64 data." });
      }

      const client = getGeminiClient();
      
      // Define a strict schema for structured parsing
      const resumeSchema = {
        type: Type.OBJECT,
        properties: {
          contactInfo: {
            type: Type.OBJECT,
            description: "Extracted contact details of the candidate.",
            properties: {
              name: { type: Type.STRING, description: "Full name of the candidate." },
              email: { type: Type.STRING, description: "Email address." },
              phone: { type: Type.STRING, description: "Contact phone number." },
              linkedin: { type: Type.STRING, description: "LinkedIn URL if present, else empty." },
              github: { type: Type.STRING, description: "GitHub URL if present, else empty." },
              location: { type: Type.STRING, description: "City and country or location information." }
            },
            required: ["name"]
          },
          education: {
            type: Type.ARRAY,
            description: "List of educational background items.",
            items: {
              type: Type.OBJECT,
              properties: {
                degree: { type: Type.STRING, description: "Degree obtained (e.g. B.Tech, MS, High School)." },
                major: { type: Type.STRING, description: "Major/field of study (e.g. Computer Science)." },
                school: { type: Type.STRING, description: "Name of the university, college, or school." },
                gpa: { type: Type.STRING, description: "GPA or Percentage scored if present." },
                gradYear: { type: Type.STRING, description: "Year of graduation or anticipated graduation year." }
              },
              required: ["degree", "school"]
            }
          },
          skills: {
            type: Type.OBJECT,
            description: "Categorized skills extracted from the resume.",
            properties: {
              technical: { 
                type: Type.ARRAY, 
                items: { type: Type.STRING },
                description: "Programming languages, frameworks, mathematical skills, or core technical concepts (e.g. Java, React, SQL, Algorithms)." 
              },
              soft: { 
                type: Type.ARRAY, 
                items: { type: Type.STRING },
                description: "Behavioral and soft skills (e.g. Communication, Leadership, Teamwork)." 
              },
              tools: { 
                type: Type.ARRAY, 
                items: { type: Type.STRING },
                description: "Dev tools, operating systems, software products, clouds (e.g. Git, Docker, AWS, Excel, Figma)." 
              }
            },
            required: ["technical", "soft", "tools"]
          },
          experience: {
            type: Type.ARRAY,
            description: "List of professional experiences, internships, or work history.",
            items: {
              type: Type.OBJECT,
              properties: {
                role: { type: Type.STRING, description: "Job title or role (e.g. Software Intern)." },
                company: { type: Type.STRING, description: "Company or Organization name." },
                duration: { type: Type.STRING, description: "Duration or timeline (e.g. May 2024 - Aug 2024)." },
                highlights: { 
                  type: Type.ARRAY, 
                  items: { type: Type.STRING },
                  description: "Responsibilities, duties, achievements, or project accomplishments in bullet-point format." 
                }
              },
              required: ["role", "company"]
            }
          },
          projects: {
            type: Type.ARRAY,
            description: "Significant academic or personal projects.",
            items: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING, description: "Name of the project." },
                technologies: { type: Type.ARRAY, items: { type: Type.STRING }, description: "Technologies or languages used in this project." },
                description: { type: Type.STRING, description: "A high-level summary of the project." },
                bullets: { type: Type.ARRAY, items: { type: Type.STRING }, description: "Detailed key actions, outcomes, or highlights of what was built." }
              },
              required: ["title"]
            }
          }
        },
        required: ["contactInfo", "education", "skills", "experience", "projects"]
      };

      let response;
      if (pdfBase64) {
        // Send PDF data directly to Gemini model for parsing!
        response = await client.models.generateContent({
          model: "gemini-3.5-flash",
          contents: [
            {
              inlineData: {
                mimeType: "application/pdf",
                data: pdfBase64
              }
            },
            {
              text: `You are a professional resume parsing engine. Parse the attached resume PDF into structured JSON output matching the requested schema. Ensure all dates, schools, skills, and projects are accurately extracted without summary truncation. If fields are missing, set them to empty strings or empty lists.`
            }
          ],
          config: {
            responseMimeType: "application/json",
            responseSchema: resumeSchema,
            temperature: 0.1
          }
        });
      } else {
        // Parse text content
        response = await client.models.generateContent({
          model: "gemini-3.5-flash",
          contents: `You are a professional resume parsing engine. Parse the following plain text resume into structured JSON output matching the requested schema. Ensure all dates, schools, skills, and projects are accurately extracted.

Resume Plain Text:
-----------------
${textContent}
-----------------`,
          config: {
            responseMimeType: "application/json",
            responseSchema: resumeSchema,
            temperature: 0.1
          }
        });
      }

      if (!response.text) {
        throw new Error("Empty response received from the AI parser.");
      }

      const parsedData = JSON.parse(response.text.trim());
      res.json({ parsedData });
    } catch (error: any) {
      console.error("Resume Parsing Error:", error);
      res.status(500).json({ error: error.message || "Failed to parse resume with AI" });
    }
  });

  // Match resume with a job description
  app.post("/api/match", async (req, res) => {
    try {
      const { resumeData, jobDescription } = req.body;

      if (!resumeData || !jobDescription) {
        return res.status(400).json({ error: "Both resumeData and jobDescription are required." });
      }

      const client = getGeminiClient();

      const matchSchema = {
        type: Type.OBJECT,
        properties: {
          score: { type: Type.INTEGER, description: "Overall match score percentage from 0 to 100 based on fit." },
          matchBreakdown: {
            type: Type.OBJECT,
            properties: {
              skillsMatch: { type: Type.INTEGER, description: "Skills fit percentage from 0 to 100." },
              experienceMatch: { type: Type.INTEGER, description: "Experience relevance percentage from 0 to 100." },
              educationMatch: { type: Type.INTEGER, description: "Education alignment percentage from 0 to 100." }
            },
            required: ["skillsMatch", "experienceMatch", "educationMatch"]
          },
          matchedSkills: { 
            type: Type.ARRAY, 
            items: { type: Type.STRING },
            description: "Skills present in both the resume AND the job description (required/preferred)." 
          },
          missingSkills: { 
            type: Type.ARRAY, 
            items: { type: Type.STRING },
            description: "Skills present in the job description that are missing from the resume." 
          },
          keywordSuggestions: {
            type: Type.ARRAY,
            description: "Key keywords, terminologies, methodologies or tech stacks from the JD that the candidate should add, with instructions.",
            items: {
              type: Type.OBJECT,
              properties: {
                keyword: { type: Type.STRING, description: "The missing keyword (e.g. Redux, GCP, Agile)." },
                category: { type: Type.STRING, description: "Category of keyword.", enum: ["technical", "soft", "domain"] },
                description: { type: Type.STRING, description: "Explicit instruction on why it is relevant and how they might fit it into their resume description based on their current experience." },
                priority: { type: Type.STRING, description: "Urgency of adding this keyword.", enum: ["high", "medium", "low"] }
              },
              required: ["keyword", "category", "description", "priority"]
            }
          },
          resumeTips: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: "General, actionable tips to format, structure, or re-write the resume to increase alignment with this placement drive (e.g. 'Add quantitative metrics to your Projects', 'Bold your programming languages section')."
          },
          tailoredBullets: {
            type: Type.ARRAY,
            description: "Produce exactly 3 tailored bullet-point recommendations for their experience/project section. Rewrite existing resume bullets/highlights to heavily emphasize JD keywords and criteria.",
            items: {
              type: Type.OBJECT,
              properties: {
                sectionTitle: { type: Type.STRING, description: "The title of the original experience or project being tailored (e.g., 'E-commerce Website' or 'React Internship')." },
                originalText: { type: Type.STRING, description: "A representative original bullet or summary from their resume." },
                suggestedBullet: { type: Type.STRING, description: "The rewritten, tailored bullet point, incorporating relevant JD keywords, action verbs, and quantitative results where appropriate." },
                explanation: { type: Type.STRING, description: "Brief explanation of what keywords were integrated and how this boosts their alignment." }
              },
              required: ["sectionTitle", "originalText", "suggestedBullet", "explanation"]
            }
          },
          educationalFit: { 
            type: Type.STRING, 
            description: "Short analysis of their educational match (major relevance, GPA, expected grad date vs JD requirements)." 
          },
          overallAssessment: { 
            type: Type.STRING, 
            description: "Comprehensive summary assessment of how the student fits this campus placement, mentioning their main selling points and primary weaknesses." 
          }
        },
        required: [
          "score", 
          "matchBreakdown", 
          "matchedSkills", 
          "missingSkills", 
          "keywordSuggestions", 
          "resumeTips", 
          "tailoredBullets", 
          "educationalFit", 
          "overallAssessment"
        ]
      };

      const systemPrompt = `You are an expert campus recruitment coordinator and executive resume writer. Your job is to analyze a student's parsed resume and match it against a company's placement Job Description.
Be objective and practical. Score their fit from 0 to 100, where:
- 85+ is an excellent, ready-to-interview match.
- 70-84 is a solid candidate who needs minor keyword adjustments.
- 50-69 is a partial match needing significant tailoring.
- Under 50 is a weak match.

Provide highly actionable, personalized keyword suggestions, actionable resume rewrite tips, and exactly 3 specifically rewritten experience/project bullets that integrate the job's target tech stack and requirements based on what the student already has. Do not invent entirely fake experiences, but expand on their existing achievements to showcase relevance.`;

      const prompt = `Analyze this student's parsed resume against the provided job description and deliver a structured alignment report.

JOB DESCRIPTION:
Company: ${jobDescription.company}
Title: ${jobDescription.title}
Role Description: ${jobDescription.description}
Required Skills: ${jobDescription.requiredSkills.join(", ")}
Preferred Skills: ${jobDescription.preferredSkills.join(", ")}
Experience Level Needed: ${jobDescription.experienceLevel}

STUDENT RESUME DATA:
Candidate Name: ${resumeData.contactInfo?.name || "Candidate"}
Education: ${JSON.stringify(resumeData.education)}
Skills Extracted:
- Technical: ${resumeData.skills?.technical?.join(", ")}
- Soft: ${resumeData.skills?.soft?.join(", ")}
- Tools: ${resumeData.skills?.tools?.join(", ")}
Work Experience: ${JSON.stringify(resumeData.experience)}
Projects Details: ${JSON.stringify(resumeData.projects)}`;

      const response = await client.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
        config: {
          systemInstruction: systemPrompt,
          responseMimeType: "application/json",
          responseSchema: matchSchema,
          temperature: 0.2
        }
      });

      if (!response.text) {
        throw new Error("Failed to receive match results from the AI.");
      }

      const matchResult = JSON.parse(response.text.trim());
      res.json({ matchResult });
    } catch (error: any) {
      console.error("Job Matching Error:", error);
      res.status(500).json({ error: error.message || "Failed to perform job matching with AI" });
    }
  });

  // Generate Interview Prep materials & Company Insights
  app.post("/api/interview-prep", async (req, res) => {
    try {
      const { resumeData, jobDescription } = req.body;

      if (!resumeData || !jobDescription) {
        return res.status(400).json({ error: "Both resumeData and jobDescription are required." });
      }

      const client = getGeminiClient();

      const prepSchema = {
        type: Type.OBJECT,
        properties: {
          questions: {
            type: Type.ARRAY,
            description: "Exactly 10 tailored interview questions focusing on shared skills, tech stack, and experiences in both documents.",
            items: {
              type: Type.OBJECT,
              properties: {
                question: { type: Type.STRING, description: "The specific question text." },
                type: { type: Type.STRING, description: "Type of interview question.", enum: ["technical", "behavioral", "experience"] },
                intent: { type: Type.STRING, description: "What the interviewer is testing or looking to hear." },
                sampleAnswerPointer: { type: Type.STRING, description: "Highly tailored guidance for this student using their own projects or skills to formulate an answer." }
              },
              required: ["question", "type", "intent", "sampleAnswerPointer"]
            }
          },
          gaps: {
            type: Type.ARRAY,
            description: "Gaps identified in the resume relative to the JD and how to address them.",
            items: {
              type: Type.OBJECT,
              properties: {
                skill: { type: Type.STRING, description: "The missing/underdeveloped technology, skill, or experience." },
                importance: { type: Type.STRING, description: "Why the company lists this as a key selection criteria." },
                mitigationStrategy: { type: Type.STRING, description: "Actionable advice on how to address or bridge this gap (e.g. project ideas, certifications, adjacent experience pivot)." }
              },
              required: ["skill", "importance", "mitigationStrategy"]
            }
          },
          companyInsights: {
            type: Type.OBJECT,
            description: "Brief company overview, industry context, recent achievements, and interview process/culture insights.",
            properties: {
              overview: { type: Type.STRING, description: "Brief overview of the company, its core business model, and footprint." },
              industry: { type: Type.STRING, description: "Industry classification (e.g. cloud computing, consulting, streaming)." },
              recentAchievements: { 
                type: Type.ARRAY, 
                items: { type: Type.STRING },
                description: "2-3 recent achievements, news, product releases, or high-profile developments." 
              },
              cultureAndInterview: { type: Type.STRING, description: "Detailed description of company culture and known campus placement interview stages, panels, and standards." }
            },
            required: ["overview", "industry", "recentAchievements", "cultureAndInterview"]
          }
        },
        required: ["questions", "gaps", "companyInsights"]
      };

      const systemPrompt = `You are an elite interview coach and corporate placement director. Your job is to analyze a student's resume and a target company's job description to generate extremely tailored interview prep guides.
You must output:
1. Exactly 10 potential interview questions (focused on skills and experiences highlighted in both the resume and JD). Make sure to balance technical and behavioral.
2. A detailed gaps analysis (identifying key skills/experiences in the JD that are missing or underdeveloped in their resume, with high-quality strategies to bridge those gaps).
3. A robust overview of the target company (industry, actual recent news/achievements, standard interview formats, and core cultural principles like Amazon Leadership Principles, Microsoft growth mindset, or Google's tech focus).`;

      const prompt = `Analyze this student's parsed resume and target job description to create a customized interview preparation kit.

TARGET COMPANY & ROLE:
Company: ${jobDescription.company}
Title: ${jobDescription.title}
Job Description: ${jobDescription.description}
Required Skills: ${jobDescription.requiredSkills.join(", ")}
Preferred Skills: ${jobDescription.preferredSkills.join(", ")}

STUDENT RESUME DATA:
Name: ${resumeData.contactInfo?.name || "Candidate"}
Education: ${JSON.stringify(resumeData.education)}
Skills:
- Technical: ${resumeData.skills?.technical?.join(", ")}
- Soft: ${resumeData.skills?.soft?.join(", ")}
- Tools: ${resumeData.skills?.tools?.join(", ")}
Experience: ${JSON.stringify(resumeData.experience)}
Projects: ${JSON.stringify(resumeData.projects)}`;

      const response = await client.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
        config: {
          systemInstruction: systemPrompt,
          responseMimeType: "application/json",
          responseSchema: prepSchema,
          temperature: 0.25
        }
      });

      if (!response.text) {
        throw new Error("Failed to receive interview prep content from the AI.");
      }

      const prepResult = JSON.parse(response.text.trim());
      res.json({ prepResult });
    } catch (error: any) {
      console.error("Interview Prep Error:", error);
      res.status(500).json({ error: error.message || "Failed to generate interview preparation guide" });
    }
  });

  // --- Serve Client in Production & Development ---

  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[Resume Matcher Server] Running on http://localhost:${PORT}`);
  });
}

startServer();
