# Prints the three upload PDFs of an application from its pages: cover letter, CV and portfolio.
#   - Starts the local server (application/serve.mjs, needs Node) and prints through headless Microsoft Edge with a
#     throwaway profile, so the owner's own browser profile is never touched.
#   - Writes the hosted set to application/<Application>/pdf/. These files are committed and linked from the hub page.
#   - With -SalaryChf it also writes the cover letter that is uploaded, with the salary line, to
#     application/<Application>/private/. That folder is in .gitignore: the salary never reaches the public repository.
#   - Checks every file against the limits of the form and stops with an error when one is over.
# Usage:  powershell -ExecutionPolicy Bypass -File application\build-pdfs.ps1 [-SalaryChf "120'000"]
#         [-Application herzog-de-meuron] [-Reference B26-20] [-Port 8787]
# Limits (Herzog & de Meuron form, read 29 November 2026): cover letter 2 MB, CV 2 MB, diplomas 2 MB, portfolio 15 MB,
# and the posting asks for no more than 10 MB in total.
param(
    [string]$Application = 'herzog-de-meuron',
    [string]$Reference = 'B26-20',
    [string]$SalaryChf = '',
    [int]$Port = 8787,
    [double]$LetterMaxMb = 2,
    [double]$CvMaxMb = 2,
    [double]$PortfolioMaxMb = 15,
    [double]$TotalMaxMb = 10
)
$ErrorActionPreference = 'Stop'

$repo = Split-Path $PSScriptRoot -Parent
$appDir = Join-Path $PSScriptRoot $Application
if (-not (Test-Path $appDir)) { throw "No application folder: $appDir" }
$pdfDir = Join-Path $appDir 'pdf'
$privateDir = Join-Path $appDir 'private'
New-Item -ItemType Directory -Force $pdfDir | Out-Null

$edge = @("${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe", "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe") |
    Where-Object { Test-Path $_ } | Select-Object -First 1
if (-not $edge) { throw 'Microsoft Edge was not found.' }
if (-not (Get-Command node -ErrorAction SilentlyContinue)) { throw 'Node was not found; the local server needs it.' }

# 127.0.0.1, not localhost: the server listens on IPv4 only, and localhost can resolve to IPv6 first.
$base = "http://127.0.0.1:$Port/application/$Application"
$name = "Kees-Leemeijer_$Reference"

function Wait-Server {
    for ($i = 0; $i -lt 50; $i++) {
        try {
            Invoke-WebRequest -Uri "$base/" -UseBasicParsing -TimeoutSec 2 | Out-Null
            return
        } catch { Start-Sleep -Milliseconds 200 }
    }
    throw "The local server did not answer at $base/"
}

function Get-PageCount([string]$Path) {
    # Edge writes page objects as plain text; "/Type /Page" without the "s" of "/Pages" is one page.
    $text = [Text.Encoding]::GetEncoding(28591).GetString([IO.File]::ReadAllBytes($Path))
    return ([regex]::Matches($text, '/Type\s*/Page(?![a-zA-Z])')).Count
}

