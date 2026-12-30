# Prints the PDFs of the application sets from their pages: cover letter, CV and portfolio.
#   - Builds every set under application/ (a folder with index.html, letter.html, cv.html and portfolio.html),
#     or the one set named with -Application.
#   - Starts the local server (application/serve.mjs, needs Node) on a free port and prints through headless
#     Microsoft Edge with a throwaway profile, so the owner's own browser profile is never touched.
#   - Writes the hosted PDFs to application/<set>/pdf/ under the names the set's overview page links to:
#     Kees-Leemeijer_<reference>_Cover-Letter.pdf, _CV.pdf and _Portfolio.pdf. These files are committed.
#   - Prints nothing for a set recorded in $notPrinted below: its hosted PDFs are made by another build and
#     placed in pdf/ by hand. A run of every set shows those three files with their page counts and sizes, and
#     reports a missing one. With -Application, such a set stops the script before anything is printed.
#   - Checks that the letter has 1 page and the CV 2, and that every project of the portfolio's selection is on
#     the page before it is printed. Shows each page count next to the count before the build. For a set whose
#     form is recorded in $forms below, it checks the file sizes against the form's limits.
#   - Stores the portfolio's images as JPEG at 250 ppi (pdf-images.py, needs Python with PyMuPDF). Edge keeps
#     WebP and PNG images lossless in a PDF, which made a 6-page portfolio 9 MB.
#   - With -SalaryChf it also writes the cover letter that is uploaded, with the salary line, and with -BirthDate
#     the CV that is uploaded, with the date of birth. Both go to application/<set>/private/. That folder is in
#     .gitignore: the salary and the date of birth never reach the public repository. Both need -Application and
#     a page with a place for the line (data-salary in the letter, data-born in the CV).
# Usage:  powershell -ExecutionPolicy Bypass -File application\build-pdfs.ps1 [-Application fhnw-data-engineer]
#         [-Reference FHNW] [-SalaryChf "120'000"] [-BirthDate "1 January 2000"] [-Port 8787]
#         -Reference only confirms the name the overview page links to. Without -Port it takes a free port.
param(
    [string]$Application = '',
    [string]$Reference = '',
    [string]$SalaryChf = '',
    [string]$BirthDate = '',
    [int]$Port = 0
)
$ErrorActionPreference = 'Stop'

# What each set's application form allows, as read on the form. A set without an entry has its sizes shown, not
# checked. The notes are reminders, shown when the set is built with -Application and without the matching option.
$forms = @{
    'herzog-de-meuron' = @{
        Read        = 'Herzog & de Meuron form, read 29 November 2026: three upload fields of 2 MB each (cover letter, CV, diplomas and references), no portfolio field, no more than 10 MB in total'
        LetterMaxMb = 2
        CvMaxMb     = 2
        TotalMaxMb  = 10
        TotalNote   = 'diplomas and references may add up to 2 MB'
        SalaryNote  = 'The form has no salary field, so the uploaded cover letter must state the expected annual gross salary in CHF.'
        BirthNote   = 'The practice asks for a resume with date of birth, and the hosted CV shows only the nationality.'
    }
}

# The sets whose hosted PDFs are not printed here, each with where its PDFs come from. They are placed in the
# set's pdf/ folder by hand, and printing the set's pages would replace them with another design. Such a set is
# reported, not built: its page counts and sizes are shown, not checked, also when $forms has an entry for it.
$notPrinted = @{
    'on-lightspray' = 'made by the application package build outside the repository, with a title-block header and a Swiss business letter, and placed in pdf/ by hand'
}

$repo = Split-Path $PSScriptRoot -Parent
$pages = 'index.html', 'letter.html', 'cv.html', 'portfolio.html'

