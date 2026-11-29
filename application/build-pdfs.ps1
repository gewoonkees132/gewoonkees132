# Prints the PDFs of an application from its pages: cover letter, CV and portfolio.
#   - Starts the local server (application/serve.mjs, needs Node) and prints through headless Microsoft Edge with a
#     throwaway profile, so the owner's own browser profile is never touched.
#   - Writes the hosted set to application/<Application>/pdf/. These files are committed and linked from the hub page.
#   - With -SalaryChf it also writes the cover letter that is uploaded, with the salary line, and with -BirthDate
#     the CV that is uploaded, with the date of birth. Both go to application/<Application>/private/. That folder is
#     in .gitignore: the salary and the date of birth never reach the public repository.
#   - Checks the letter and the CV against the limits of the form and stops with an error when one is over.
#   - The portfolio is hosted only. The form shows no portfolio field for this posting, so the letter links to it.
# Usage:  powershell -ExecutionPolicy Bypass -File application\build-pdfs.ps1 [-SalaryChf "120'000"]
#         [-BirthDate "1 January 2000"] [-Application herzog-de-meuron] [-Reference B26-20] [-Port 8787]
# Limits (Herzog & de Meuron form, read 29 November 2026): three upload fields of 2 MB each (cover letter, CV,
# diplomas and references) and no portfolio field. The posting asks for no more than 10 MB in total.
param(
    [string]$Application = 'herzog-de-meuron',
    [string]$Reference = 'B26-20',
    [string]$SalaryChf = '',
    [string]$BirthDate = '',
    [int]$Port = 8787,
    [double]$LetterMaxMb = 2,
    [double]$CvMaxMb = 2,
    [double]$TotalMaxMb = 10
)
$ErrorActionPreference = 'Stop'

$repo = Split-Path $PSScriptRoot -Parent
$appDir = Join-Path $PSScriptRoot $Application
if (-not (Test-Path $appDir)) { throw "No application folder: $appDir" }
# The CV page shows a date of birth only in this form, so any other form would print a CV without one.
if ($BirthDate -and $BirthDate -notmatch '^[0-9]{1,2} [A-Za-z]+ [0-9]{4}$') {
    throw '-BirthDate must be written as day, month name and year, for example "1 January 2000".'
}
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

    # Upload names the form field a file goes into. The portfolio has none: it is hosted and linked, not uploaded.
    $documents = @(
        @{ Label = 'Cover letter'; Upload = 'letter'; Url = "$base/letter.html";            File = "${name}_Cover-Letter.pdf"; MaxMb = $LetterMaxMb; Pages = 1 },
        @{ Label = 'CV';           Upload = 'cv';     Url = "$base/cv.html";                File = "${name}_CV.pdf";           MaxMb = $CvMaxMb;     Pages = 2 },
        @{ Label = 'Portfolio';    Upload = '';       Url = "$base/portfolio.html?print=1"; File = "${name}_Portfolio.pdf";    MaxMb = 0;            Pages = 0 }
    )

    $report = @()
    # The size of the file that goes into each upload field: the hosted copy, unless a private copy replaces it below.
    $uploadBytes = @{}
    foreach ($doc in $documents) {
        $out = Join-Path $pdfDir $doc.File
        Save-Pdf $doc.Url $out
        $bytes = (Get-Item $out).Length
        $pages = Get-PageCount $out
        if ($doc.Upload) {
            $limit = "$($doc.MaxMb) MB"
            $uploadBytes[$doc.Upload] = $bytes
            if ($bytes -gt $doc.MaxMb * 1MB) { $problems += "$($doc.Label) is $([math]::Round($bytes / 1MB, 2)) MB; the form allows $($doc.MaxMb) MB." }
        } else {
            $limit = 'hosted, not uploaded'
        }
        $report += [pscustomobject]@{ Document = $doc.Label; Pages = $pages; MB = [math]::Round($bytes / 1MB, 2); Limit = $limit; File = $out }
        if ($doc.Pages -gt 0 -and $pages -gt $doc.Pages) { $problems += "$($doc.Label) has $pages pages; it should have $($doc.Pages)." }
    }

    if ($SalaryChf) {
        New-Item -ItemType Directory -Force $privateDir | Out-Null
        $out = Join-Path $privateDir "${name}_Cover-Letter_upload.pdf"
        Save-Pdf ("$base/letter.html?salary=" + [uri]::EscapeDataString($SalaryChf)) $out
        $pages = Get-PageCount $out
        $bytes = (Get-Item $out).Length
        $uploadBytes['letter'] = $bytes
        $report += [pscustomobject]@{ Document = 'Cover letter, upload (with salary)'; Pages = $pages; MB = [math]::Round($bytes / 1MB, 2); Limit = "$LetterMaxMb MB"; File = $out }
        if ($bytes -gt $LetterMaxMb * 1MB) { $problems += "The upload cover letter is $([math]::Round($bytes / 1MB, 2)) MB; the form allows $LetterMaxMb MB." }
        if ($pages -gt 1) { $problems += "The upload cover letter has $pages pages; it should have 1." }
    }

    if ($BirthDate) {
        New-Item -ItemType Directory -Force $privateDir | Out-Null
        $out = Join-Path $privateDir "${name}_CV_upload.pdf"
        Save-Pdf ("$base/cv.html?born=" + [uri]::EscapeDataString($BirthDate)) $out
        $pages = Get-PageCount $out
        $bytes = (Get-Item $out).Length
        $uploadBytes['cv'] = $bytes
        $report += [pscustomobject]@{ Document = 'CV, upload (with date of birth)'; Pages = $pages; MB = [math]::Round($bytes / 1MB, 2); Limit = "$CvMaxMb MB"; File = $out }
        if ($bytes -gt $CvMaxMb * 1MB) { $problems += "The upload CV is $([math]::Round($bytes / 1MB, 2)) MB; the form allows $CvMaxMb MB." }
        if ($pages -gt 2) { $problems += "The upload CV has $pages pages; it should have 2." }
    }

    $report | Format-Table Document, Pages, MB, Limit -AutoSize | Out-String | Write-Host
    $report | ForEach-Object { Write-Host $_.File }

    # Only what is uploaded counts toward the total: one letter and one CV. The portfolio is not uploaded.
    $totalBytes = $uploadBytes['letter'] + $uploadBytes['cv']
    $totalMb = [math]::Round($totalBytes / 1MB, 2)
    Write-Host ""
    Write-Host "Letter and CV together: $totalMb MB of $TotalMaxMb MB; diplomas and references may add up to 2 MB."
    if ($totalBytes -gt $TotalMaxMb * 1MB) { $problems += "The letter and CV are $totalMb MB together; the posting asks for $TotalMaxMb MB in total." }

    if (-not $SalaryChf) {
        Write-Host ""
        Write-Host "NOTE: the form has no salary field, so the uploaded cover letter must state the expected annual gross salary in CHF."
        Write-Host "      Run again with -SalaryChf ""<amount>"" to write that letter to $privateDir (not committed)."
    }
    if (-not $BirthDate) {
        Write-Host ""
        Write-Host "NOTE: the practice asks for a resume with date of birth, and the hosted CV shows only the nationality."
        Write-Host "      Run again with -BirthDate ""<d Month yyyy>"" to write that CV to $privateDir (not committed)."
    }
} finally {
    if ($server -and -not $server.HasExited) { Stop-Process -Id $server.Id -Force -ErrorAction SilentlyContinue }
}

if ($problems.Count -gt 0) {
    Write-Host ""
    $problems | ForEach-Object { Write-Host "PROBLEM: $_" }
    exit 1
}
