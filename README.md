🚀 AI-Powered Resume Parser & Job Matcher
An intelligent, full-stack recruitment tool designed to help students optimize their resumes for campus placement drives. By leveraging Natural Language Processing (NLP), this application extracts key metrics from a user's resume, benchmarks them against specific job descriptions, and provides actionable feedback to maximize applicant tracking system (ATS) performance.

🌟 Key Features
📄 Intelligent Parsing: Seamlessly extracts text, skills, education, and professional experience from PDF and Word (.docx) documents.

🤖 Advanced NLP Engine: Utilizes Entity Recognition to isolate technical skills, frameworks, and past achievements.

📊 Dynamic Match Scoring: Computes a contextual match percentage mapping the candidate's resume directly against active company job descriptions.

💡 Keyword Optimization Feed: Recommends specific industry keywords, technical terminology, and missing skill sets to help students systematically improve their resumes before submission.

🖥️ Responsive Dashboards: Intuitive user and administrator panels built for fast, frictionless file uploads and real-time analytical feedback.

🏗️ System Architecture & Workflow
Ingestion: The user uploads a resume through the React frontend dashboard.

Extraction Pipeline: The backend FastAPI framework securely ingests the file and processes it via text parsing libraries and semantic NLP models.

Analytics Layer: An alignment engine processes the extracted tokens against a target Job Description vector to calculate a match scoring index.

Payload Delivery: Structured JSON data containing the score, highlighted skill gaps, and improvement suggestions is served back to the interface.

🛠️ Tech Stack
Frontend: React.js, Tailwind CSS, Axios

Backend: Python, FastAPI / Flask, Uvicorn

NLP / AI Engine: SpaCy (Named Entity Recognition), OpenAI API / Gemini API, PyResparser

File Processing: PyPDF2, python-docx


## Run Locally
**Prerequisites:**  Node.js

1. Install dependencies:
   `npm install`
2. Set the `GEMINI_API_KEY` in [.env.local](.env.local) to your Gemini API key
3. Run the app:
   `npm run dev`
