[CmdletBinding()]
param(
    [string]$ApiUrl = $env:LOCALDEPLOY_API_URL,
    [string]$AppId = $env:LOCALDEPLOY_APP_ID,
    [string]$Token = $env:LOCALDEPLOY_TOKEN,
    [int]$TimeoutMinutes = 60,
    [int]$PollSeconds = 10
)

$ErrorActionPreference = "Stop"

if ([string]::IsNullOrWhiteSpace($ApiUrl)) {
    throw "Missing LOCALDEPLOY_API_URL (GitHub repository variable). Example: http://127.0.0.1:8000"
}
if ([string]::IsNullOrWhiteSpace($AppId)) {
    throw "Missing LOCALDEPLOY_APP_ID (GitHub repository variable)."
}
if ([string]::IsNullOrWhiteSpace($Token)) {
    throw "Missing LOCALDEPLOY_TOKEN (GitHub repository secret)."
}

$ApiUrl = $ApiUrl.TrimEnd('/')
$headers = @{ Authorization = "Bearer $Token" }
$kiriCandidates = @()
if ($env:LOCALAPPDATA) {
    $kiriCandidates += (Join-Path $env:LOCALAPPDATA "Kiri\bin\kiri.exe")
    $kiriCandidates += (Join-Path $env:LOCALAPPDATA "Kiri\bin\docker.exe")
}
if ($env:USERPROFILE) {
    $kiriCandidates += (Join-Path $env:USERPROFILE "AppData\Local\Kiri\bin\kiri.exe")
    $kiriCandidates += (Join-Path $env:USERPROFILE "AppData\Local\Kiri\bin\docker.exe")
}
$kiriCandidates += "C:\Users\EkaDev\AppData\Local\Kiri\bin\kiri.exe"
$kiriCandidates += "C:\Users\EkaDev\AppData\Local\Kiri\bin\docker.exe"
$kiriCmd = Get-Command kiri.exe -ErrorAction SilentlyContinue
if ($kiriCmd) { $kiriCandidates += $kiriCmd.Source }
$dockerCmd = Get-Command docker.exe -ErrorAction SilentlyContinue
if ($dockerCmd) { $kiriCandidates += $dockerCmd.Source }
$kiriExe = $kiriCandidates | Where-Object { $_ -and (Test-Path $_) } | Select-Object -First 1
if (-not $kiriExe) {
    $found = Get-ChildItem -Path "C:\Users\*\AppData\Local\Kiri\bin\*.exe" -ErrorAction SilentlyContinue | Where-Object { $_.Name -in @("kiri.exe", "docker.exe") } | Select-Object -First 1
    if ($found) { $kiriExe = $found.FullName }
}
$isLocalUrl = $ApiUrl -match '^https?://(127\.0\.0\.1|localhost)(:\d+)?$'
$script:UseKiriExec = $false

$kiriPythonBridge = @'
import json, sys, urllib.error, urllib.request

try:
    req_data = json.loads(sys.stdin.read().lstrip("\ufeff"))
    url = "http://127.0.0.1:8000" + req_data["path"]
    method = str(req_data["method"]).upper()
    body = req_data.get("body")
    data_bytes = body.encode("utf-8") if (isinstance(body, str) and len(body) > 0) else None
    headers = {"Authorization": "Bearer " + str(req_data["token"])}
    if data_bytes is not None:
        headers["Content-Type"] = "application/json"

    req = urllib.request.Request(url, data=data_bytes, headers=headers, method=method)
    with urllib.request.urlopen(req, timeout=30) as resp:
        sys.stdout.write(resp.read().decode("utf-8"))
except urllib.error.HTTPError as e:
    err_body = e.read().decode("utf-8", errors="replace")
    sys.stdout.write(json.dumps({"__bridge_error__": f"HTTP {e.code}: {err_body}"}))
    sys.exit(0)
except Exception as e:
    sys.stdout.write(json.dumps({"__bridge_error__": f"{type(e).__name__}: {e}"}))
    sys.exit(0)
'@

