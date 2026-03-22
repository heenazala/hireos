#!/usr/bin/env bash
# ════════════════════════════════════════════════════════════
# HireOS — Deployment Scripts
#
# Usage:
#   ./infrastructure/scripts/deploy.sh setup    # first-time server setup
#   ./infrastructure/scripts/deploy.sh staging  # deploy to staging
#   ./infrastructure/scripts/deploy.sh prod     # deploy to production
#   ./infrastructure/scripts/deploy.sh rollback # rollback to previous
#   ./infrastructure/scripts/deploy.sh logs     # tail all service logs
# ════════════════════════════════════════════════════════════

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/../.." && pwd)"
APP_DIR="/opt/hireos"
BACKUP_DIR="/opt/hireos/backups"
REGISTRY="ghcr.io"

# ── Colours ──
RED='\033[0;31m'; GREEN='\033[0;32m'; YELLOW='\033[1;33m'; BLUE='\033[0;34m'; NC='\033[0m'
info()    { echo -e "${BLUE}[INFO]${NC} $*"; }
success() { echo -e "${GREEN}[OK]${NC} $*"; }
warn()    { echo -e "${YELLOW}[WARN]${NC} $*"; }
error()   { echo -e "${RED}[ERROR]${NC} $*"; exit 1; }

# ═══════════════════════════════════
# SETUP — first-time server preparation
# ═══════════════════════════════════
cmd_setup() {
  info "Setting up HireOS server..."

  # Docker
  if ! command -v docker &>/dev/null; then
    info "Installing Docker..."
    curl -fsSL https://get.docker.com | sh
    usermod -aG docker "$USER"
    success "Docker installed"
  fi

  # Docker Compose plugin
  if ! docker compose version &>/dev/null; then
    info "Installing Docker Compose plugin..."
    apt-get update && apt-get install -y docker-compose-plugin
  fi

  # Create directories
  mkdir -p "$APP_DIR" "$BACKUP_DIR" /var/log/hireos

  # Clone or pull latest
  if [ ! -d "$APP_DIR/.git" ]; then
    info "Cloning repository..."
    git clone https://github.com/yourorg/hireos.git "$APP_DIR"
  else
    cd "$APP_DIR" && git pull origin main
  fi

  # SSL via certbot
  if ! command -v certbot &>/dev/null; then
    info "Installing certbot..."
    apt-get install -y certbot
  fi

  info "Run: certbot certonly --standalone -d hireos.io -d www.hireos.io -d api.hireos.io -d app.hireos.io -d company.hireos.io -d admin.hireos.io"

  success "Server setup complete. Edit $APP_DIR/.env.prod and then run: $0 prod"
}

# ═══════════════════════════════════
# DEPLOY STAGING
# ═══════════════════════════════════
cmd_staging() {
  info "Deploying to STAGING..."
  cd "$APP_DIR"
  [ -f ".env.staging" ] || error "Missing .env.staging"

  # Pull latest images
  docker compose --env-file .env.staging pull

  # Run DB migrations
  docker compose --env-file .env.staging run --rm backend-api \
    alembic upgrade head

  # Rolling restart
  docker compose --env-file .env.staging up -d --no-deps backend-api
  sleep 10
  _health_check "http://localhost:8000/health" || error "API health check failed"

  docker compose --env-file .env.staging up -d
  docker image prune -f

  success "Staging deploy complete: $(date)"
}

# ═══════════════════════════════════
# DEPLOY PRODUCTION
# ═══════════════════════════════════
cmd_prod() {
  info "Deploying to PRODUCTION..."
  cd "$APP_DIR"
  [ -f ".env.prod" ] || error "Missing .env.prod"

  # 1. Backup database
  info "Backing up PostgreSQL..."
  BACKUP_FILE="$BACKUP_DIR/pre-deploy-$(date +%Y%m%d-%H%M%S).sql.gz"
  docker compose --env-file .env.prod exec -T db \
    pg_dump -U hireos hireos | gzip > "$BACKUP_FILE"
  success "DB backed up to $BACKUP_FILE"

  # 2. Pull new images
  info "Pulling latest images..."
  docker compose --env-file .env.prod pull

  # 3. Run migrations
  info "Running database migrations..."
  docker compose --env-file .env.prod run --rm backend-api \
    alembic upgrade head
  success "Migrations applied"

  # 4. Rolling deploy API
  info "Deploying Python API (rolling)..."
  docker compose --env-file .env.prod up -d --no-deps --scale backend-api=2 backend-api
  sleep 15

  # 5. Health check before switching traffic
  local attempts=0
  while [ $attempts -lt 10 ]; do
    if _health_check "http://localhost:8000/health"; then
      break
    fi
    attempts=$((attempts + 1))
    warn "Health check attempt $attempts/10..."
    sleep 5
  done

  if [ $attempts -eq 10 ]; then
    error "API health check failed after 10 attempts. Rolling back..."
    cmd_rollback
  fi

  # 6. Deploy remaining services
  info "Deploying remaining services..."
  docker compose --env-file .env.prod --profile prod up -d

  # 7. Cleanup
  docker image prune -f

  success "Production deploy complete: $(date)"
  info "Monitor at: http://localhost:8000/api/docs"
}

