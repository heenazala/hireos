import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Anthropic from '@anthropic-ai/sdk';
import { PrismaService } from '../prisma/prisma.service';

/**
 * AIService — Core intelligence layer for HireOS.
 * Handles: Resume parsing, JD↔Resume matching, JD generation, test evaluation.
 * All calls are logged to ai_model_logs for admin monitoring.
 */
@Injectable()
export class AiService {
  private readonly logger = new Logger(AiService.name);
  private readonly client: Anthropic;
  private readonly model: string;

  constructor(
    private config:  ConfigService,
    private prisma:  PrismaService,
  ) {
    this.client = new Anthropic({
      apiKey: this.config.get<string>('ANTHROPIC_API_KEY'),
    });
    this.model = this.config.get<string>('AI_MODEL', 'claude-sonnet-4-20250514');
  }

  // ── Resume Parsing ──
  async parseResume(resumeText: string) {
    const t0 = Date.now();
    let success = true;

    try {
      const response = await this.client.messages.create({
        model:      this.model,
        max_tokens: 2000,
        system: `You are an expert resume parser. Extract structured data from resumes.
Return ONLY valid JSON matching this schema exactly:
{
  "name": string,
  "email": string | null,
  "phone": string | null,
  "location": string | null,
  "summary": string | null,
  "skills": string[],
  "totalExperienceYears": number,
  "educationLevel": "HIGH_SCHOOL" | "DIPLOMA" | "BACHELOR" | "MASTER" | "PHD" | null,
  "education": [{ "degree": string, "institution": string, "field": string | null, "year": number | null }],
  "experience": [{ "title": string, "company": string, "startDate": string, "endDate": string | null, "current": boolean, "summary": string | null }]
}`,
        messages: [{ role: 'user', content: `Parse this resume:\n\n${resumeText}` }],
      });

      const raw  = response.content[0].type === 'text' ? response.content[0].text : '';
      const data = JSON.parse(raw.replace(/```json\n?|\n?```/g, '').trim());

      await this.logAICall('resume_parse', this.model,
        response.usage.input_tokens, response.usage.output_tokens,
        Date.now() - t0, true);

      return data;
    } catch (err) {
      success = false;
      this.logger.error('Resume parse failed', err);
      await this.logAICall('resume_parse', this.model, 0, 0, Date.now() - t0, false, String(err));
      throw err;
    }
  }

  // ── JD ↔ Resume Match Scoring ──
  async matchResumeToJob(params: {
    resumeText: string;
    jobTitle:   string;
    jobDescription: string;
    requiredSkills: string[];
    experienceLevel: string;
  }) {
    const t0 = Date.now();

    try {
      const response = await this.client.messages.create({
        model:      this.model,
        max_tokens: 1500,
        system: `You are a senior technical recruiter AI. Score candidate-job fit with precise reasoning.
Return ONLY valid JSON:
{
  "score": number (0-100),
  "confidence": number (0-1),
  "breakdown": {
    "skills": number (0-100),
    "experience": number (0-100),
    "education": number (0-100),
    "keywords": number (0-100)
  },
  "strengths": string[] (max 4),
  "gaps": string[] (max 4),
  "recommendation": string (1-2 sentences),
  "tier": "EXCELLENT" | "GOOD" | "FAIR" | "POOR"
}`,
        messages: [{
          role: 'user',
          content: `
JOB: ${params.jobTitle}
LEVEL: ${params.experienceLevel}
REQUIRED SKILLS: ${params.requiredSkills.join(', ')}
DESCRIPTION: ${params.jobDescription.slice(0, 1500)}

RESUME:
${params.resumeText.slice(0, 2000)}

Score the fit.`,
        }],
      });

      const raw  = response.content[0].type === 'text' ? response.content[0].text : '';
      const data = JSON.parse(raw.replace(/```json\n?|\n?```/g, '').trim());

      await this.logAICall('jd_match', this.model,
        response.usage.input_tokens, response.usage.output_tokens,
        Date.now() - t0, true);

      return data;
    } catch (err) {
      this.logger.error('Match scoring failed', err);
      await this.logAICall('jd_match', this.model, 0, 0, Date.now() - t0, false, String(err));
      throw err;
    }
  }

