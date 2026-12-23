# Shows the ready "site" folder on this computer when Node.js is not installed. Started by START-WINDOWS.bat.
param([switch]$NoOpen)
$ErrorActionPreference = 'Stop'
$here = Split-Path -Parent $MyInvocation.MyCommand.Path
$root = [IO.Path]::GetFullPath((Join-Path $here 'site'))
if (-not (Test-Path -LiteralPath (Join-Path $root 'index.html'))) { Write-Host 'The folder "site" is missing.'; exit 1 }
$types = @{ '.html' = 'text/html; charset=utf-8'; '.css' = 'text/css; charset=utf-8'; '.js' = 'text/javascript; charset=utf-8'; '.json' = 'application/json; charset=utf-8'; '.txt' = 'text/plain; charset=utf-8'; '.xml' = 'application/xml; charset=utf-8'; '.svg' = 'image/svg+xml'; '.webp' = 'image/webp'; '.jpg' = 'image/jpeg'; '.png' = 'image/png'; '.ico' = 'image/x-icon'; '.woff2' = 'font/woff2'; '.mp4' = 'video/mp4' }

# "localhost" only: other computers cannot connect, and no administrator rights are needed.
$listener = $null; $port = 0
foreach ($p in 3000..3050) {
    $try = New-Object System.Net.HttpListener
    $try.Prefixes.Add("http://localhost:$p/")
    try { $try.Start(); $listener = $try; $port = $p; break } catch { try { $try.Close() } catch { } }
}
if ($null -eq $listener) { Write-Host 'The small web server could not start.'; exit 1 }

$url = "http://localhost:$port"
Write-Host ''
Write-Host "  The website is open at:  $url"
Write-Host ''
Write-Host '  Keep this window open while you look at it.'
Write-Host '  To stop: close this window.'
Write-Host ''
if (-not $NoOpen) { try { Start-Process $url } catch { Write-Host "  Open this address in your browser: $url" } }

# The file for an address, or $null. Never anything outside the site folder.
function Find-File([string]$path) {
    try { $full = [IO.Path]::GetFullPath((Join-Path $root ($path.TrimStart('/', '\') -replace '/', '\'))) } catch { return $null }
    if ($full.TrimEnd('\') -ne $root -and -not $full.StartsWith($root + '\', [StringComparison]::OrdinalIgnoreCase)) { return $null }
    if ([IO.Directory]::Exists($full)) { $full = Join-Path $full 'index.html' }
    if ([IO.File]::Exists($full)) { return $full }
    return $null
}

try {
    while ($listener.IsListening) {
        # wait in short steps, so that Ctrl+C works
        $wait = $listener.BeginGetContext($null, $null)
        while (-not $wait.AsyncWaitHandle.WaitOne(300)) { }
        $ctx = $listener.EndGetContext($wait)
        $res = $ctx.Response
        try {
            $path = [Uri]::UnescapeDataString($ctx.Request.Url.AbsolutePath)
            $file = Find-File $path
            if ($ctx.Request.HttpMethod -ne 'GET' -and $ctx.Request.HttpMethod -ne 'HEAD') { $res.StatusCode = 405 }
            elseif ($file -and $file.EndsWith('\index.html') -and -not $path.EndsWith('/') -and -not $path.EndsWith('.html')) { $res.Redirect($ctx.Request.Url.AbsolutePath + '/') }
            else {
                if (-not $file) { $res.StatusCode = 404; $file = Find-File '404.html' }
                if ($file) {
                    $type = $types[[IO.Path]::GetExtension($file).ToLowerInvariant()]
                    if (-not $type) { $type = 'application/octet-stream' }
                    $bytes = [IO.File]::ReadAllBytes($file)
                    $res.ContentType = $type
                    $res.AddHeader('Cache-Control', 'no-cache')
                    $res.ContentLength64 = $bytes.Length
                    if ($ctx.Request.HttpMethod -eq 'GET') { $res.OutputStream.Write($bytes, 0, $bytes.Length) }
                }
            }
        } catch { } finally { try { $res.Close() } catch { } }   # a closed browser tab must not stop the server
    }
} finally { $listener.Close() }
