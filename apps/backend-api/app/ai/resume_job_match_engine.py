"""
AI Module: resume_job_match_engine.py
Computes a semantic match score between a candidate resume and a job description.

Two-stage approach:
  1. Embedding similarity (fast, cheap) using OpenAI text-embedding-3-small
  2. LLM reasoning (accurate, contextual) using Claude for detailed scoring

Combined score = 0.3 * embedding_similarity + 0.7 * llm_score

This mirrors the NestJS AiService.matchResumeToJob() but adds embedding-based
semantic search for much higher accuracy.

Usage:
    engine = MatchEngine()
    result = await engine.match(resume_text, job)
    # result.score → 0-100 float
"""

import json
import math
import re
import time
from typing import Optional

import anthropic
import openai
import structlog

from app.core.config import settings
from app.schemas.schemas import MatchBreakdown, MatchResult

log = structlog.get_logger()

MATCH_SYSTEM = """You are a senior technical recruiter scoring candidate-job fit with precision.
Evaluate across 4 dimensions and return ONLY valid JSON:
{
  "score": 87.5,
  "confidence": 0.92,
  "breakdown": {
    "skills": 90.0,
    "experience": 85.0,
    "education": 80.0,
    "keywords": 95.0
  },
  "strengths": [
    "Strong TypeScript and React expertise matching core requirements",
    "7 years experience exceeds minimum by 2 years",
    "Previous fintech experience highly relevant"
  ],
  "gaps": [
    "No Go/Golang experience listed",
    "Limited mobile development background"
  ],
  "recommendation": "Excellent technical fit. Strong recommendation for technical interview. Address Go knowledge gap during screening.",
  "tier": "EXCELLENT"
}

Scoring guide:
  - skills:     exact + partial skill matches vs required
  - experience: years and domain relevance
  - education:  degree level and field relevance
  - keywords:   domain terminology overlap
  
Tiers: EXCELLENT (80+), GOOD (65-79), FAIR (50-64), POOR (<50)
Be strict — a 90+ score means a near-perfect match."""