# ═══════════════════════════════════
# ROLLBACK
# ═══════════════════════════════════
cmd_rollback() {
  warn "Rolling back to previous version..."
  cd "$APP_DIR"

  # Find latest backup
  LATEST_BACKUP=$(ls -t "$BACKUP_DIR"/*.sql.gz 2>/dev/null | head -1)

  if [ -n "$LATEST_BACKUP" ]; then
    warn "Restoring DB from $LATEST_BACKUP..."
    zcat "$LATEST_BACKUP" | docker compose --env-file .env.prod exec -T db \
      psql -U hireos hireos
    success "Database restored"
  fi

  # Pull previous Docker image tag (from git)
  PREV_TAG=$(git log --pretty=format:'%H' --skip=1 -1 | cut -c1-7)
  warn "Attempting rollback to sha-$PREV_TAG"

  docker compose --env-file .env.prod up -d

  success "Rollback complete"
}

# ═══════════════════════════════════
# LOGS
# ═══════════════════════════════════
cmd_logs() {
  SERVICE=${2:-}
  if [ -n "$SERVICE" ]; then
    docker compose logs -f --tail=100 "$SERVICE"
  else
    docker compose logs -f --tail=50
  fi
}

# ═══════════════════════════════════
# LOCAL DEV QUICKSTART
# ═══════════════════════════════════
cmd_dev() {
  info "Starting HireOS development environment..."
  cd "$PROJECT_ROOT"

  # Only start infrastructure (DB + Redis)
  docker compose up -d db redis

  info "Waiting for database..."
  until docker compose exec db pg_isready -U hireos &>/dev/null; do sleep 1; done
  success "Database ready"

  info "Running migrations..."
  cd apps/backend-api
  source .venv/bin/activate 2>/dev/null || true
  alembic upgrade head
  success "Migrations applied"

  # Optional: seed
  read -p "Seed database with test data? [y/N]: " SEED
  if [[ "$SEED" =~ ^[Yy]$ ]]; then
    python -m app.db.seed
  fi

  info "Starting Python API..."
  uvicorn main:app --reload --port 8000 &
  API_PID=$!

  success "HireOS API running on http://localhost:8000"
  info "API docs: http://localhost:8000/api/docs"
  info "Press Ctrl+C to stop"

  cd "$PROJECT_ROOT"
  info "Starting Next.js apps (in separate terminals):"
  echo "  Terminal 2: cd apps/customer-portal && npm run dev  (port 3000)"
  echo "  Terminal 3: cd apps/company-portal  && npm run dev  (port 3001)"
  echo "  Terminal 4: cd apps/admin-portal    && npm run dev  (port 3002)"

  wait $API_PID
}

# ═══════════════════════════════════
# HEALTH CHECK HELPER
# ═══════════════════════════════════
_health_check() {
  local url="$1"
  local max_attempts="${2:-5}"
  local attempt=0
  while [ $attempt -lt $max_attempts ]; do
    if curl -sf "$url" &>/dev/null; then
      return 0
    fi
    attempt=$((attempt + 1))
    sleep 3
  done
  return 1
}

# ═══════════════════════════════════
# ENTRY POINT
# ═══════════════════════════════════
case "${1:-help}" in
  setup)    cmd_setup    ;;
  staging)  cmd_staging  ;;
  prod)     cmd_prod     ;;
  rollback) cmd_rollback ;;
  logs)     cmd_logs     "$@" ;;
  dev)      cmd_dev      ;;
  help|*)
    echo ""
    echo "  HireOS Deployment Script"
    echo ""
    echo "  Usage: $0 <command>"
    echo ""
    echo "  Commands:"
    echo "    setup      First-time server setup (Docker, SSL, directories)"
    echo "    dev        Start local development environment"
    echo "    staging    Deploy to staging"
    echo "    prod       Deploy to production (includes DB backup + rollback)"
    echo "    rollback   Roll back to previous version"
    echo "    logs [svc] Tail logs for all services or a specific service"
    echo ""
    ;;
esac