function Save-Pdf([string]$Url, [string]$Out) {
    $profile = Join-Path $env:TEMP ("application-pdf-" + [Guid]::NewGuid().ToString('N'))
    if (Test-Path $Out) { Remove-Item $Out -Force }
    try {
        $arguments = @(
            '--headless=new', '--disable-gpu', '--no-first-run', '--disable-extensions',
            '--no-pdf-header-footer', '--run-all-compositor-stages-before-draw',
            '--virtual-time-budget=20000',
            "--user-data-dir=`"$profile`"",
            "--print-to-pdf=`"$Out`"",
            "`"$Url`""
        )
        $run = Start-Process -FilePath $edge -ArgumentList $arguments -PassThru -WindowStyle Hidden
        if (-not $run.WaitForExit(120000)) { $run.Kill(); throw "Edge did not finish printing $Url" }
        for ($i = 0; $i -lt 25 -and -not (Test-Path $Out); $i++) { Start-Sleep -Milliseconds 200 }
        if (-not (Test-Path $Out)) { throw "Edge wrote no PDF for $Url" }
    } finally {
        Remove-Item $profile -Recurse -Force -ErrorAction SilentlyContinue
    }
}

$server = Start-Process -FilePath 'node' -ArgumentList @("`"$(Join-Path $PSScriptRoot 'serve.mjs')`"", $Port) `
    -WorkingDirectory $repo -PassThru -WindowStyle Hidden
$problems = @()
try {
    Wait-Server

    $documents = @(
        @{ Label = 'Cover letter'; Url = "$base/letter.html";            File = "${name}_Cover-Letter.pdf"; MaxMb = $LetterMaxMb;    Pages = 1 },
        @{ Label = 'CV';           Url = "$base/cv.html";                File = "${name}_CV.pdf";           MaxMb = $CvMaxMb;        Pages = 2 },
        @{ Label = 'Portfolio';    Url = "$base/portfolio.html?print=1"; File = "${name}_Portfolio.pdf";    MaxMb = $PortfolioMaxMb; Pages = 0 }
    )

    $report = @()
    $totalBytes = 0
    foreach ($doc in $documents) {
        $out = Join-Path $pdfDir $doc.File
        Save-Pdf $doc.Url $out
        $bytes = (Get-Item $out).Length
        $pages = Get-PageCount $out
        $totalBytes += $bytes
        $report += [pscustomobject]@{ Document = $doc.Label; Pages = $pages; MB = [math]::Round($bytes / 1MB, 2); Limit = "$($doc.MaxMb) MB"; File = $out }
        if ($bytes -gt $doc.MaxMb * 1MB) { $problems += "$($doc.Label) is $([math]::Round($bytes / 1MB, 2)) MB; the form allows $($doc.MaxMb) MB." }
        if ($doc.Pages -gt 0 -and $pages -gt $doc.Pages) { $problems += "$($doc.Label) has $pages pages; it should have $($doc.Pages)." }
    }

    if ($SalaryChf) {
        New-Item -ItemType Directory -Force $privateDir | Out-Null
        $out = Join-Path $privateDir "${name}_Cover-Letter_upload.pdf"
        Save-Pdf ("$base/letter.html?salary=" + [uri]::EscapeDataString($SalaryChf)) $out
        $pages = Get-PageCount $out
        $bytes = (Get-Item $out).Length
        $report += [pscustomobject]@{ Document = 'Cover letter, upload (with salary)'; Pages = $pages; MB = [math]::Round($bytes / 1MB, 2); Limit = "$LetterMaxMb MB"; File = $out }
        if ($pages -gt 1) { $problems += "The upload cover letter has $pages pages; it should have 1." }
    }

    $report | Format-Table Document, Pages, MB, Limit -AutoSize | Out-String | Write-Host
    $report | ForEach-Object { Write-Host $_.File }

    $totalMb = [math]::Round($totalBytes / 1MB, 2)
    $leftMb = [math]::Round($TotalMaxMb - $totalMb, 2)
    Write-Host ""
    Write-Host "Letter, CV and portfolio together: $totalMb MB of $TotalMaxMb MB. Left for diplomas and certificates: $leftMb MB (the form allows 2 MB there)."
    if ($totalBytes -gt $TotalMaxMb * 1MB) { $problems += "The three PDFs are $totalMb MB together; the posting asks for $TotalMaxMb MB in total." }

    if (-not $SalaryChf) {
        Write-Host ""
        Write-Host "NOTE: the form has no salary field, so the uploaded cover letter must state the expected annual gross salary in CHF."
        Write-Host "      Run again with -SalaryChf ""<amount>"" to write that letter to $privateDir (not committed)."
    }
} finally {
    if ($server -and -not $server.HasExited) { Stop-Process -Id $server.Id -Force -ErrorAction SilentlyContinue }
}

if ($problems.Count -gt 0) {
    Write-Host ""
    $problems | ForEach-Object { Write-Host "PROBLEM: $_" }
    exit 1
}
