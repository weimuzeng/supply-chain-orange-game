$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath $PSScriptRoot
$runtime = Get-Command node.exe -ErrorAction SilentlyContinue
if (-not $runtime) {
    foreach ($pkg in (Get-AppxPackage 'OpenAI.CodexPrimaryRuntime*' | Sort-Object Version -Descending)) {
        $candidate = Join-Path $pkg.InstallLocation 'dependencies/node/bin/node.exe'
        if (Test-Path -LiteralPath $candidate) { $runtime = [PSCustomObject]@{ Source = $candidate }; break }
    }
}
if (-not $runtime) { throw '需要 Node.js 22 或更高版本，请先安装 Node.js。' }
$url = 'http://127.0.0.1:3000'
Write-Host "橙汁供应链训练台：$url"
Write-Host '请在浏览器打开上述地址；保持本窗口运行，按 Ctrl+C 停止服务。'
& $runtime.Source 'src/server.js'