if (($SalaryChf -or $BirthDate -or $Reference) -and -not $Application) {
    throw '-SalaryChf, -BirthDate and -Reference belong to one set: name it with -Application.'
}
# The CV page shows a date of birth only in this form, so any other form would print a CV without one.
if ($BirthDate -and $BirthDate -notmatch '^[0-9]{1,2} [A-Za-z]+ [0-9]{4}$') {
    throw '-BirthDate must be written as day, month name and year, for example "1 January 2000".'
}

if ($Application) {
    $sets = @($Application)
} else {
    $sets = @(Get-ChildItem -Directory $PSScriptRoot | Where-Object {
        $dir = $_.FullName
        @($pages | Where-Object { -not (Test-Path (Join-Path $dir $_)) }).Count -eq 0
    } | ForEach-Object { $_.Name })
    if ($sets.Count -eq 0) { throw "No application sets in $PSScriptRoot" }
}

function Read-Page([string]$Set, [string]$Page) {
    $path = Join-Path (Join-Path $PSScriptRoot $Set) $Page
    if (-not (Test-Path $path)) { throw "No $Page in application/$Set" }
    return [IO.File]::ReadAllText($path, [Text.Encoding]::UTF8)
}

# The file names come from the links on the set's overview page, so the PDFs land where the page points.
function Get-Reference([string]$Set) {
    $hub = Read-Page $Set 'index.html'
    $links = [regex]::Matches($hub, 'pdf/Kees-Leemeijer_([A-Za-z0-9-]+)_(Cover-Letter|CV|Portfolio)\.pdf')
    $found = @($links | ForEach-Object { $_.Groups[1].Value } | Sort-Object -Unique)
    if ($found.Count -gt 1) { throw "The overview page of $Set links PDFs under more than one reference: $($found -join ', ')." }
    if ($found.Count -eq 0) {
        if ($Reference) { return $Reference }
        throw "The overview page of $Set links no PDFs named Kees-Leemeijer_<reference>_Cover-Letter.pdf. Add the links, or give -Reference."
    }
    if ($Reference -and $Reference -ne $found[0]) {
        throw "The overview page of $Set links Kees-Leemeijer_$($found[0])_*.pdf, not Kees-Leemeijer_${Reference}_*.pdf."
    }
    foreach ($kind in 'Cover-Letter', 'CV', 'Portfolio') {
        if ($hub -notmatch "pdf/Kees-Leemeijer_$([regex]::Escape($found[0]))_$kind\.pdf") {
            throw "The overview page of $Set links no Kees-Leemeijer_$($found[0])_$kind.pdf."
        }
    }
    return $found[0]
}

# Where the PDFs of a set come from when $notPrinted records the set, and nothing otherwise. The folder decides,
# not the spelling: -Application .\on-lightspray\ names the same set, and must not print over its PDFs either.
function Get-NotPrinted([string]$Set) {
    $dir = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot $Set)).TrimEnd('\')
    foreach ($key in $notPrinted.Keys) {
        if ($dir -eq [IO.Path]::GetFullPath((Join-Path $PSScriptRoot $key))) { return $notPrinted[$key] }
    }
    return $null
}

# Everything that can stop the build is checked before anything is printed.
$plan = @()
foreach ($set in $sets) {
    foreach ($page in $pages) { Read-Page $set $page | Out-Null }
    $source = Get-NotPrinted $set
    if ($source -and $Application) {
        throw "The hosted PDFs of $set are not printed from its pages: they are $source. Nothing was printed or written, also not for -SalaryChf or -BirthDate. A run without -Application shows the three files."
    }
    if ($SalaryChf -and (Read-Page $set 'letter.html') -notmatch 'data-salary') {
        throw "The cover letter of $set has no place for a salary line (data-salary), so -SalaryChf would print it without one."
    }
    if ($BirthDate -and (Read-Page $set 'cv.html') -notmatch 'data-born') {
        throw "The CV of $set has no place for a date of birth (data-born), so -BirthDate would print it without one."
    }
    $plan += [pscustomobject]@{ Set = $set; Reference = (Get-Reference $set); NotPrinted = $source }
}

