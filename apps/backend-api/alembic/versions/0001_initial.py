"""Initial migration — create all HireOS tables.

Revision ID: 0001_initial
Revises:
Create Date: 2025-01-01 00:00:00
"""

from alembic import op
import sqlalchemy as sa

# revision identifiers, used by Alembic.
revision = '0001_initial'
down_revision = None
branch_labels = None
depends_on = None


def upgrade() -> None:
    """Create all tables. Mirrors SQLAlchemy models in app/models/models.py."""

    # ── users ──
    op.create_table(
        'users',
        sa.Column('id',            sa.String(36),  primary_key=True),
        sa.Column('email',         sa.String(255), nullable=False, unique=True),
        sa.Column('email_verified',sa.DateTime(),  nullable=True),
        sa.Column('password_hash', sa.String(255), nullable=True),
        sa.Column('name',          sa.String(255), nullable=False),
        sa.Column('avatar_url',    sa.String(500), nullable=True),
        sa.Column('role',          sa.String(20),  nullable=False, server_default='CANDIDATE'),
        sa.Column('status',        sa.String(30),  nullable=False, server_default='PENDING_VERIFICATION'),
        sa.Column('last_login_at', sa.DateTime(),  nullable=True),
        sa.Column('created_at',    sa.DateTime(),  nullable=False),
        sa.Column('updated_at',    sa.DateTime(),  nullable=False),
    )
    op.create_index('ix_users_email', 'users', ['email'])
    op.create_index('ix_users_role',  'users', ['role'])

    # ── sessions ──
    op.create_table(
        'sessions',
        sa.Column('id',            sa.String(36),  primary_key=True),
        sa.Column('user_id',       sa.String(36),  sa.ForeignKey('users.id', ondelete='CASCADE'), nullable=False),
        sa.Column('token',         sa.String(512), nullable=False, unique=True),
        sa.Column('refresh_token', sa.String(512), nullable=False, unique=True),
        sa.Column('expires_at',    sa.DateTime(),  nullable=False),
        sa.Column('ip_address',    sa.String(45),  nullable=True),
        sa.Column('user_agent',    sa.Text(),      nullable=True),
        sa.Column('created_at',    sa.DateTime(),  nullable=False),
    )
    op.create_index('ix_sessions_user_id',       'sessions', ['user_id'])
    op.create_index('ix_sessions_token',         'sessions', ['token'])
    op.create_index('ix_sessions_refresh_token', 'sessions', ['refresh_token'])

    # ── companies ──
    op.create_table(
        'companies',
        sa.Column('id',           sa.String(36),  primary_key=True),
        sa.Column('name',         sa.String(255), nullable=False),
        sa.Column('slug',         sa.String(255), nullable=False, unique=True),
        sa.Column('logo_url',     sa.String(500), nullable=True),
        sa.Column('banner_url',   sa.String(500), nullable=True),
        sa.Column('website',      sa.String(500), nullable=True),
        sa.Column('industry',     sa.String(100), nullable=True),
        sa.Column('size',         sa.String(50),  nullable=True),
        sa.Column('location',     sa.String(255), nullable=True),
        sa.Column('description',  sa.Text(),      nullable=True),
        sa.Column('linkedin_url', sa.String(500), nullable=True),
        sa.Column('status',       sa.String(20),  nullable=False, server_default='PENDING'),
        sa.Column('is_verified',  sa.Boolean(),   nullable=False, server_default='false'),
        sa.Column('created_at',   sa.DateTime(),  nullable=False),
        sa.Column('updated_at',   sa.DateTime(),  nullable=False),
    )
    op.create_index('ix_companies_slug',   'companies', ['slug'])
    op.create_index('ix_companies_status', 'companies', ['status'])

    # ── employer_profiles ──
    op.create_table(
        'employer_profiles',
        sa.Column('id',         sa.String(36),  primary_key=True),
        sa.Column('user_id',    sa.String(36),  sa.ForeignKey('users.id', ondelete='CASCADE'), nullable=False, unique=True),
        sa.Column('company_id', sa.String(36),  sa.ForeignKey('companies.id'), nullable=False),
        sa.Column('job_title',  sa.String(255), nullable=True),
        sa.Column('department', sa.String(255), nullable=True),
        sa.Column('is_admin',   sa.Boolean(),   nullable=False, server_default='false'),
        sa.Column('created_at', sa.DateTime(),  nullable=False),
        sa.Column('updated_at', sa.DateTime(),  nullable=False),
    )

    # ── candidate_profiles ──
    op.create_table(
        'candidate_profiles',
        sa.Column('id',               sa.String(36),  primary_key=True),
        sa.Column('user_id',          sa.String(36),  sa.ForeignKey('users.id', ondelete='CASCADE'), nullable=False, unique=True),
        sa.Column('headline',         sa.String(255), nullable=True),
        sa.Column('summary',          sa.Text(),      nullable=True),
        sa.Column('skills',           sa.JSON(),      nullable=True),
        sa.Column('experience_years', sa.Integer(),   nullable=True),
        sa.Column('education_level',  sa.String(50),  nullable=True),
        sa.Column('location',         sa.String(255), nullable=True),
        sa.Column('resume_url',       sa.String(500), nullable=True),
        sa.Column('resume_parsed',    sa.JSON(),      nullable=True),
        sa.Column('resume_embedding', sa.JSON(),      nullable=True),
        sa.Column('linkedin_url',     sa.String(500), nullable=True),
        sa.Column('github_url',       sa.String(500), nullable=True),
        sa.Column('portfolio_url',    sa.String(500), nullable=True),
        sa.Column('availability',     sa.String(50),  nullable=True),
        sa.Column('expected_salary',  sa.Integer(),   nullable=True),
        sa.Column('currency',         sa.String(3),   nullable=False, server_default='USD'),
        sa.Column('is_open_to_work',  sa.Boolean(),   nullable=False, server_default='true'),
        sa.Column('created_at',       sa.DateTime(),  nullable=False),
        sa.Column('updated_at',       sa.DateTime(),  nullable=False),
    )

    # ── education ──
    op.create_table(
        'education',
        sa.Column('id',          sa.String(36),  primary_key=True),
        sa.Column('profile_id',  sa.String(36),  sa.ForeignKey('candidate_profiles.id', ondelete='CASCADE'), nullable=False),
        sa.Column('degree',      sa.String(255), nullable=False),
        sa.Column('field',       sa.String(255), nullable=True),
        sa.Column('institution', sa.String(255), nullable=False),
        sa.Column('start_year',  sa.Integer(),   nullable=True),
        sa.Column('end_year',    sa.Integer(),   nullable=True),
        sa.Column('current',     sa.Boolean(),   nullable=False, server_default='false'),
        sa.Column('gpa',         sa.Float(),     nullable=True),
        sa.Column('created_at',  sa.DateTime(),  nullable=False),
    )
    op.create_index('ix_education_profile_id', 'education', ['profile_id'])

    # ── work_experience ──
    op.create_table(
        'work_experience',
        sa.Column('id',          sa.String(36),  primary_key=True),
        sa.Column('profile_id',  sa.String(36),  sa.ForeignKey('candidate_profiles.id', ondelete='CASCADE'), nullable=False),
        sa.Column('title',       sa.String(255), nullable=False),
        sa.Column('company',     sa.String(255), nullable=False),
        sa.Column('location',    sa.String(255), nullable=True),
        sa.Column('start_date',  sa.String(20),  nullable=False),
        sa.Column('end_date',    sa.String(20),  nullable=True),
        sa.Column('current',     sa.Boolean(),   nullable=False, server_default='false'),
        sa.Column('description', sa.Text(),      nullable=True),
        sa.Column('skills',      sa.JSON(),      nullable=True),
        sa.Column('created_at',  sa.DateTime(),  nullable=False),
    )
    op.create_index('ix_work_experience_profile_id', 'work_experience', ['profile_id'])

    # ── jobs ──
    op.create_table(
        'jobs',
        sa.Column('id',                sa.String(36),  primary_key=True),
        sa.Column('company_id',        sa.String(36),  sa.ForeignKey('companies.id'), nullable=False),
        sa.Column('title',             sa.String(255), nullable=False),
        sa.Column('slug',              sa.String(255), nullable=False, unique=True),
        sa.Column('description',       sa.Text(),      nullable=False),
        sa.Column('requirements',      sa.Text(),      nullable=True),
        sa.Column('responsibilities',  sa.Text(),      nullable=True),
        sa.Column('skills',            sa.JSON(),      nullable=True),
        sa.Column('type',              sa.String(20),  nullable=False, server_default='FULL_TIME'),
        sa.Column('mode',              sa.String(20),  nullable=False, server_default='ONSITE'),
        sa.Column('status',            sa.String(20),  nullable=False, server_default='DRAFT'),
        sa.Column('experience_level',  sa.String(20),  nullable=False, server_default='MID'),
        sa.Column('salary_min',        sa.Integer(),   nullable=True),
        sa.Column('salary_max',        sa.Integer(),   nullable=True),
        sa.Column('currency',          sa.String(3),   nullable=False, server_default='USD'),
        sa.Column('location',          sa.String(255), nullable=True),
        sa.Column('deadline',          sa.DateTime(),  nullable=True),
        sa.Column('view_count',        sa.Integer(),   nullable=False, server_default='0'),
        sa.Column('application_count', sa.Integer(),   nullable=False, server_default='0'),
        sa.Column('ai_job_description',sa.JSON(),      nullable=True),
        sa.Column('jd_embedding',      sa.JSON(),      nullable=True),
        sa.Column('created_at',        sa.DateTime(),  nullable=False),
        sa.Column('updated_at',        sa.DateTime(),  nullable=False),
    )
    op.create_index('ix_jobs_company_id', 'jobs', ['company_id'])
    op.create_index('ix_jobs_status',     'jobs', ['status'])
    op.create_index('ix_jobs_slug',       'jobs', ['slug'])

    # ── applications ──
    op.create_table(
        'applications',
        sa.Column('id',             sa.String(36),  primary_key=True),
        sa.Column('job_id',         sa.String(36),  sa.ForeignKey('jobs.id'), nullable=False),
        sa.Column('candidate_id',   sa.String(36),  sa.ForeignKey('candidate_profiles.id'), nullable=False),
        sa.Column('status',         sa.String(30),  nullable=False, server_default='APPLIED'),
        sa.Column('cover_letter',   sa.Text(),      nullable=True),
        sa.Column('resume_url',     sa.String(500), nullable=True),
        sa.Column('match_score',    sa.Float(),     nullable=True),
        sa.Column('match_details',  sa.JSON(),      nullable=True),
        sa.Column('notes',          sa.Text(),      nullable=True),
        sa.Column('rejection_note', sa.Text(),      nullable=True),
        sa.Column('created_at',     sa.DateTime(),  nullable=False),
        sa.Column('updated_at',     sa.DateTime(),  nullable=False),
        sa.UniqueConstraint('job_id', 'candidate_id', name='uq_application_job_candidate'),
    )
    op.create_index('ix_applications_job_id',       'applications', ['job_id'])
    op.create_index('ix_applications_candidate_id', 'applications', ['candidate_id'])
    op.create_index('ix_applications_status',       'applications', ['status'])

    # ── interviews ──
    op.create_table(
        'interviews',
        sa.Column('id',             sa.String(36),  primary_key=True),
        sa.Column('application_id', sa.String(36),  sa.ForeignKey('applications.id'), nullable=False),
        sa.Column('type',           sa.String(20),  nullable=False, server_default='VIDEO'),
        sa.Column('status',         sa.String(20),  nullable=False, server_default='SCHEDULED'),
        sa.Column('scheduled_at',   sa.DateTime(),  nullable=False),
        sa.Column('duration',       sa.Integer(),   nullable=False, server_default='60'),
        sa.Column('location',       sa.String(255), nullable=True),
        sa.Column('meeting_url',    sa.String(500), nullable=True),
        sa.Column('interviewers',   sa.JSON(),      nullable=True),
        sa.Column('notes',          sa.Text(),      nullable=True),
        sa.Column('feedback',       sa.Text(),      nullable=True),
        sa.Column('rating',         sa.Float(),     nullable=True),
        sa.Column('created_at',     sa.DateTime(),  nullable=False),
        sa.Column('updated_at',     sa.DateTime(),  nullable=False),
    )
    op.create_index('ix_interviews_application_id', 'interviews', ['application_id'])

    # ── coding_tests ──
    op.create_table(
        'coding_tests',
        sa.Column('id',            sa.String(36),  primary_key=True),
        sa.Column('title',         sa.String(255), nullable=False),
        sa.Column('description',   sa.Text(),      nullable=False),
        sa.Column('difficulty',    sa.String(10),  nullable=False, server_default='MEDIUM'),
        sa.Column('duration',      sa.Integer(),   nullable=False, server_default='60'),
        sa.Column('passing_score', sa.Integer(),   nullable=False, server_default='70'),
        sa.Column('is_public',     sa.Boolean(),   nullable=False, server_default='false'),
        sa.Column('created_at',    sa.DateTime(),  nullable=False),
        sa.Column('updated_at',    sa.DateTime(),  nullable=False),
    )

    # ── test_questions ──
    op.create_table(
        'test_questions',
        sa.Column('id',           sa.String(36),  primary_key=True),
        sa.Column('test_id',      sa.String(36),  sa.ForeignKey('coding_tests.id', ondelete='CASCADE'), nullable=False),
        sa.Column('type',         sa.String(30),  nullable=False),
        sa.Column('content',      sa.Text(),      nullable=False),
        sa.Column('options',      sa.JSON(),      nullable=True),
        sa.Column('answer',       sa.Text(),      nullable=True),
        sa.Column('points',       sa.Integer(),   nullable=False, server_default='10'),
        sa.Column('language',     sa.String(30),  nullable=True),
        sa.Column('starter_code', sa.Text(),      nullable=True),
        sa.Column('order',        sa.Integer(),   nullable=False, server_default='0'),
        sa.Column('created_at',   sa.DateTime(),  nullable=False),
    )
    op.create_index('ix_test_questions_test_id', 'test_questions', ['test_id'])

    # ── test_submissions ──
    op.create_table(
        'test_submissions',
        sa.Column('id',             sa.String(36),  primary_key=True),
        sa.Column('test_id',        sa.String(36),  sa.ForeignKey('coding_tests.id'), nullable=False),
        sa.Column('user_id',        sa.String(36),  sa.ForeignKey('users.id'), nullable=False),
        sa.Column('application_id', sa.String(36),  sa.ForeignKey('applications.id'), nullable=True),
        sa.Column('answers',        sa.JSON(),      nullable=True),
        sa.Column('score',          sa.Float(),     nullable=True),
        sa.Column('status',         sa.String(20),  nullable=False, server_default='PENDING'),
        sa.Column('started_at',     sa.DateTime(),  nullable=True),
        sa.Column('submitted_at',   sa.DateTime(),  nullable=True),
        sa.Column('time_spent',     sa.Integer(),   nullable=True),
        sa.Column('ai_evaluation',  sa.JSON(),      nullable=True),
        sa.Column('created_at',     sa.DateTime(),  nullable=False),
    )
    op.create_index('ix_test_submissions_test_id', 'test_submissions', ['test_id'])
    op.create_index('ix_test_submissions_user_id', 'test_submissions', ['user_id'])

    # ── notifications ──
    op.create_table(
        'notifications',
        sa.Column('id',         sa.String(36),  primary_key=True),
        sa.Column('user_id',    sa.String(36),  sa.ForeignKey('users.id', ondelete='CASCADE'), nullable=False),
        sa.Column('type',       sa.String(50),  nullable=False),
        sa.Column('title',      sa.String(255), nullable=False),
        sa.Column('body',       sa.Text(),      nullable=False),
        sa.Column('data',       sa.JSON(),      nullable=True),
        sa.Column('read_at',    sa.DateTime(),  nullable=True),
        sa.Column('created_at', sa.DateTime(),  nullable=False),
    )
    op.create_index('ix_notifications_user_id', 'notifications', ['user_id'])
    op.create_index('ix_notifications_read_at', 'notifications', ['read_at'])

    # ── ai_model_logs ──
    op.create_table(
        'ai_model_logs',
        sa.Column('id',            sa.String(36),  primary_key=True),
        sa.Column('operation',     sa.String(50),  nullable=False),
        sa.Column('model',         sa.String(100), nullable=False),
        sa.Column('input_tokens',  sa.Integer(),   nullable=False, server_default='0'),
        sa.Column('output_tokens', sa.Integer(),   nullable=False, server_default='0'),
        sa.Column('latency_ms',    sa.Integer(),   nullable=False, server_default='0'),
        sa.Column('success',       sa.Boolean(),   nullable=False),
        sa.Column('error_message', sa.Text(),      nullable=True),
        sa.Column('metadata',      sa.JSON(),      nullable=True),
        sa.Column('created_at',    sa.DateTime(),  nullable=False),
    )
    op.create_index('ix_ai_model_logs_operation',  'ai_model_logs', ['operation'])
    op.create_index('ix_ai_model_logs_created_at', 'ai_model_logs', ['created_at'])


def downgrade() -> None:
    """Drop all tables in reverse dependency order."""
    op.drop_table('ai_model_logs')
    op.drop_table('notifications')
    op.drop_table('test_submissions')
    op.drop_table('test_questions')
    op.drop_table('coding_tests')
    op.drop_table('interviews')
    op.drop_table('applications')
    op.drop_table('jobs')
    op.drop_table('work_experience')
    op.drop_table('education')
    op.drop_table('candidate_profiles')
    op.drop_table('employer_profiles')
    op.drop_table('companies')
    op.drop_table('sessions')
    op.drop_table('users')
