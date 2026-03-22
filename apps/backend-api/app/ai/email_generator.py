"""
AI Module: email_generator.py
Generates professional, personalized recruitment emails using Claude.

Email types:
  - interview_invite     → schedule interview with candidate
  - rejection            → decline with constructive feedback
  - job_offer            → offer letter outline
  - application_received → acknowledge application
  - test_invitation      → invite to coding test
  - shortlist_notify     → notify candidate they're shortlisted

All emails are warm, professional, and bias-free.
"""

import json
import re
from enum import Enum
from typing import Optional

import anthropic
import structlog

from app.core.config import settings

log = structlog.get_logger()


class EmailType(str, Enum):
    INTERVIEW_INVITE     = "interview_invite"
    REJECTION            = "rejection"
    JOB_OFFER            = "job_offer"
    APPLICATION_RECEIVED = "application_received"
    TEST_INVITATION      = "test_invitation"
    SHORTLIST_NOTIFY     = "shortlist_notify"


SYSTEM_PROMPT = """You are a professional recruiter writing warm, personalized recruitment emails.
Guidelines:
- Tone: warm but professional
- Length: concise (150-250 words max)
- Be specific: reference the role name and company
- For rejections: acknowledge positives, leave door open
- Never use generic "Dear Candidate" — use their actual name
- Always end with clear next steps
- No spelling errors, no jargon

Return ONLY valid JSON:
{
  "subject": "Email subject line",
  "body":    "Full email body with \\n for newlines",
  "cta":     "Clear next step for the recipient"
}"""


class EmailGenerator:
    """Generates recruitment emails using Claude AI."""

    def __init__(self):
        self.client = anthropic.AsyncAnthropic(api_key=settings.ANTHROPIC_API_KEY)
        self.model = settings.AI_MODEL

    async def generate(
        self,
        email_type: EmailType,
        candidate_name: str,
        role_title: str,
        company_name: str,
        recruiter_name: str = "The Hiring Team",
        extra_context: Optional[dict] = None,
    ) -> dict:
        """
        Generate a recruitment email.

        Args:
            email_type:     Type of email to generate
            candidate_name: Recipient's name
            role_title:     Job title
            company_name:   Company name
            recruiter_name: Sender name
            extra_context:  Extra details (interview time, feedback, etc.)

        Returns:
            {"subject": str, "body": str, "cta": str}
        """
        context = extra_context or {}
        user_msg = self._build_prompt(
            email_type, candidate_name, role_title, company_name, recruiter_name, context
        )

        log.info("email_generator.start", type=email_type, candidate=candidate_name)

        response = await self.client.messages.create(
            model=self.model,
            max_tokens=600,
            system=SYSTEM_PROMPT,
            messages=[{"role": "user", "content": user_msg}],
        )

        raw = response.content[0].text if response.content else "{}"
        result = self._safe_json(raw, {
            "subject": f"Update on your {role_title} application at {company_name}",
            "body":    f"Dear {candidate_name},\n\nThank you for your interest in the {role_title} position.\n\nBest regards,\n{recruiter_name}",
            "cta":     "Please reply to this email with any questions.",
        })

        log.info("email_generator.done", type=email_type, subject=result.get("subject", ""))
        return result

    async def generate_bulk_rejection(
        self,
        candidates: list[dict],  # [{"name": str, "strengths": list}]
        role_title: str,
        company_name: str,
    ) -> list[dict]:
        """
        Generate personalized rejections for multiple candidates.
        Each email references their specific strengths.
        """
        results = []
        for candidate in candidates:
            email = await self.generate(
                email_type=EmailType.REJECTION,
                candidate_name=candidate["name"],
                role_title=role_title,
                company_name=company_name,
                extra_context={"strengths": candidate.get("strengths", [])},
            )
            results.append({"candidate_name": candidate["name"], **email})
        return results

    def _build_prompt(
        self,
        email_type: EmailType,
        candidate: str,
        role: str,
        company: str,
        recruiter: str,
        context: dict,
    ) -> str:
        """Build the user prompt based on email type."""
        base = f"Candidate: {candidate}\nRole: {role}\nCompany: {company}\nSender: {recruiter}\n"

        prompts = {
            EmailType.INTERVIEW_INVITE: (
                f"{base}Email type: Interview Invitation\n"
                f"Interview type: {context.get('interview_type', 'Video')}\n"
                f"Date/Time: {context.get('scheduled_at', 'TBD')}\n"
                f"Duration: {context.get('duration', 60)} minutes\n"
                f"Meeting link: {context.get('meeting_url', 'Will be shared separately')}\n"
                "Write a warm interview invitation with all details and preparation tips."
            ),
            EmailType.REJECTION: (
                f"{base}Email type: Rejection\n"
                f"Stage reached: {context.get('stage', 'Application review')}\n"
                f"Candidate strengths: {', '.join(context.get('strengths', []))}\n"
                "Write a respectful rejection that acknowledges their strengths and leaves the door open."
            ),
            EmailType.JOB_OFFER: (
                f"{base}Email type: Job Offer\n"
                f"Salary: {context.get('salary', 'competitive')}\n"
                f"Start date: {context.get('start_date', 'TBD')}\n"
                f"Work mode: {context.get('mode', 'TBD')}\n"
                "Write an enthusiastic offer email with key details and next steps."
            ),
            EmailType.APPLICATION_RECEIVED: (
                f"{base}Email type: Application Acknowledgment\n"
                "Write a brief, warm confirmation that their application was received with expected timeline."
            ),
            EmailType.TEST_INVITATION: (
                f"{base}Email type: Coding Test Invitation\n"
                f"Test duration: {context.get('duration', 60)} minutes\n"
                f"Difficulty: {context.get('difficulty', 'Medium')}\n"
                f"Deadline: {context.get('deadline', '3 days')}\n"
                f"Test link: {context.get('test_url', 'Will be provided')}\n"
                "Write a clear coding test invitation with instructions and encouragement."
            ),
            EmailType.SHORTLIST_NOTIFY: (
                f"{base}Email type: Shortlist Notification\n"
                "Write an exciting notification that they've been shortlisted with next steps."
            ),
        }

        return prompts.get(email_type, base)

    def _safe_json(self, raw: str, fallback: dict) -> dict:
        cleaned = re.sub(r"```(?:json)?\n?", "", raw).strip().rstrip("`").strip()
        try:
            return json.loads(cleaned)
        except json.JSONDecodeError:
            return fallback