$edge = @("${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe", "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe") |
    Where-Object { Test-Path $_ } | Select-Object -First 1
if (-not $edge) { throw 'Microsoft Edge was not found.' }
if (-not (Get-Command node -ErrorAction SilentlyContinue)) { throw 'Node was not found; the local server needs it.' }

# Python with PyMuPDF, for the portfolio's images: "py -3" first, then "python".
function Find-Python {
    $saved = $ErrorActionPreference
    $ErrorActionPreference = 'Continue'
    try {
        foreach ($candidate in @(@('py', '-3'), @('python'))) {
            if (-not (Get-Command $candidate[0] -ErrorAction SilentlyContinue)) { continue }
            $probe = @($candidate | Select-Object -Skip 1) + @('-c', 'import pymupdf')
            & $candidate[0] @probe 2>$null | Out-Null
            if ($LASTEXITCODE -eq 0) { return , $candidate }
        }
        return $null
    } finally {
        $ErrorActionPreference = $saved
    }
}
$python = Find-Python

function Get-FreePort {
    $listener = New-Object System.Net.Sockets.TcpListener ([System.Net.IPAddress]::Loopback), 0
    $listener.Start()
    try { return $listener.LocalEndpoint.Port } finally { $listener.Stop() }
}
if ($Port -le 0) { $Port = Get-FreePort }
# 127.0.0.1, not localhost: the server listens on IPv4 only, and localhost can resolve to IPv6 first.
$root = "http://127.0.0.1:$Port"

function Wait-Server {
    for ($i = 0; $i -lt 50; $i++) {
        try {
            Invoke-WebRequest -Uri "$root/application/application.css" -UseBasicParsing -TimeoutSec 2 | Out-Null
            break
        } catch { Start-Sleep -Milliseconds 200 }
    }
    if ($i -ge 50) { throw "The local server did not answer at $root/" }
    # Another session's server on the same port would answer as well, with another checkout's pages.
    Start-Sleep -Milliseconds 300
    try {
        $owner = Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1
    } catch {
        $owner = $null
    }
    if ($server.HasExited -or ($owner -and $owner.OwningProcess -ne $server.Id)) {
        throw "Port $Port belongs to another server. Run again without -Port, or with a free port."
    }
}

function Get-PageCount([string]$Path) {
    if (-not (Test-Path $Path)) { return $null }
    # Edge writes page objects as plain text; "/Type /Page" without the "s" of "/Pages" is one page.
    $text = [Text.Encoding]::GetEncoding(28591).GetString([IO.File]::ReadAllBytes($Path))
    return ([regex]::Matches($text, '/Type\s*/Page(?![a-zA-Z])')).Count
}

function Invoke-Edge([string[]]$EdgeArgs, [string]$What, [string]$StdOut = '') {
    $edgeProfile = Join-Path $env:TEMP ("application-pdf-" + [Guid]::NewGuid().ToString('N'))
    $all = @('--headless=new', '--disable-gpu', '--no-first-run', '--disable-extensions',
        '--run-all-compositor-stages-before-draw', '--virtual-time-budget=20000',
        "--user-data-dir=`"$edgeProfile`"") + $EdgeArgs
    try {
        if ($StdOut) {
            $run = Start-Process -FilePath $edge -ArgumentList $all -PassThru -NoNewWindow `
                -RedirectStandardOutput $StdOut -RedirectStandardError "$StdOut.err"
        } else {
            $run = Start-Process -FilePath $edge -ArgumentList $all -PassThru -WindowStyle Hidden
        }
        if (-not $run.WaitForExit(120000)) { $run.Kill(); throw "Edge did not finish $What" }
    } finally {
        Remove-Item $edgeProfile -Recurse -Force -ErrorAction SilentlyContinue
        if ($StdOut) { Remove-Item "$StdOut.err" -Force -ErrorAction SilentlyContinue }
    }
}

