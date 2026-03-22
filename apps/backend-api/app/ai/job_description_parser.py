"""
AI Module: job_description_parser.py
Parses job description text into structured requirements for matching.
Also generates enhanced JDs from minimal inputs.

Used by:
  - POST /jobs/create (when generate_with_ai=True)
  - POST /match/candidate-job (to extract requirements for scoring)
"""

import json
import re
import time

import anthropic
import structlog

from app.core.config import settings

log = structlog.get_logger()

PARSE_SYSTEM = """You are a technical recruiting expert. Parse job descriptions into structured data.
Return ONLY valid JSON — no prose, no markdown:
{
  "title": "string",
  "required_skills": ["Python", "FastAPI"],
  "preferred_skills": ["Redis", "Docker"],
  "min_experience_years": 3,
  "education_requirement": "BACHELOR | MASTER | PHD | ANY",
  "key_responsibilities": ["string"],
  "key_requirements": ["string"],
  "seniority_signals": ["senior", "lead"],
  "domain_keywords": ["fintech", "API design"],
  "employment_type": "FULL_TIME | PART_TIME | CONTRACT | INTERNSHIP",
  "work_mode": "REMOTE | HYBRID | ONSITE"
}"""

GENERATE_SYSTEM = """You are a world-class technical recruiter and inclusive hiring expert.
Write compelling, bias-free, structured job descriptions.
Return ONLY valid JSON:
{
  "description": "engaging overview paragraph",
  "responsibilities": "• bullet\\n• bullet\\n• bullet",
  "requirements": "• bullet\\n• bullet",
  "nice_to_have": "• bullet\\n• bullet",
  "benefits": "• bullet\\n• bullet",
  "suggested_skills": ["Python", "FastAPI", "PostgreSQL"],
  "seo_title": "optimized title for job boards"
}
Rules:
- Use inclusive language (avoid gendered terms)
- Focus on outcomes, not just duties
- Be specific about impact and growth opportunities
- Write for clarity and candidate conversion"""


class JobDescriptionParser:
    """Parse and generate job descriptions using Claude AI."""

    def __init__(self):
        self.client = anthropic.AsyncAnthropic(api_key=settings.ANTHROPIC_API_KEY)
        self.model = settings.AI_MODEL

    async def parse(self, jd_text: str) -> dict:
        """
        Parse raw JD text into structured requirements.

        Returns:
            dict with required_skills, min_experience_years, etc.
        """
        t0 = time.monotonic()
        log.info("jd_parser.parse.start", chars=len(jd_text))

        response = await self.client.messages.create(
            model=self.model,
            max_tokens=1000,
            system=PARSE_SYSTEM,
            messages=[{"role": "user", "content": f"Parse this JD:\n\n{jd_text[:3000]}"}],
        )

        raw = response.content[0].text if response.content else "{}"
        data = self._safe_json(raw, {})

        log.info(
            "jd_parser.parse.done",
            latency_ms=int((time.monotonic() - t0) * 1000),
            required_skills=len(data.get("required_skills", [])),
        )
        return data

    async def generate(
        self,
        title: str,
        company: str,
        industry: str,
        skills: list[str],
        experience_level: str,
        job_type: str,
        job_mode: str,
        notes: str = "",
    ) -> dict:
        """
        Generate a complete, compelling job description from minimal inputs.

        Returns:
            dict with description, responsibilities, requirements, etc.
        """
        t0 = time.monotonic()
        log.info("jd_parser.generate.start", title=title, company=company)

        user_message = f"""Write a complete job description:
Title:           {title}
Company:         {company}
Industry:        {industry or "Technology"}
Required Skills: {", ".join(skills) if skills else "Not specified"}
Seniority:       {experience_level}
Employment Type: {job_type}
Work Mode:       {job_mode}
Additional Notes: {notes or "None"}

Make it compelling, inclusive, and optimized for top candidate attraction."""

        response = await self.client.messages.create(
            model=self.model,
            max_tokens=2000,
            system=GENERATE_SYSTEM,
            messages=[{"role": "user", "content": user_message}],
        )

        raw = response.content[0].text if response.content else "{}"
        data = self._safe_json(raw, {})

        # Merge suggested skills with provided skills
        suggested = data.get("suggested_skills", [])
        all_skills = list(dict.fromkeys(skills + suggested))  # dedupe preserving order
        data["all_skills"] = all_skills

        log.info(
            "jd_parser.generate.done",
            latency_ms=int((time.monotonic() - t0) * 1000),
            input_tokens=response.usage.input_tokens,
            output_tokens=response.usage.output_tokens,
        )
        return data

    def _safe_json(self, raw: str, fallback: dict) -> dict:
        cleaned = re.sub(r"```(?:json)?\n?", "", raw).strip().rstrip("`").strip()
        try:
            return json.loads(cleaned)
        except json.JSONDecodeError:
            log.warning("jd_parser.json_parse_failed", raw=cleaned[:200])
            return fallback
