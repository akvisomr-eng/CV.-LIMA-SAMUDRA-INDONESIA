# =====================================================================
#  DEPLOY DATABASE — CV. LIMA SAMUDRA INDONESIA (Windows PowerShell)
#  Cukup klik kanan → "Run with PowerShell", atau:
#     powershell -ExecutionPolicy Bypass -File tools\deploy.ps1
#
#  Skrip akan:
#   1. mengunduh Supabase CLI bila belum ada
#   2. login memakai token akses
#   3. menautkan project uerzwvgyqubexqislwpu
#   4. mendorong 4 migrasi (skema + data + RLS)
#   5. memberi instruksi pembuatan akun
# =====================================================================
$ErrorActionPreference = "Stop"
$ProjectRef = "uerzwvgyqubexqislwpu"
$Root = Split-Path -Parent $PSScriptRoot
Set-Location $Root

Write-Host ""
Write-Host "==================================================" -ForegroundColor Cyan
Write-Host " LSI ENTERPRISE SUITE — Deploy Database Supabase" -ForegroundColor Cyan
Write-Host "==================================================" -ForegroundColor Cyan
Write-Host "Project : $ProjectRef"
Write-Host "Folder  : $Root"
Write-Host ""

# ---------- 1. Supabase CLI ----------
$cli = Get-Command supabase -ErrorAction SilentlyContinue
if (-not $cli) {
  Write-Host "[1/4] Supabase CLI belum ada — mencoba unduh lewat Scoop…" -ForegroundColor Yellow
  $scoop = Get-Command scoop -ErrorAction SilentlyContinue
  if ($scoop) {
    scoop install supabase
  } else {
    Write-Host ""
    Write-Host "Scoop tidak tersedia. Pilih salah satu:" -ForegroundColor Yellow
    Write-Host "  a) Install Scoop dulu:  irm get.scoop.sh | iex   lalu jalankan skrip ini lagi"
    Write-Host "  b) Unduh manual:        https://github.com/supabase/cli/releases/latest (supabase_windows_amd64.zip)"
    Write-Host "     Ekstrak supabase.exe ke folder ini, lalu jalankan ulang."
    Write-Host "  c) TIDAK PERLU CLI: buka Supabase → SQL Editor → tempel isi supabase/seed_full.sql"
    exit 1
  }
} else {
  Write-Host "[1/4] Supabase CLI ditemukan: $($cli.Source)" -ForegroundColor Green
}

# ---------- 2. Login ----------
Write-Host "[2/4] Login memakai token akses…" -ForegroundColor Cyan
$env:SUPABASE_ACCESS_TOKEN = Read-Host "Tempel Personal Access Token (sbp_...)"
if (-not $env:SUPABASE_ACCESS_TOKEN.StartsWith("sbp_")) {
  Write-Host "Token tidak diawali 'sbp_' — periksa kembali." -ForegroundColor Red
  exit 1
}

# ---------- 3. Link ----------
Write-Host "[3/4] Menautkan project…" -ForegroundColor Cyan
supabase link --project-ref $ProjectRef
if ($LASTEXITCODE -ne 0) {
  Write-Host ""
  Write-Host "Gagal menautkan. Bila muncul error database password, jalankan:" -ForegroundColor Yellow
  Write-Host "  supabase link --project-ref $ProjectRef --password '<password database>'"
  Write-Host "(password ada di Dashboard → Project Settings → Database)"
  exit 1
}

# ---------- 4. Push migrasi ----------
Write-Host "[4/4] Mendorong migrasi (skema + data master + RLS)…" -ForegroundColor Cyan
supabase db push
if ($LASTEXITCODE -ne 0) {
  Write-Host ""
  Write-Host "db push gagal. Alternatif paling aman:" -ForegroundColor Yellow
  Write-Host "  Buka Supabase → SQL Editor → tempel seluruh isi supabase/seed_full.sql → Run"
  exit 1
}

Write-Host ""
Write-Host "================= BERHASIL ===================" -ForegroundColor Green
Write-Host "Langkah manual yang tersisa:"
Write-Host "  1. Authentication → Users → Add user (centang Auto Confirm)"
Write-Host "     Daftar email & peran: SQL Editor → select * from auth_seed_reference;"
Write-Host "  2. SQL Editor → select public.grant_role('purwanto@limasamudra.co.id','direktur');"
Write-Host "  3. Project Settings → API Keys → copy publishable key → isi web\config.js"
Write-Host "  4. Buka web\index.html → login"
Write-Host "==============================================" -ForegroundColor Green
