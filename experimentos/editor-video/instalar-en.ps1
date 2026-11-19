# editor-video · instala el set de skills en una carpeta de trabajo.
# Uso: powershell -NoProfile -ExecutionPolicy Bypass -File instalar-en.ps1 -Carpeta "D:\Usuario\Documents\Editor IA"
# Crea brutos\, referencias\, exportados\ y trabajo\, pone CLAUDE.md (si no existe) y copia las skills a
# <Carpeta>\.claude\skills\ (estas sí se actualizan). Nunca pisa CLAUDE.md ni referencias\mi-estilo.*.
param([Parameter(Mandatory = $true)][string]$Carpeta)

$ErrorActionPreference = "Stop"
try { [Console]::OutputEncoding = [Text.Encoding]::UTF8 } catch {}
$Aqui = Split-Path -Parent $MyInvocation.MyCommand.Path
$Skills = Join-Path $Aqui "skills"

New-Item -ItemType Directory -Force -Path $Carpeta | Out-Null
$Carpeta = (Resolve-Path -LiteralPath $Carpeta).Path
foreach ($c in @("brutos", "referencias", "exportados", "trabajo")) {
    New-Item -ItemType Directory -Force -Path (Join-Path $Carpeta $c) | Out-Null
}

$claude = Join-Path $Carpeta "CLAUDE.md"
if (Test-Path -LiteralPath $claude) { Write-Host "Ya existe CLAUDE.md: no se toca." }
else { Copy-Item -LiteralPath (Join-Path $Skills "editor-video\plantilla\CLAUDE.md") -Destination $claude }

$destino = Join-Path $Carpeta ".claude\skills"
New-Item -ItemType Directory -Force -Path $destino | Out-Null
foreach ($s in Get-ChildItem -LiteralPath $Skills -Directory) {
    $d = Join-Path $destino $s.Name
    if (Test-Path -LiteralPath $d) { Remove-Item -LiteralPath $d -Recurse -Force }
    Copy-Item -LiteralPath $s.FullName -Destination $d -Recurse
    Get-ChildItem -LiteralPath $d -Recurse -Directory -Filter "__pycache__" | Remove-Item -Recurse -Force
}

# rutas.json: "editor" apunta a esta carpeta de trabajo (si las herramientas ya están instaladas)
if ($env:EDITOR_VIDEO_HOME) { $Base = $env:EDITOR_VIDEO_HOME } else { $Base = Join-Path $env:USERPROFILE ".editor-video" }
$rutas = Join-Path $Base "rutas.json"
if (Test-Path -LiteralPath $rutas) {
    $datos = [ordered]@{}
    (Get-Content -LiteralPath $rutas -Raw -Encoding UTF8 | ConvertFrom-Json).PSObject.Properties | ForEach-Object { $datos[$_.Name] = $_.Value }
    $datos["editor"] = $Carpeta
    [IO.File]::WriteAllText($rutas, ($datos | ConvertTo-Json -Depth 3), (New-Object Text.UTF8Encoding $false))
}

Write-Host "OK set instalado en $Carpeta"
Write-Host "   carpetas: brutos, referencias, exportados, trabajo · skills en .claude\skills"
Write-Host "   Siguiente: abre una terminal nueva y ejecuta:  cd `"$Carpeta`"; claude"
