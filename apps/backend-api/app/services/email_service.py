"""
Email / Notification service.
Sends transactional emails using aiosmtplib (async SMTP).
Falls back to console logging in development so local dev works without SMTP.

Templates use Jinja2. All emails follow HireOS brand guidelines.
"""

import smtplib
import ssl
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
from typing import Optional

import aiosmtplib
import structlog
from jinja2 import Environment, PackageLoader, select_autoescape

from app.core.config import settings

log = structlog.get_logger()

# ── Inline HTML templates (no template files needed) ──
# In prod you'd use PackageLoader pointing to a templates/ folder.

BASE_HTML = """\
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<style>
  body {{ font-family: 'Inter', -apple-system, sans-serif; background: #f5f5f5; margin: 0; padding: 20px; }}
  .card {{ max-width: 520px; margin: 0 auto; background: #1f2021; border-radius: 8px; padding: 36px; color: #e3e2e3; }}
  .logo {{ font-size: 18px; font-weight: 700; color: #b4c5ff; margin-bottom: 24px; }}
  .logo span {{ font-family: monospace; font-size: 10px; letter-spacing: 3px; color: #8d90a0; display: block; }}
  h1 {{ font-size: 22px; font-weight: 600; color: #e3e2e3; margin: 0 0 8px; }}
  p {{ font-size: 14px; color: #c3c6d7; line-height: 1.6; margin: 0 0 16px; }}
  .cta {{ display: inline-block; background: linear-gradient(135deg,#b4c5ff,#638aff); color: #002979;
          font-weight: 600; padding: 11px 22px; border-radius: 4px; text-decoration: none; font-size: 14px; margin-top: 8px; }}
  .meta {{ font-family: monospace; font-size: 11px; color: #8d90a0; margin-top: 24px; padding-top: 20px;
           border-top: 1px solid #343536; }}
  .score {{ font-family: monospace; font-size: 28px; font-weight: 700; color: #b4c5ff; }}
</style>
</head>
<body>
<div class="card">
  <div class="logo">HireOS<span>INTELLIGENCE PLATFORM</span></div>
  {body}
  <div class="meta">© HireOS · <a href="https://hireos.io" style="color:#b4c5ff">hireos.io</a></div>
</div>
</body>
</html>
"""

