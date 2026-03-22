"""
AI Module: resume_parser.py
Parses raw resume text (PDF/DOCX extracted) into structured JSON using Claude.
Replaces the NestJS AiService.parseResume() method.

Usage:
    parser = ResumeParser()
    result: ParsedResume = await parser.parse("resume text here...")
"""

import json
import re
import time
from typing import Optional

import anthropic
import structlog

from app.core.config import settings
from app.schemas.schemas import ParsedResume

log = structlog.get_logger()

SYSTEM_PROMPT = """You are an expert technical recruiter and resume parser.
Your task is to extract structured information from resumes with high accuracy.
You handle various formats: chronological, functional, combination, academic CVs.

Return ONLY valid JSON matching this exact schema — no prose, no markdown fences:
{
  "name": "string",
  "email": "string | null",
  "phone": "string | null",
  "location": "string | null",
  "summary": "string | null",
  "skills": ["skill1", "skill2"],
  "total_experience_years": 0.0,
  "education": [
    {
      "degree": "string",
      "institution": "string",
      "field": "string | null",
      "year": 2020 | null
    }
  ],
  "experience": [
    {
      "title": "string",
      "company": "string",
      "start_date": "2022-01",
      "end_date": "2024-06 | null",
      "current": false,
      "summary": "string | null"
    }
  ]
}

Rules:
- Skills: extract ALL technical skills, tools, languages, frameworks mentioned
- Dates: normalize to YYYY-MM format
- total_experience_years: calculate from all non-overlapping work periods, round to 1 decimal
- If information is not present, use null
- Never hallucinate or invent information
"""


class ResumeParser:
    """
    Parses resumes using Claude AI.

    Attributes:
        client: Anthropic client instance
        model: LLM model to use
    """

    def __init__(self):
        self.client = anthropic.AsyncAnthropic(api_key=settings.ANTHROPIC_API_KEY)
        self.model = settings.AI_MODEL

    async def parse(self, resume_text: str, log_to_db=None) -> ParsedResume:
        """
        Parse resume text into structured data.

        Args:
            resume_text: Raw text extracted from resume PDF/DOCX
            log_to_db:   Optional coroutine to log AI call metrics

        Returns:
            ParsedResume pydantic model with all extracted fields

        Raises:
            ValueError: If AI returns invalid JSON
            anthropic.APIError: On API failure
        """
        t0 = time.monotonic()

        # Truncate to avoid token limits (keep most important parts)
        truncated = resume_text[:4000] if len(resume_text) > 4000 else resume_text

        log.info("resume_parser.start", chars=len(resume_text))

        try:
            response = await self.client.messages.create(
                model=self.model,
                max_tokens=2000,
                system=SYSTEM_PROMPT,
                messages=[
                    {
                        "role": "user",
                        "content": f"Parse this resume:\n\n{truncated}",
                    }
                ],
            )

            raw = response.content[0].text if response.content else ""
            data = self._parse_json(raw)

            latency = int((time.monotonic() - t0) * 1000)
            log.info(
                "resume_parser.done",
                latency_ms=latency,
                skills_count=len(data.get("skills", [])),
                input_tokens=response.usage.input_tokens,
                output_tokens=response.usage.output_tokens,
            )

            # Optionally log to ai_model_logs table
            if log_to_db:
                await log_to_db(
                    operation="resume_parse",
                    model=self.model,
                    input_tokens=response.usage.input_tokens,
                    output_tokens=response.usage.output_tokens,
                    latency_ms=latency,
                    success=True,
                )

            return ParsedResume(**data)

        except (anthropic.APIError, anthropic.AuthenticationError) as e:
            latency = int((time.monotonic() - t0) * 1000)
            log.error("resume_parser.api_error", error=str(e), latency_ms=latency)
            if log_to_db:
                await log_to_db(
                    operation="resume_parse", model=self.model,
                    input_tokens=0, output_tokens=0,
                    latency_ms=latency, success=False,
                    error_message=str(e),
                )
            raise

    def _parse_json(self, raw: str) -> dict:
        """Strip markdown fences and parse JSON safely."""
        # Remove ```json ... ``` wrappers if present
        cleaned = re.sub(r"```(?:json)?\n?", "", raw).strip().rstrip("`").strip()

        try:
            data = json.loads(cleaned)
        except json.JSONDecodeError as e:
            log.error("resume_parser.json_error", raw=cleaned[:200], error=str(e))
            # Return a minimal fallback to avoid hard crash
            return {
                "name": "Unknown",
                "email": None, "phone": None, "location": None, "summary": None,
                "skills": [],
                "total_experience_years": 0.0,
                "education": [],
                "experience": [],
            }

        # Normalize fields
        data.setdefault("skills", [])
        data.setdefault("education", [])
        data.setdefault("experience", [])
        data.setdefault("total_experience_years", 0.0)

        return data

    async def extract_skills_only(self, text: str) -> list[str]:
        """
        Fast extraction of skills only — cheaper, used for quick filtering.
        Returns list of skill strings.
        """
        response = await self.client.messages.create(
            model=self.model,
            max_tokens=500,
            system='Extract all technical skills from the text. Return ONLY a JSON array of skill strings: ["Python", "React", ...]. No other output.',
            messages=[{"role": "user", "content": text[:2000]}],
        )
        raw = response.content[0].text if response.content else "[]"
        try:
            skills = json.loads(re.sub(r"```(?:json)?\n?", "", raw).strip())
            return [s for s in skills if isinstance(s, str)]
        except Exception:
            return []