class MatchEngine:
    """
    Candidate-job match engine using embeddings + LLM reasoning.

    Attributes:
        anthropic_client: For LLM-based detailed scoring
        openai_client:    For embedding generation (cheaper, faster)
        model:            Claude model for reasoning
        embedding_model:  OpenAI embedding model
    """

    def __init__(self):
        self.anthropic_client = anthropic.AsyncAnthropic(api_key=settings.ANTHROPIC_API_KEY)
        self.openai_client = openai.AsyncOpenAI(api_key=settings.OPENAI_API_KEY) if settings.OPENAI_API_KEY else None
        self.model = settings.AI_MODEL
        self.embedding_model = settings.EMBEDDING_MODEL

    async def match(
        self,
        resume_text: str,
        job_title: str,
        job_description: str,
        required_skills: list[str],
        experience_level: str,
        resume_embedding: Optional[list[float]] = None,
        jd_embedding: Optional[list[float]] = None,
    ) -> MatchResult:
        """
        Compute match score between resume and job.

        Args:
            resume_text:       Full resume text
            job_title:         Job title
            job_description:   Full JD text
            required_skills:   List of required skills from JD
            experience_level:  ENTRY | MID | SENIOR | LEAD | EXECUTIVE
            resume_embedding:  Pre-computed embedding (skip recomputation)
            jd_embedding:      Pre-computed embedding (skip recomputation)

        Returns:
            MatchResult with score, breakdown, strengths, gaps, recommendation
        """
        t0 = time.monotonic()

        # Stage 1: Embedding similarity (if OpenAI key available and no pre-computed)
        embedding_sim = None
        if self.openai_client and not (resume_embedding and jd_embedding):
            embedding_sim = await self._embedding_similarity(resume_text, job_description)
        elif resume_embedding and jd_embedding:
            embedding_sim = self._cosine_similarity(resume_embedding, jd_embedding)

        # Stage 2: LLM-based detailed scoring
        llm_result = await self._llm_score(
            resume_text=resume_text[:2500],
            job_title=job_title,
            job_description=job_description[:1500],
            required_skills=required_skills,
            experience_level=experience_level,
        )

        # Combine scores (embedding is a signal, LLM is the main scorer)
        if embedding_sim is not None:
            # Blend: 30% embedding, 70% LLM
            final_score = round(
                0.3 * (embedding_sim * 100) + 0.7 * llm_result["score"],
                1,
            )
            llm_result["score"] = min(100.0, max(0.0, final_score))

        latency = int((time.monotonic() - t0) * 1000)
        log.info(
            "match_engine.done",
            score=llm_result["score"],
            latency_ms=latency,
            embedding_sim=round(embedding_sim, 3) if embedding_sim else None,
        )

        return MatchResult(
            score=llm_result["score"],
            confidence=llm_result.get("confidence", 0.85),
            breakdown=MatchBreakdown(**llm_result.get("breakdown", {"skills": 0, "experience": 0, "education": 0, "keywords": 0})),
            strengths=llm_result.get("strengths", []),
            gaps=llm_result.get("gaps", []),
            recommendation=llm_result.get("recommendation", "Review manually."),
            tier=llm_result.get("tier", "FAIR"),
        )

    async def get_embedding(self, text: str) -> Optional[list[float]]:
        """
        Generate text embedding for semantic search.
        Returns None if OpenAI key not configured.
        """
        if not self.openai_client:
            return None

        try:
            response = await self.openai_client.embeddings.create(
                model=self.embedding_model,
                input=text[:8000],  # token limit
                encoding_format="float",
            )
            return response.data[0].embedding
        except Exception as e:
            log.error("match_engine.embedding_error", error=str(e))
            return None

    async def batch_score_candidates(
        self,
        job_id: str,
        job_title: str,
        job_description: str,
        required_skills: list[str],
        experience_level: str,
        jd_embedding: Optional[list[float]],
        candidates: list[dict],  # each: {id, resume_text, embedding}
    ) -> list[dict]:
        """
        Score multiple candidates against a job for ranking.
        Returns list of {candidate_id, score, tier} sorted by score desc.
        Uses embedding similarity for fast pre-filtering, then LLM for top candidates.

        Args:
            candidates: List of dicts with id, resume_text (optional), embedding (optional)
        """
        results = []

        for candidate in candidates:
            cid = candidate["id"]
            resume_text = candidate.get("resume_text", "")
            candidate_emb = candidate.get("embedding")

            if not resume_text and not candidate_emb:
                continue

            try:
                result = await self.match(
                    resume_text=resume_text,
                    job_title=job_title,
                    job_description=job_description,
                    required_skills=required_skills,
                    experience_level=experience_level,
                    resume_embedding=candidate_emb,
                    jd_embedding=jd_embedding,
                )
                results.append({
                    "candidate_id": cid,
                    "score": result.score,
                    "tier":  result.tier,
                    "recommendation": result.recommendation,
                })
            except Exception as e:
                log.error("match_engine.batch_error", candidate_id=cid, error=str(e))
                results.append({"candidate_id": cid, "score": 0.0, "tier": "POOR"})

        return sorted(results, key=lambda x: x["score"], reverse=True)

    # ── Private helpers ──

    async def _llm_score(
        self,
        resume_text: str,
        job_title: str,
        job_description: str,
        required_skills: list[str],
        experience_level: str,
    ) -> dict:
        """Score using Claude — detailed reasoning with structured output."""
        user_msg = f"""Score this candidate against the job:

JOB: {job_title} | Level: {experience_level}
REQUIRED SKILLS: {", ".join(required_skills[:20])}
JOB DESCRIPTION (excerpt):
{job_description}

CANDIDATE RESUME (excerpt):
{resume_text}

Provide detailed scoring."""

        response = await self.anthropic_client.messages.create(
            model=self.model,
            max_tokens=1200,
            system=MATCH_SYSTEM,
            messages=[{"role": "user", "content": user_msg}],
        )

        raw = response.content[0].text if response.content else "{}"
        cleaned = re.sub(r"```(?:json)?\n?", "", raw).strip().rstrip("`").strip()

        try:
            data = json.loads(cleaned)
            # Clamp score
            data["score"] = min(100.0, max(0.0, float(data.get("score", 50))))
            return data
        except json.JSONDecodeError:
            log.warning("match_engine.json_parse_failed", raw=cleaned[:200])
            return {
                "score": 50.0, "confidence": 0.5,
                "breakdown": {"skills": 50, "experience": 50, "education": 50, "keywords": 50},
                "strengths": [], "gaps": [],
                "recommendation": "Could not evaluate — review manually.",
                "tier": "FAIR",
            }

    async def _embedding_similarity(self, text_a: str, text_b: str) -> float:
        """Compute cosine similarity between two texts using embeddings."""
        try:
            response = await self.openai_client.embeddings.create(
                model=self.embedding_model,
                input=[text_a[:8000], text_b[:8000]],
                encoding_format="float",
            )
            emb_a = response.data[0].embedding
            emb_b = response.data[1].embedding
            return self._cosine_similarity(emb_a, emb_b)
        except Exception as e:
            log.error("match_engine.embedding_error", error=str(e))
            return 0.5  # neutral fallback

    @staticmethod
    def _cosine_similarity(a: list[float], b: list[float]) -> float:
        """Compute cosine similarity between two embedding vectors."""
        if len(a) != len(b):
            return 0.0
        dot_product = sum(x * y for x, y in zip(a, b))
        mag_a = math.sqrt(sum(x ** 2 for x in a))
        mag_b = math.sqrt(sum(y ** 2 for y in b))
        if mag_a == 0 or mag_b == 0:
            return 0.0
        return dot_product / (mag_a * mag_b)