  // ── AI Job Description Generator ──
  async generateJobDescription(params: {
    title:           string;
    company:         string;
    industry:        string;
    skills:          string[];
    experienceLevel: string;
    type:            string;
    mode:            string;
    notes?:          string;
  }) {
    const t0 = Date.now();

    try {
      const response = await this.client.messages.create({
        model:      this.model,
        max_tokens: 2000,
        system: `You are a world-class technical recruiter and copywriter. Write compelling, inclusive job descriptions.
Return ONLY valid JSON:
{
  "description": string,
  "responsibilities": string,
  "requirements": string,
  "niceToHave": string,
  "benefits": string,
  "suggestedSkills": string[]
}`,
        messages: [{
          role: 'user',
          content: `Write a complete job description for:
Title: ${params.title}
Company: ${params.company}
Industry: ${params.industry}
Skills: ${params.skills.join(', ')}
Level: ${params.experienceLevel}
Type: ${params.type} | Mode: ${params.mode}
Notes: ${params.notes || 'None'}

Make it compelling, clear, and bias-free.`,
        }],
      });

      const raw  = response.content[0].type === 'text' ? response.content[0].text : '';
      const data = JSON.parse(raw.replace(/```json\n?|\n?```/g, '').trim());

      await this.logAICall('jd_generate', this.model,
        response.usage.input_tokens, response.usage.output_tokens,
        Date.now() - t0, true);

      return data;
    } catch (err) {
      this.logger.error('JD generation failed', err);
      await this.logAICall('jd_generate', this.model, 0, 0, Date.now() - t0, false, String(err));
      throw err;
    }
  }

  // ── Test Evaluation ──
  async evaluateCodingTest(params: {
    questions: Array<{ content: string; type: string; answer?: string }>;
    answers:   Record<string, string>;
    jobTitle:  string;
  }) {
    const t0 = Date.now();

    try {
      const response = await this.client.messages.create({
        model:      this.model,
        max_tokens: 2000,
        system: `You are a senior software engineer evaluating technical interviews. Be precise and fair.
Return ONLY valid JSON:
{
  "totalScore": number (0-100),
  "questionScores": Record<string, { score: number, feedback: string }>,
  "overallFeedback": string,
  "strengths": string[],
  "areasToImprove": string[],
  "recommendation": "HIRE" | "CONSIDER" | "REJECT"
}`,
        messages: [{
          role: 'user',
          content: `Evaluate this ${params.jobTitle} coding test:
${JSON.stringify({ questions: params.questions, answers: params.answers }, null, 2)}`,
        }],
      });

      const raw  = response.content[0].type === 'text' ? response.content[0].text : '';
      const data = JSON.parse(raw.replace(/```json\n?|\n?```/g, '').trim());

      await this.logAICall('test_evaluate', this.model,
        response.usage.input_tokens, response.usage.output_tokens,
        Date.now() - t0, true);

      return data;
    } catch (err) {
      this.logger.error('Test evaluation failed', err);
      await this.logAICall('test_evaluate', this.model, 0, 0, Date.now() - t0, false, String(err));
      throw err;
    }
  }

  // ── AI Job Recommendations for Candidates ──
  async getJobRecommendations(params: {
    candidateSkills:   string[];
    experienceYears:   number;
    preferredMode:     string;
    location?:         string;
    availableJobs:     Array<{ id: string; title: string; skills: string[]; description: string }>;
  }) {
    const response = await this.client.messages.create({
      model:      this.model,
      max_tokens: 1000,
      system: `You are a career counselor AI. Recommend the best matching jobs from a list.
Return ONLY valid JSON array: [{ "jobId": string, "score": number, "reason": string }]
Sorted by score descending. Max 10 results.`,
      messages: [{
        role: 'user',
        content: `Candidate profile:
Skills: ${params.candidateSkills.join(', ')}
Experience: ${params.experienceYears} years
Preferred: ${params.preferredMode}
Location: ${params.location || 'Flexible'}

Available jobs:
${JSON.stringify(params.availableJobs.slice(0, 20))}`,
      }],
    });

    const raw = response.content[0].type === 'text' ? response.content[0].text : '[]';
    return JSON.parse(raw.replace(/```json\n?|\n?```/g, '').trim());
  }

  // ── Logging helper ──
  private async logAICall(
    operation: string, model: string,
    inputTokens: number, outputTokens: number,
    latencyMs: number, success: boolean, errorMessage?: string,
  ) {
    try {
      await this.prisma.aIModelLog.create({
        data: { operation, model, inputTokens, outputTokens, latencyMs, success, errorMessage },
      });
    } catch {
      // Don't let logging failures break the main flow
    }
  }
}
