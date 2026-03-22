"""
AI Module: skill_extractor.py
Extracts, normalizes, and categorizes technical skills from text.
Used by both resume parsing and JD parsing pipelines.

Also provides skill gap analysis between candidate skills and job requirements.
"""

import json
import re
from typing import Optional

import anthropic
import structlog

from app.core.config import settings

log = structlog.get_logger()

# Known skill normalizations (extend as needed)
SKILL_NORMALIZATIONS = {
    "js": "JavaScript",
    "ts": "TypeScript",
    "py": "Python",
    "golang": "Go",
    "k8s": "Kubernetes",
    "react.js": "React",
    "reactjs": "React",
    "node.js": "Node.js",
    "nodejs": "Node.js",
    "postgresql": "PostgreSQL",
    "postgres": "PostgreSQL",
    "mongo": "MongoDB",
    "mongodb": "MongoDB",
    "next.js": "Next.js",
    "nextjs": "Next.js",
    "fastapi": "FastAPI",
}

EXTRACT_SYSTEM = """You are a technical skill extraction expert.
Extract all technical skills, tools, frameworks, languages, platforms, and methodologies.
Normalize skill names (e.g., "JS" → "JavaScript", "k8s" → "Kubernetes").
Return ONLY a JSON object:
{
  "skills": ["Python", "FastAPI", "PostgreSQL", "Docker"],
  "categories": {
    "languages":   ["Python", "TypeScript"],
    "frameworks":  ["FastAPI", "React"],
    "databases":   ["PostgreSQL", "Redis"],
    "cloud":       ["AWS", "GCP"],
    "devops":      ["Docker", "Kubernetes", "CI/CD"],
    "tools":       ["Git", "Jira"],
    "soft_skills": ["Communication", "Leadership"]
  }
}"""

GAP_SYSTEM = """You are a technical recruiter analyzing skill gaps.
Compare candidate skills against job requirements.
Return ONLY valid JSON:
{
  "matched_skills":  ["Python", "FastAPI"],
  "missing_skills":  ["Go", "Kubernetes"],
  "partial_matches": [{"required": "Go", "candidate_has": "Python", "relevance": "Similar compiled language"}],
  "coverage_percent": 75.0,
  "critical_gaps":   ["Kubernetes"],
  "nice_to_have_gaps": ["Terraform"]
}"""


class SkillExtractor:
    """Extracts and analyzes skills using Claude AI."""

    def __init__(self):
        self.client = anthropic.AsyncAnthropic(api_key=settings.ANTHROPIC_API_KEY)
        self.model = settings.AI_MODEL

    async def extract(self, text: str) -> dict:
        """
        Extract all skills from text with categories.

        Returns:
            {
              "skills": [...],        # flat list, normalized
              "categories": {...}     # grouped by type
            }
        """
        log.info("skill_extractor.start", chars=len(text))

        response = await self.client.messages.create(
            model=self.model,
            max_tokens=800,
            system=EXTRACT_SYSTEM,
            messages=[{"role": "user", "content": f"Extract skills from:\n\n{text[:3000]}"}],
        )

        raw = response.content[0].text if response.content else "{}"
        data = self._safe_json(raw, {"skills": [], "categories": {}})

        # Normalize skill names
        data["skills"] = [self._normalize(s) for s in data.get("skills", [])]
        for cat, skills in data.get("categories", {}).items():
            data["categories"][cat] = [self._normalize(s) for s in skills]

        log.info("skill_extractor.done", count=len(data["skills"]))
        return data

    async def analyze_gap(
        self,
        candidate_skills: list[str],
        required_skills: list[str],
        preferred_skills: Optional[list[str]] = None,
    ) -> dict:
        """
        Compare candidate skills against job requirements.

        Args:
            candidate_skills: Skills from resume
            required_skills:  Must-have skills from JD
            preferred_skills: Nice-to-have skills from JD

        Returns:
            dict with matched_skills, missing_skills, coverage_percent, etc.
        """
        # Quick rule-based match first (exact + case-insensitive)
        candidate_lower = {s.lower() for s in candidate_skills}
        matched = [s for s in required_skills if s.lower() in candidate_lower]
        missing = [s for s in required_skills if s.lower() not in candidate_lower]

        coverage = len(matched) / len(required_skills) * 100 if required_skills else 100.0

        # If gap is significant, use AI for partial match analysis
        if missing and len(missing) > 2:
            user_msg = f"""Analyze skill gap:
Candidate skills: {", ".join(candidate_skills[:30])}
Required skills:  {", ".join(required_skills)}
Preferred skills: {", ".join(preferred_skills or [])}"""

            response = await self.client.messages.create(
                model=self.model,
                max_tokens=600,
                system=GAP_SYSTEM,
                messages=[{"role": "user", "content": user_msg}],
            )
            raw = response.content[0].text if response.content else "{}"
            result = self._safe_json(raw, {})
            result.setdefault("matched_skills", matched)
            result.setdefault("missing_skills", missing)
            result.setdefault("coverage_percent", round(coverage, 1))
            return result

        return {
            "matched_skills":   matched,
            "missing_skills":   missing,
            "partial_matches":  [],
            "coverage_percent": round(coverage, 1),
            "critical_gaps":    missing[:3],
            "nice_to_have_gaps": [],
        }

    def _normalize(self, skill: str) -> str:
        """Normalize a skill name to its canonical form."""
        lower = skill.lower().strip()
        return SKILL_NORMALIZATIONS.get(lower, skill.strip())

    def _safe_json(self, raw: str, fallback: dict) -> dict:
        cleaned = re.sub(r"```(?:json)?\n?", "", raw).strip().rstrip("`").strip()
        try:
            return json.loads(cleaned)
        except json.JSONDecodeError:
            return fallback