TEMPLATES: dict[str, tuple[str, str]] = {
    "interview_invite": (
        "Interview Invitation — {company}",
        """\
<h1>You're invited to interview 🎉</h1>
<p>Hi {candidate_name},</p>
<p>Great news! <strong>{company}</strong> would like to invite you to a {interview_type} interview
for the <strong>{role_title}</strong> position.</p>
<p><strong>Date & Time:</strong> {scheduled_at}<br>
<strong>Duration:</strong> {duration} minutes<br>
<strong>Format:</strong> {interview_type}</p>
{meeting_section}
<p>{body_extra}</p>
<a href="{cta_url}" class="cta">Confirm Interview</a>
<p style="margin-top:16px;font-size:13px;color:#8d90a0">
If you have any questions, reply directly to this email.</p>
""",
    ),
    "application_received": (
        "Application Received — {role_title} at {company}",
        """\
<h1>Application received ✓</h1>
<p>Hi {candidate_name},</p>
<p>We've received your application for <strong>{role_title}</strong> at <strong>{company}</strong>.
Our team will review your profile and get back to you within 5–7 business days.</p>
<p>In the meantime, you can track your application status on your dashboard.</p>
<a href="{cta_url}" class="cta">View Application</a>
""",
    ),
    "shortlisted": (
        "You've been shortlisted! — {role_title} at {company}",
        """\
<h1>You've been shortlisted 🌟</h1>
<p>Hi {candidate_name},</p>
<p>Exciting news! You've been shortlisted for the <strong>{role_title}</strong> role at
<strong>{company}</strong>. Your AI match score was <span class="score">{match_score}%</span>.</p>
<p>Our hiring team will be in touch shortly to arrange next steps.</p>
<a href="{cta_url}" class="cta">View Your Application</a>
""",
    ),
    "rejection": (
        "Update on your application — {role_title} at {company}",
        """\
<h1>Application update</h1>
<p>Hi {candidate_name},</p>
<p>Thank you for your interest in the <strong>{role_title}</strong> role at <strong>{company}</strong>
and for the time you invested in the process.</p>
<p>After careful consideration, we've decided to move forward with other candidates whose experience
more closely matches our current needs. This was a difficult decision given the strength of your
application.</p>
<p>{feedback_section}</p>
<p>We'd encourage you to apply for future openings that match your profile — we'll keep your
details on file.</p>
<a href="https://app.hireos.io/jobs" class="cta">Explore Other Roles</a>
""",
    ),
    "test_invitation": (
        "Technical Assessment — {role_title} at {company}",
        """\
<h1>Technical assessment ready 🧪</h1>
<p>Hi {candidate_name},</p>
<p>As part of the hiring process for <strong>{role_title}</strong> at <strong>{company}</strong>,
we'd like you to complete a technical assessment.</p>
<p><strong>Duration:</strong> {duration} minutes<br>
<strong>Difficulty:</strong> {difficulty}<br>
<strong>Deadline:</strong> {deadline}</p>
<p>The test will start as soon as you click the button below. Make sure you're in a quiet
environment with a stable internet connection before starting.</p>
<a href="{test_url}" class="cta">Start Assessment →</a>
<p style="margin-top:16px;font-size:13px;color:#8d90a0">
Good luck! The test is designed to reflect real-world scenarios.</p>
""",
    ),
    "offer": (
        "🎊 Job Offer — {role_title} at {company}",
        """\
<h1>Congratulations — you've got an offer! 🎊</h1>
<p>Hi {candidate_name},</p>
<p>We're thrilled to extend an offer for the <strong>{role_title}</strong> position at
<strong>{company}</strong>.</p>
<p><strong>Compensation:</strong> {salary}<br>
<strong>Start Date:</strong> {start_date}<br>
<strong>Work Mode:</strong> {work_mode}</p>
<p>Please review the full offer details and let us know your decision by <strong>{deadline}</strong>.</p>
<a href="{offer_url}" class="cta">Review & Accept Offer</a>
<p style="margin-top:16px;font-size:13px;color:#8d90a0">
Questions? Reply to this email and we'll get back to you promptly.</p>
""",
    ),
    "password_reset": (
        "Reset your HireOS password",
        """\
<h1>Password reset requested</h1>
<p>Hi {name},</p>
<p>We received a request to reset your HireOS account password. Click the button below to
set a new password. This link expires in 1 hour.</p>
<a href="{reset_url}" class="cta">Reset Password</a>
<p style="margin-top:16px;font-size:13px;color:#8d90a0">
If you didn't request a password reset, you can safely ignore this email.</p>
""",
    ),
    "email_verify": (
        "Verify your HireOS email",
        """\
<h1>Verify your email address</h1>
<p>Hi {name},</p>
<p>Welcome to HireOS! Please verify your email address to activate your account.</p>
<a href="{verify_url}" class="cta">Verify Email</a>
<p style="margin-top:16px;font-size:13px;color:#8d90a0">
This link expires in 24 hours.</p>
""",
    ),
}


