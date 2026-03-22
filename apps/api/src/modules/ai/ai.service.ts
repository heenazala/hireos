import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Anthropic from '@anthropic-ai/sdk';
import type { ParsedResume, MatchResult } from '@hireos/types';

/**
 * AIService — The intelligence core of HireOS.
 * Handles: resume parsing, JD↔resume matching, JD generation, coding test evaluation.
 */
@Injectable()
export class AiService {
  private readonly logger = new Logger(AiService.name);
  private readonly client: Anthropic;
  private readonly model: string;

  constructor(private readonly config: ConfigService) {
    this.client = new Anthropic({
      apiKey: this.config.getOrThrow<string>('ANTHROPIC_API_KEY'),
    });
    this.model = this.config.get<string>('AI_MODEL', 'claude-sonnet-4-20250514');
  }

  // ──────────────────────────────────────
  // RESUME PARSING
  // ──────────────────────────────────────

  async parseResume(resumeText: string): Promise<ParsedResume> {
    this.logger.log('Parsing resume with AI');

    const response = await this.client.messages.create({
      model: this.model,
      max_tokens: 2000,
      system: `You are an expert resume parser for a recruitment platform.
Extract structured data from the resume text provided.
Return ONLY valid JSON matching the specified schema. No commentary.`,
      messages: [{
        role: 'user',
        content: `Parse this resume and return JSON with this exact schema:
{
  "name": string,
  "email": string | null,
  "phone": string | null,
  "location": string | null,
  "summary": string | null,
  "skills": string[],
  "education": [{ "degree": string, "institution": string, "year": number | null }],
  "experience": [{
    "title": string,
    "company": string,
    "startDate": string,
    "endDate": string | null,
    "current": boolean,
    "summary": string | null
  }],
  "totalExperienceYears": number
}

RESUME:
${resumeText}`,
      }],
    });

    const raw = response.content[0].type === 'text' ? response.content[0].text : '';
    return this.parseJSON<ParsedResume>(raw, {
      name: 'Unknown',
      skills: [],
      education: [],
      experience: [],
      totalExperienceYears: 0,
    });
  }

  // ──────────────────────────────────────
  // JD ↔ RESUME MATCHING
  // ──────────────────────────────────────

  async matchResumeToJob(
    resumeData: ParsedResume | string,
    jobDescription: string,
    jobRequirements: string,
    jobSkills: string[],
  ): Promise<MatchResult> {
    this.logger.log('Computing AI match score');

    const candidateProfile = typeof resumeData === 'string'
      ? resumeData
      : JSON.stringify(resumeData, null, 2);

    const response = await this.client.messages.create({
      model: this.model,
      max_tokens: 1500,
      system: `You are an expert technical recruiter AI.
Analyze candidate fit for a job opening.
Be analytical and precise. Score each dimension independently.
Return ONLY valid JSON. No prose or commentary.`,
      messages: [{
        role: 'user',
        content: `Evaluate this candidate against the job opening.

JOB DESCRIPTION:
${jobDescription}

JOB REQUIREMENTS:
${jobRequirements}

REQUIRED SKILLS: ${jobSkills.join(', ')}

CANDIDATE PROFILE:
${candidateProfile}

Return JSON matching this exact schema:
{
  "score": number (0-100, overall weighted fit),
  "strengths": string[] (3-5 specific strengths),
  "gaps": string[] (key missing skills or experience),
  "recommendation": string (1-2 sentence hiring recommendation),
  "confidence": number (0-1, your confidence in this assessment),
  "breakdown": {
    "skills": number (0-100),
    "experience": number (0-100),
    "education": number (0-100),
    "keywords": number (0-100)
  }
}`,
      }],
    });

    const raw = response.content[0].type === 'text' ? response.content[0].text : '';
    return this.parseJSON<MatchResult>(raw, {
      score: 50,
      strengths: [],
      gaps: [],
      recommendation: 'Manual review recommended.',
      confidence: 0.5,
      breakdown: { skills: 50, experience: 50, education: 50, keywords: 50 },
    });
  }

  // ──────────────────────────────────────
  // JD GENERATION / OPTIMIZATION
  // ──────────────────────────────────────

