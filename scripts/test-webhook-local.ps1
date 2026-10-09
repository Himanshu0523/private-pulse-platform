#!/usr/bin/env pwsh
<#
.SYNOPSIS
  Pulse Integration Pipeline — Local End-to-End Test Script (Windows PowerShell)
.DESCRIPTION
  Sends a signed fake GitHub webhook to the local server to verify the full pipeline:
  Webhook receipt -> HMAC verify -> BullMQ queue -> Worker -> MongoDB Message -> Socket.IO
.USAGE
  Set GITHUB_WEBHOOK_SECRET env var then run:
    .\scripts\test-webhook-local.ps1
#>

param(
  [string]$BaseUrl       = "http://localhost:5000",
  [string]$WebhookSecret = $env:GITHUB_WEBHOOK_SECRET,
  [string]$DeliveryId    = "test-delivery-$(Get-Random)",
  [string]$EventType     = "push",
  [string]$RepoFullName  = "you/repo"
)

# 1. Build payload
$payload = @{
  ref        = "refs/heads/main"
  repository = @{ full_name = $RepoFullName; id = 999; name = ($RepoFullName -split "/")[1] }
  pusher      = @{ name = "test-user" }
  head_commit = @{ id = "abc123def456"; message = "test: verify integration pipeline"; author = @{ name = "test-user" } }
  installation = @{ id = "0" }
} | ConvertTo-Json -Depth 5 -Compress

$payloadBytes = [System.Text.Encoding]::UTF8.GetBytes($payload)

# 2. Compute HMAC-SHA256
if (-not $WebhookSecret) {
  Write-Warning "GITHUB_WEBHOOK_SECRET not set. Using invalid signature (expect 401)."
  $signature = "sha256=invalidsignature"
} else {
  $hmac      = [System.Security.Cryptography.HMACSHA256]::new([System.Text.Encoding]::UTF8.GetBytes($WebhookSecret))
  $hashBytes = $hmac.ComputeHash($payloadBytes)
  $hashHex   = ($hashBytes | ForEach-Object { $_.ToString("x2") }) -join ""
  $signature = "sha256=$hashHex"
}

# 3. Send webhook
$headers = @{
  "Content-Type"        = "application/json"
  "X-GitHub-Event"      = $EventType
  "X-GitHub-Delivery"   = $DeliveryId
  "X-Hub-Signature-256" = $signature
}

Write-Host "`nSending fake GitHub '$EventType' webhook..." -ForegroundColor Cyan
Write-Host "  Delivery ID : $DeliveryId"
Write-Host "  Signature   : $signature"
Write-Host "  Endpoint    : $BaseUrl/api/webhooks/github`n"

try {
  $r = Invoke-WebRequest -Uri "$BaseUrl/api/webhooks/github" -Method POST -Headers $headers -Body $payload -UseBasicParsing -ErrorAction Stop
  Write-Host "PASS Response $($r.StatusCode): $($r.Content)" -ForegroundColor Green
} catch {
  $code = $_.Exception.Response.StatusCode.value__
  Write-Host "FAIL Status $code : $($_.ErrorDetails.Message)" -ForegroundColor Red
  switch ($code) {
    401 { Write-Host "FIX: HMAC mismatch — check GITHUB_WEBHOOK_SECRET matches WorkspaceIntegration.configuration.webhookSecret" -ForegroundColor Yellow }
    404 { Write-Host "FIX: No WorkspaceIntegration found — Connect GitHub in UI and set repository full_name" -ForegroundColor Yellow }
    500 { Write-Host "FIX: Webhook secret not configured in WorkspaceIntegration" -ForegroundColor Yellow }
  }
  exit 1
}

# 4. Idempotency test (same delivery ID)
Write-Host "Testing idempotency (same Delivery ID - no duplicate message expected)..."
try {
  $r2 = Invoke-WebRequest -Uri "$BaseUrl/api/webhooks/github" -Method POST -Headers $headers -Body $payload -UseBasicParsing -ErrorAction Stop
  Write-Host "PASS Idempotency 200: $($r2.Content)" -ForegroundColor Green
} catch {
  Write-Host "WARN Idempotency test failed: $($_.ErrorDetails.Message)" -ForegroundColor Yellow
}

Write-Host "Next: open http://localhost:5173 -> your channel -> a push card should appear live."
Write-Host "If no card: check server terminal for [integrationWorker] logs or 'No routing rules'."