function Invoke-WithKiriEnv {
    param([Parameter(Mandatory = $true)][scriptblock]$Action)

    # When the GitHub runner runs as SYSTEM, kiri.exe looks under systemprofile\.docker
    # unless DOCKER_CONFIG + DOCKER_HOST point to the owning user's Kiri endpoint.
    # Path shape: <UserProfile>\AppData\Local\Kiri\bin\kiri.exe (5 parents up = <UserProfile>).
    $kiriUserRoot = Split-Path (Split-Path (Split-Path (Split-Path (Split-Path $kiriExe))))
    $kiriDockerConfig = Join-Path $kiriUserRoot ".docker"
    if (-not (Test-Path $kiriDockerConfig) -and (Test-Path "C:\Users\EkaDev\.docker")) {
        $kiriDockerConfig = "C:\Users\EkaDev\.docker"
    }
    $prevDockerConfig = $env:DOCKER_CONFIG
    $prevDockerHost = $env:DOCKER_HOST
    if (Test-Path $kiriDockerConfig) {
        $env:DOCKER_CONFIG = $kiriDockerConfig
    }
    $env:DOCKER_HOST = "npipe:////./pipe/kiri"
    try {
        & $Action
    } finally {
        $env:DOCKER_CONFIG = $prevDockerConfig
        $env:DOCKER_HOST = $prevDockerHost
    }
}

function Ensure-KiriBuildkitRunning {
    if (-not $kiriExe) { return }
    Invoke-WithKiriEnv {
        $prevEap = $ErrorActionPreference
        $ErrorActionPreference = "Continue"
        try {
            foreach ($builder in @("buildx_buildkit_default", "buildx_buildkit_kiri-build0")) {
                $state = (& $kiriExe inspect --format "{{.State.Status}} {{.State.Paused}}" $builder 2>$null | Out-String).Trim()
                if ($LASTEXITCODE -ne 0 -or [string]::IsNullOrWhiteSpace($state)) { continue }
                if ($state -match "true$") {
                    Write-Host "[deploy] Unpausing Kiri builder $builder ..."
                    & $kiriExe unpause $builder 2>$null | Out-Null
                } elseif ($state -match "^exited|^created") {
                    Write-Host "[deploy] Starting Kiri builder $builder ..."
                    & $kiriExe start $builder 2>$null | Out-Null
                }
            }
        } finally {
            $ErrorActionPreference = $prevEap
        }
    }
}

function Invoke-LocalDeployApi {
    param(
        [Parameter(Mandatory = $true)][string]$Method,
        [Parameter(Mandatory = $true)][string]$Path,
        [string]$Body = $null
    )

    if (-not $script:UseKiriExec) {
        try {
            $irmParams = @{
                Method  = $Method
                Uri     = "$ApiUrl$Path"
                Headers = $headers
            }
            if ($null -ne $Body) {
                $irmParams.ContentType = "application/json"
                $irmParams.Body = $Body
            }
            return Invoke-RestMethod @irmParams
        } catch {
            # If Windows localhost forwarding to WSL/Kiri dropped (no HTTP response),
            # transparently fall back to calling LocalDeploy inside localdeploy-api-1.
            if ($isLocalUrl -and (-not $_.Exception.Response) -and $kiriExe) {
                Write-Host "[deploy] Direct $ApiUrl unreachable from Windows host; switching to Kiri container bridge ($kiriExe)..."
                $script:UseKiriExec = $true
            } else {
                Write-Host "[deploy] Direct request failed (isLocal=$isLocalUrl, kiriExe='$kiriExe')"
                throw
            }
        }
    }

    $payload = @{
        method = $Method
        path   = $Path
        token  = $Token
        body   = $Body
    } | ConvertTo-Json -Compress

    $bridgeB64 = [Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes($kiriPythonBridge))
    $out = $null
    $exitCode = 0
    Invoke-WithKiriEnv {
        $prevEap = $ErrorActionPreference
        $ErrorActionPreference = "Continue"
        try {
            $script:bridgeOut = $payload | & $kiriExe exec -i localdeploy-api-1 python3 -c "import base64;exec(base64.b64decode('$bridgeB64'))" 2>&1
            $script:bridgeExit = $LASTEXITCODE
        } finally {
            $ErrorActionPreference = $prevEap
        }
    }
    $out = $script:bridgeOut
    $exitCode = $script:bridgeExit
    if ($exitCode -ne 0) {
        throw "Kiri LocalDeploy bridge failed (exit $exitCode): $($out -join ' ')"
    }
    $raw = ($out -join "`n").Trim()
    if ([string]::IsNullOrWhiteSpace($raw)) { return $null }
    $parsed = $raw | ConvertFrom-Json
    if ($parsed.PSObject.Properties.Name -contains "__bridge_error__") {
        throw "Kiri LocalDeploy bridge error: $($parsed.__bridge_error__)"
    }
    return $parsed
}

