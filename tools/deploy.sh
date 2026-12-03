#!/usr/bin/env bash
# =====================================================================
#  DEPLOY DATABASE — CV. LIMA SAMUDRA INDONESIA (macOS / Linux)
#  Pakai:  bash tools/deploy.sh
# =====================================================================
set -euo pipefail
PROJECT_REF="uerzwvgyqubexqislwpu"
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

bold() { printf "\033[1m%s\033[0m\n" "$1"; }
cyan() { printf "\033[36m%s\033[0m\n" "$1"; }
green() { printf "\033[32m%s\033[0m\n" "$1"; }
yellow() { printf "\033[33m%s\033[0m\n" "$1"; }

echo
cyan "=================================================="
cyan " LSI ENTERPRISE SUITE — Deploy Database Supabase"
cyan "=================================================="
echo "Project : $PROJECT_REF"
echo "Folder  : $ROOT"
echo

# ---------- 1. CLI ----------
if ! command -v supabase >/dev/null 2>&1; then
  yellow "[1/4] Supabase CLI belum ada. Pemasangan:"
  cat <<'EOF'
  macOS : brew install supabase/tap/supabase
  Linux : brew install supabase/tap/supabase
          atau unduh: https://github.com/supabase/cli/releases/latest
  Tanpa CLI: buka Supabase → SQL Editor → tempel isi supabase/seed_full.sql
EOF
  exit 1
fi
green "[1/4] Supabase CLI: $(supabase --version 2>/dev/null || echo ok)"

# ---------- 2. Login ----------
cyan "[2/4] Login memakai token akses…"
read -rsp "Tempel Personal Access Token (sbp_...): " SUPABASE_ACCESS_TOKEN; echo
export SUPABASE_ACCESS_TOKEN
[[ "$SUPABASE_ACCESS_TOKEN" == sbp_* ]] || { echo "Token harus diawali sbp_"; exit 1; }

# ---------- 3. Link ----------
cyan "[3/4] Menautkan project…"
if ! supabase link --project-ref "$PROJECT_REF"; then
  yellow "Gagal menautkan. Bila diminta password database:"
  echo "  supabase link --project-ref $PROJECT_REF --password '<password database>'"
  exit 1
fi

# ---------- 4. Push ----------
cyan "[4/4] Mendorong migrasi (skema + data master + RLS)…"
if ! supabase db push; then
  yellow "db push gagal. Alternatif: tempel supabase/seed_full.sql di SQL Editor."
  exit 1
fi

echo
green "================= BERHASIL ==================="
cat <<'EOF'
Langkah manual yang tersisa:
  1. Authentication → Users → Add user (centang Auto Confirm)
     Daftar email & peran: SQL Editor → select * from auth_seed_reference;
  2. SQL Editor → select public.grant_role('purwanto@limasamudra.co.id','direktur');
  3. Project Settings → API Keys → copy publishable key → isi web/config.js
  4. Buka web/index.html → login
==============================================
EOF