  async generateJobDescription(params: {
    title:           string;
    company:         string;
    skills:          string[];
    experienceLevel: string;
    type:            string;
    mode:            string;
    rawDescription?: string;
  }): Promise<{ description: string; requirements: string; responsibilities: string }> {
    this.logger.log(`Generating optimized JD for: ${params.title}`);

    const response = await this.client.messages.create({
      model: this.model,
      max_tokens: 2000,
      system: `You are a senior technical recruiter and copywriter.
Write compelling, inclusive, and precise job descriptions.
Follow industry best practices. Avoid jargon unless technical.
Be specific about what candidates will do and what they need.
Return ONLY valid JSON.`,
      messages: [{
        role: 'user',
        content: `Generate a complete job description for:

Role: ${params.title}
Company: ${params.company}
Required Skills: ${params.skills.join(', ')}
Experience Level: ${params.experienceLevel}
Job Type: ${params.type}
Work Mode: ${params.mode}
${params.rawDescription ? `\nAdditional context:\n${params.rawDescription}` : ''}

Return JSON:
{
  "description": string (2-3 compelling paragraphs about the role and company),
  "responsibilities": string (markdown bullet list, 6-8 items),
  "requirements": string (markdown bullet list, 5-7 items, mix must-have and nice-to-have)
}`,
      }],
    });

    const raw = response.content[0].type === 'text' ? response.content[0].text : '';
    return this.parseJSON(raw, {
      description: params.rawDescription || '',
      requirements: '',
      responsibilities: '',
    });
  }

  // ──────────────────────────────────────
  // INTERVIEW QUESTION GENERATION
  // ──────────────────────────────────────

  async generateInterviewQuestions(params: {
    jobTitle:    string;
    skills:      string[];
    candidateName?: string;
    interviewType:  string;
  }): Promise<{ technical: string[]; behavioral: string[]; culture: string[] }> {
    const response = await this.client.messages.create({
      model: this.model,
      max_tokens: 1200,
      system: 'You are an expert technical interviewer. Generate targeted interview questions. Return ONLY valid JSON.',
      messages: [{
        role: 'user',
        content: `Generate interview questions for a ${params.jobTitle} ${params.interviewType} interview.
Skills focus: ${params.skills.join(', ')}
${params.candidateName ? `Candidate: ${params.candidateName}` : ''}

Return JSON: { "technical": string[], "behavioral": string[], "culture": string[] }
(4 technical, 3 behavioral, 2 culture questions)`,
      }],
    });

    const raw = response.content[0].type === 'text' ? response.content[0].text : '';
    return this.parseJSON(raw, { technical: [], behavioral: [], culture: [] });
  }

  // ──────────────────────────────────────
  // CODING TEST EVALUATION
  // ──────────────────────────────────────

  async evaluateCodingSubmission(params: {
    question:   string;
    language:   string;
    submission: string;
    testCases?: string;
  }): Promise<{ score: number; feedback: string; passedCases: number; totalCases: number }> {
    const response = await this.client.messages.create({
      model: this.model,
      max_tokens: 800,
      system: 'You are a senior software engineer reviewing code submissions. Be fair but rigorous. Return ONLY valid JSON.',
      messages: [{
        role: 'user',
        content: `Evaluate this ${params.language} coding submission:

QUESTION: ${params.question}
${params.testCases ? `TEST CASES:\n${params.testCases}` : ''}

SUBMISSION:
\`\`\`${params.language}
${params.submission}
\`\`\`

Return JSON: { "score": number (0-100), "feedback": string (2-3 sentences), "passedCases": number, "totalCases": number }`,
      }],
    });

    const raw = response.content[0].type === 'text' ? response.content[0].text : '';
    return this.parseJSON(raw, { score: 0, feedback: 'Evaluation failed.', passedCases: 0, totalCases: 0 });
  }

  // ──────────────────────────────────────
  // CANDIDATE RANKING (batch)
  // ──────────────────────────────────────

  async rankCandidates(
    candidates: Array<{ id: string; profile: ParsedResume; matchScore?: number }>,
    jobContext: string,
  ): Promise<Array<{ id: string; rank: number; rationale: string }>> {
    if (!candidates.length) return [];

    const response = await this.client.messages.create({
      model: this.model,
      max_tokens: 1000,
      system: 'You are an expert recruiter. Rank candidates fairly. Return ONLY valid JSON.',
      messages: [{
        role: 'user',
        content: `Rank these candidates for: ${jobContext}

${candidates.map(c => `ID: ${c.id}\nProfile: ${JSON.stringify(c.profile)}\nMatch Score: ${c.matchScore || 'N/A'}`).join('\n\n---\n\n')}

Return JSON array: [{ "id": string, "rank": number (1=best), "rationale": string }]`,
      }],
    });

    const raw = response.content[0].type === 'text' ? response.content[0].text : '';
    return this.parseJSON<Array<{ id: string; rank: number; rationale: string }>>(raw, []);
  }

  // ──────────────────────────────────────
  // HELPERS
  // ──────────────────────────────────────

  private parseJSON<T>(raw: string, fallback: T): T {
    try {
      const cleaned = raw
        .replace(/```json\n?/g, '')
        .replace(/```\n?/g, '')
        .trim();
      return JSON.parse(cleaned) as T;
    } catch (err) {
      this.logger.warn(`JSON parse failed: ${err}. Raw: ${raw.slice(0, 200)}`);
      return fallback;
    }
  }
}