class EmailService:
    """
    Async email service.
    Uses aiosmtplib in production, console logging in development.
    """

    async def send(
        self,
        to:       str,
        template: str,
        context:  dict,
        reply_to: Optional[str] = None,
    ) -> bool:
        """
        Send a transactional email.

        Args:
            to:       Recipient email address
            template: Template key from TEMPLATES dict
            context:  Template variables
            reply_to: Optional reply-to address

        Returns:
            True on success, False on failure (never raises)
        """
        if template not in TEMPLATES:
            log.error("email_service.unknown_template", template=template)
            return False

        subject_tpl, body_tpl = TEMPLATES[template]

        # Render content — safe .format() with fallback
        try:
            body_html = body_tpl.format(**{k: (v or "") for k, v in context.items()})
            subject   = subject_tpl.format(**{k: (v or "") for k, v in context.items()})
            html      = BASE_HTML.format(body=body_html)
        except KeyError as e:
            log.error("email_service.template_error", template=template, missing_key=str(e))
            return False

        if settings.is_development:
            # Console output — no SMTP needed locally
            log.info(
                "email_service.dev_send",
                to=to,
                subject=subject,
                template=template,
            )
            print(f"\n{'='*60}\nEMAIL TO: {to}\nSUBJECT:  {subject}\n{'='*60}\n{body_html}\n")
            return True

        return await self._smtp_send(to, subject, html, reply_to)

    async def _smtp_send(
        self, to: str, subject: str, html: str, reply_to: Optional[str]
    ) -> bool:
        """Send via aiosmtplib (async SMTP)."""
        msg = MIMEMultipart("alternative")
        msg["From"]    = settings.EMAIL_FROM
        msg["To"]      = to
        msg["Subject"] = subject
        if reply_to:
            msg["Reply-To"] = reply_to

        # Plain text fallback
        plain = "Please view this email in an HTML-compatible client."
        msg.attach(MIMEText(plain, "plain"))
        msg.attach(MIMEText(html,  "html"))

        try:
            await aiosmtplib.send(
                msg,
                hostname=settings.SMTP_HOST,
                port=settings.SMTP_PORT,
                username=settings.SMTP_USER,
                password=settings.SMTP_PASSWORD,
                use_tls=True,
            )
            log.info("email_service.sent", to=to, subject=subject)
            return True
        except Exception as e:
            log.error("email_service.smtp_error", to=to, error=str(e))
            return False

    # ── Convenience wrappers ──

    async def send_interview_invite(
        self, to: str, candidate_name: str, company: str, role_title: str,
        interview_type: str, scheduled_at: str, duration: int,
        meeting_url: Optional[str] = None, cta_url: str = "https://app.hireos.io",
    ) -> bool:
        meeting_section = (
            f"<p><strong>Meeting Link:</strong> <a href='{meeting_url}' style='color:#b4c5ff'>{meeting_url}</a></p>"
            if meeting_url else ""
        )
        return await self.send(to, "interview_invite", {
            "candidate_name": candidate_name, "company": company,
            "role_title": role_title, "interview_type": interview_type,
            "scheduled_at": scheduled_at, "duration": duration,
            "meeting_section": meeting_section, "body_extra": "",
            "cta_url": cta_url,
        })

    async def send_application_received(
        self, to: str, candidate_name: str, company: str, role_title: str,
        cta_url: str = "https://app.hireos.io/applications",
    ) -> bool:
        return await self.send(to, "application_received", {
            "candidate_name": candidate_name, "company": company,
            "role_title": role_title, "cta_url": cta_url,
        })

    async def send_rejection(
        self, to: str, candidate_name: str, company: str, role_title: str,
        feedback: Optional[str] = None,
    ) -> bool:
        feedback_section = (
            f"<p><em>Feedback from the team:</em> {feedback}</p>" if feedback else ""
        )
        return await self.send(to, "rejection", {
            "candidate_name": candidate_name, "company": company,
            "role_title": role_title, "feedback_section": feedback_section,
        })

    async def send_test_invitation(
        self, to: str, candidate_name: str, company: str, role_title: str,
        duration: int, difficulty: str, deadline: str, test_url: str,
    ) -> bool:
        return await self.send(to, "test_invitation", {
            "candidate_name": candidate_name, "company": company,
            "role_title": role_title, "duration": duration,
            "difficulty": difficulty, "deadline": deadline, "test_url": test_url,
        })

    async def send_password_reset(self, to: str, name: str, reset_url: str) -> bool:
        return await self.send(to, "password_reset", {"name": name, "reset_url": reset_url})

    async def send_email_verify(self, to: str, name: str, verify_url: str) -> bool:
        return await self.send(to, "email_verify", {"name": name, "verify_url": verify_url})


# Singleton instance
email_service = EmailService()