Ensure-KiriBuildkitRunning

for ($deployAttempt = 1; $deployAttempt -le 2; $deployAttempt++) {
    if ($deployAttempt -gt 1) {
        Write-Host "[deploy] Retrying deployment after transient BuildKit error (attempt $deployAttempt of 2)..."
        Ensure-KiriBuildkitRunning
        Start-Sleep -Seconds 5
    }

    Write-Host "[deploy] Requesting deployment for app $AppId via $ApiUrl ..."

    $created = $null
    $detail = ""
    $delays = @(5, 15)
    for ($attempt = 1; $attempt -le ($delays.Count + 1); $attempt++) {
        if ($attempt -gt 1) {
            Write-Host "[deploy] Request failed (attempt $attempt of $($delays.Count + 1)); retrying in $($delays[$attempt - 2])s ..."
            Start-Sleep -Seconds $delays[$attempt - 2]
        }
        try {
            $created = Invoke-LocalDeployApi -Method Post -Path "/api/applications/$AppId/deploy" -Body "{}"
            break
        } catch {
            $detail = $_.Exception.Message
            if ($_.Exception.Response) {
                try {
                    $reader = New-Object System.IO.StreamReader($_.Exception.Response.GetResponseStream())
                    $detail = $reader.ReadToEnd()
                } catch { }
            }
            Write-Host "[deploy] Deploy request failed: $detail"
        }
    }
    if ($null -eq $created) {
        throw "Failed to request deployment after $($delays.Count + 1) attempts: $detail"
    }

    $deploymentId = $created.deployment_id
    if ([string]::IsNullOrWhiteSpace($deploymentId)) {
        throw "LocalDeploy did not return a deployment_id: $($created | ConvertTo-Json -Compress)"
    }
    Write-Host "[deploy] Deployment queued: $deploymentId"

    $deadline = (Get-Date).AddMinutes($TimeoutMinutes)
    $lastStatus = ""
    $shouldRetryBuild = $false
    while ((Get-Date) -lt $deadline) {
        Start-Sleep -Seconds $PollSeconds

        try {
            $deployment = Invoke-LocalDeployApi -Method Get -Path "/api/deployments/$deploymentId"
        } catch {
            Write-Host "[deploy] Poll failed, retrying: $($_.Exception.Message)"
            continue
        }

        $status = [string]$deployment.status
        if ($status -ne $lastStatus) {
            Write-Host "[deploy] status: $status"
            $lastStatus = $status
        }

        if ($status -eq "success") {
            Write-Host "[deploy] Deployed commit $($deployment.git_commit_sha) on branch $($deployment.git_branch)"
            Write-Host "[deploy] Message: $($deployment.git_message)"
            Write-Host "[deploy] Image: $($deployment.image_tag)"
            exit 0
        }

        if ($status -eq "failed" -or $status -eq "cancelled" -or $status -eq "error") {
            $errMsg = [string]$deployment.error_message
            Write-Host "[deploy] Deployment $status. Error: $errMsg"
            try {
                $logs = Invoke-LocalDeployApi -Method Get -Path "/api/deployments/$deploymentId/logs"
                $entries = if ($null -ne $logs.logs) { @($logs.logs) } else { @($logs) }
                Write-Host "[deploy] Last build log lines ($($entries.Count) shown):"
                foreach ($entry in ($entries | Select-Object -Last 60)) {
                    $message = if ($null -ne $entry.message) { $entry.message } else { [string]$entry }
                    Write-Host "  $message"
                }
            } catch {
                Write-Host "[deploy] Could not fetch build logs: $($_.Exception.Message)"
            }
            if ($deployAttempt -eq 1 -and $errMsg -match "no such job|rpc error.*NotFound|buildkit") {
                $shouldRetryBuild = $true
                break
            }
            exit 1
        }
    }

    if (-not $shouldRetryBuild) {
        throw "Timed out after $TimeoutMinutes minutes waiting for deployment $deploymentId (last status: '$lastStatus')."
    }
}