function Save-Pdf([string]$Url, [string]$Out) {
    if (Test-Path $Out) { Remove-Item $Out -Force }
    Invoke-Edge @('--no-pdf-header-footer', "--print-to-pdf=`"$Out`"", "`"$Url`"") "printing $Url"
    for ($i = 0; $i -lt 25 -and -not (Test-Path $Out); $i++) { Start-Sleep -Milliseconds 200 }
    if (-not (Test-Path $Out)) { throw "Edge wrote no PDF for $Url" }
}

# The portfolio page skips a project id that project-data.js does not know, and drops the fit map when the
# overview page cannot be read, without a sign on paper. So the rendered page is read before it is printed.
function Test-Portfolio([string]$Set, [string]$Url) {
    $html = Read-Page $Set 'portfolio.html'
    $json = [regex]::Match($html, '(?s)<script type="application/json" id="sheet-selection">(.*?)</script>').Groups[1].Value
    # Assigned first: Windows PowerShell passes a JSON array on as one object, so @(ConvertFrom-Json ...) counts 1.
    $selection = ConvertFrom-Json -InputObject $json
    $expected = @($selection).Count
    $dump = Join-Path $env:TEMP ("application-dom-" + [Guid]::NewGuid().ToString('N') + '.html')
    try {
        Invoke-Edge @('--dump-dom', "`"$Url`"") "reading $Url" $dump
        # A child process of Edge can hold the file for a moment after Edge itself has exited.
        $dom = $null
        for ($i = 0; $null -eq $dom; $i++) {
            try { $dom = [IO.File]::ReadAllText($dump, [Text.Encoding]::UTF8) }
            catch { if ($i -ge 50) { throw }; Start-Sleep -Milliseconds 200 }
        }
    } finally {
        Remove-Item $dump -Force -ErrorAction SilentlyContinue
    }
    $found = [regex]::Matches($dom, '<article class="sheet"').Count
    $issues = @()
    if ($dom -notmatch 'data-sheets="ready"') { $issues += "The portfolio of $Set did not finish rendering." }
    if ($found -ne $expected) { $issues += "The portfolio of $Set shows $found of its $expected selected projects." }
    if ($html -match 'data-include=' -and $dom -notmatch 'class="fit-map"') {
        $issues += "The portfolio of $Set is missing the fit map of its overview page."
    }
    return $issues
}

function Format-Mb([long]$Bytes) { return [math]::Round($Bytes / 1MB, 2) }

$server = Start-Process -FilePath 'node' -ArgumentList @("`"$(Join-Path $PSScriptRoot 'serve.mjs')`"", $Port) `
    -WorkingDirectory $repo -PassThru -WindowStyle Hidden
$problems = @()
try {
    Wait-Server

    foreach ($item in $plan) {
        $set = $item.Set
        $name = "Kees-Leemeijer_$($item.Reference)"
        $setDir = Join-Path $PSScriptRoot $set
        $pdfDir = Join-Path $setDir 'pdf'
        $privateDir = Join-Path $setDir 'private'
        $base = "$root/application/$set"
        $form = $forms[$set]

        # A set whose PDFs are not printed is reported as it lies in pdf/, and nothing in its folder is written.
        if ($item.NotPrinted) {
            Write-Host ""
            Write-Host "== $set ($($item.Reference))"
            Write-Host "Hosted, not printed: $($item.NotPrinted)."
            $report = @()
            foreach ($doc in @(
                @{ Label = 'Cover letter'; File = "${name}_Cover-Letter.pdf" },
                @{ Label = 'CV';           File = "${name}_CV.pdf" },
                @{ Label = 'Portfolio';    File = "${name}_Portfolio.pdf" }
            )) {
                $out = Join-Path $pdfDir $doc.File
                if (-not (Test-Path $out)) {
                    $problems += "$set, $($doc.Label) is missing: $out. The set's PDFs are not printed, so the file has to be placed there by hand."
                    continue
                }
                $report += [pscustomobject]@{ Document = $doc.Label; Pages = (Get-PageCount $out); MB = (Format-Mb (Get-Item $out).Length); File = $out }
            }
            $report | Format-Table Document, Pages, MB -AutoSize | Out-String | Write-Host
            $report | ForEach-Object { Write-Host $_.File }
            continue
        }
        New-Item -ItemType Directory -Force $pdfDir | Out-Null

        Write-Host ""
        Write-Host "== $set ($($item.Reference))"
        if ($form) { Write-Host "Limits: $($form.Read)." } else { Write-Host 'No form limits recorded for this set (see $forms in build-pdfs.ps1): sizes are shown, not checked.' }

        # Upload names the form field a document goes into. The portfolio has none: it is hosted and linked.
        $documents = @(
            @{ Label = 'Cover letter'; Upload = 'letter'; Url = "$base/letter.html";            File = "${name}_Cover-Letter.pdf"; MaxKey = 'LetterMaxMb'; Pages = 1 },
            @{ Label = 'CV';           Upload = 'cv';     Url = "$base/cv.html";                File = "${name}_CV.pdf";           MaxKey = 'CvMaxMb';     Pages = 2 },
            @{ Label = 'Portfolio';    Upload = '';       Url = "$base/portfolio.html?print=1"; File = "${name}_Portfolio.pdf";    MaxKey = '';            Pages = 0 }
        )

        $report = @()
        # The size of the file that goes into each upload field: the hosted copy, unless a private copy replaces it.
        $uploadBytes = @{}
        foreach ($doc in $documents) {
            $out = Join-Path $pdfDir $doc.File
            $was = Get-PageCount $out
            if ($doc.Label -eq 'Portfolio') {
                $issues = @(Test-Portfolio $set $doc.Url)
                if ($issues.Count -gt 0) { $problems += $issues; continue }
            }
            Save-Pdf $doc.Url $out
            $pagesNow = Get-PageCount $out
            if ($doc.Label -eq 'Portfolio') {
                if ($python) {
                    $saved = $ErrorActionPreference
                    $ErrorActionPreference = 'Continue'
                    $pyArgs = @($python | Select-Object -Skip 1) + @((Join-Path $PSScriptRoot 'pdf-images.py'), $out)
                    $said = & $python[0] @pyArgs 2>&1 | ForEach-Object { "$_" }
                    $code = $LASTEXITCODE
                    $ErrorActionPreference = $saved
                    if ($code -ne 0) { $problems += "The images of $($doc.File) were not converted: $($said -join ' ')" }
                    else { Write-Host "Portfolio images: $($said -join ' ')" }
                } else {
                    $problems += "The images of $($doc.File) were not converted: no Python with PyMuPDF (py -3 -m pip install pymupdf)."
                }
            }
            $bytes = (Get-Item $out).Length
            $limit = 'hosted, not uploaded'
            if ($doc.Upload) {
                $uploadBytes[$doc.Upload] = $bytes
                if ($form) {
                    $max = $form[$doc.MaxKey]
                    $limit = "$max MB"
                    if ($bytes -gt $max * 1MB) { $problems += "$set, $($doc.Label) is $(Format-Mb $bytes) MB; the form allows $max MB." }
                } else {
                    $limit = 'not recorded'
                }
            }
            $report += [pscustomobject]@{ Document = $doc.Label; Pages = $pagesNow; Was = $was; MB = (Format-Mb $bytes); Limit = $limit; File = $out }
            if ($doc.Pages -gt 0 -and $pagesNow -ne $doc.Pages) { $problems += "$set, $($doc.Label) has $pagesNow pages; it should have $($doc.Pages)." }
        }

        if ($SalaryChf) {
            New-Item -ItemType Directory -Force $privateDir | Out-Null
            $out = Join-Path $privateDir "${name}_Cover-Letter_upload.pdf"
            Save-Pdf ("$base/letter.html?salary=" + [uri]::EscapeDataString($SalaryChf)) $out
            $pagesNow = Get-PageCount $out
            $bytes = (Get-Item $out).Length
            $uploadBytes['letter'] = $bytes
            $limit = 'not recorded'
            if ($form) {
                $limit = "$($form.LetterMaxMb) MB"
                if ($bytes -gt $form.LetterMaxMb * 1MB) { $problems += "The upload cover letter is $(Format-Mb $bytes) MB; the form allows $($form.LetterMaxMb) MB." }
            }
            $report += [pscustomobject]@{ Document = 'Cover letter, upload (with salary)'; Pages = $pagesNow; Was = $null; MB = (Format-Mb $bytes); Limit = $limit; File = $out }
            if ($pagesNow -ne 1) { $problems += "The upload cover letter has $pagesNow pages; it should have 1." }
        }

        if ($BirthDate) {
            New-Item -ItemType Directory -Force $privateDir | Out-Null
            $out = Join-Path $privateDir "${name}_CV_upload.pdf"
            Save-Pdf ("$base/cv.html?born=" + [uri]::EscapeDataString($BirthDate)) $out
            $pagesNow = Get-PageCount $out
            $bytes = (Get-Item $out).Length
            $uploadBytes['cv'] = $bytes
            $limit = 'not recorded'
            if ($form) {
                $limit = "$($form.CvMaxMb) MB"
                if ($bytes -gt $form.CvMaxMb * 1MB) { $problems += "The upload CV is $(Format-Mb $bytes) MB; the form allows $($form.CvMaxMb) MB." }
            }
            $report += [pscustomobject]@{ Document = 'CV, upload (with date of birth)'; Pages = $pagesNow; Was = $null; MB = (Format-Mb $bytes); Limit = $limit; File = $out }
            if ($pagesNow -ne 2) { $problems += "The upload CV has $pagesNow pages; it should have 2." }
        }

        $report | Format-Table Document, Pages, Was, MB, Limit -AutoSize | Out-String | Write-Host
        $report | ForEach-Object { Write-Host $_.File }
        $changed = @($report | Where-Object { $null -ne $_.Was -and $_.Was -ne $_.Pages })
        foreach ($row in $changed) { Write-Host "NOTE: $($row.Document) went from $($row.Was) to $($row.Pages) pages." }

        if ($form) {
            # Only what is uploaded counts toward the total: one letter and one CV. The portfolio is not uploaded.
            $totalBytes = $uploadBytes['letter'] + $uploadBytes['cv']
            Write-Host ""
            Write-Host "Letter and CV together: $(Format-Mb $totalBytes) MB of $($form.TotalMaxMb) MB; $($form.TotalNote)."
            if ($totalBytes -gt $form.TotalMaxMb * 1MB) { $problems += "$set, the letter and CV are $(Format-Mb $totalBytes) MB together; the form allows $($form.TotalMaxMb) MB in total." }

            if ($Application -and -not $SalaryChf -and $form.SalaryNote) {
                Write-Host ""
                Write-Host "NOTE: $($form.SalaryNote)"
                Write-Host "      Run again with -Application $set -SalaryChf ""<amount>"" to write that letter to $privateDir (not committed)."
            }
            if ($Application -and -not $BirthDate -and $form.BirthNote) {
                Write-Host ""
                Write-Host "NOTE: $($form.BirthNote)"
                Write-Host "      Run again with -Application $set -BirthDate ""<d Month yyyy>"" to write that CV to $privateDir (not committed)."
            }
        }
    }
} finally {
    if ($server -and -not $server.HasExited) { Stop-Process -Id $server.Id -Force -ErrorAction SilentlyContinue }
}

if ($problems.Count -gt 0) {
    Write-Host ""
    $problems | ForEach-Object { Write-Host "PROBLEM: $_" }
    exit 1
}
