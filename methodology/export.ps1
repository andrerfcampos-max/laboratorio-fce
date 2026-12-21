<#
.SYNOPSIS
  Exporta a metodologia genérica de desenvolvimento (Worktree/Fila, Workflow e Mensagem ao Desenvolvedor)
  para um novo projeto.

.EXAMPLE
  .\methodology\export.ps1 -TargetDir "C:\projetos\meu-app" -ProjectName "Meu App" -RepoUrl "https://github.com/user/meu-app.git"
#>
param(
  [Parameter(Mandatory = $true)]
  [string]$TargetDir,

  [Parameter(Mandatory = $true)]
  [string]$ProjectName,

  [string]$RepoUrl = "[PREENCHER_URL_REPOSITORIO]",
  [string]$ProdUrl = "[PREENCHER_URL_PRODUCAO]",
  [string]$SpecFile = "README.md",
  [string]$WorktreePrefix = "projeto"
)

$ErrorActionPreference = "Stop"
$SourceDir = Split-Path -Parent $MyInvocation.MyCommand.Path

if (-not (Test-Path $TargetDir)) {
  New-Item -ItemType Directory -Path $TargetDir -Force | Out-Null
}

$TargetMethodology = Join-Path $TargetDir "methodology"
$TargetScripts = Join-Path $TargetDir "scripts"

New-Item -ItemType Directory -Path $TargetMethodology -Force | Out-Null
New-Item -ItemType Directory -Path $TargetScripts -Force | Out-Null

# 1. Copia a pasta methodology/ completa
Copy-Item -Path (Join-Path $SourceDir "*") -Destination $TargetMethodology -Recurse -Force

# 2. Instala os scripts executáveis na raiz / scripts do projeto destino
Copy-Item -Path (Join-Path $SourceDir "scripts\feedback_sync.cjs") -Destination (Join-Path $TargetScripts "feedback_sync.cjs") -Force
Copy-Item -Path (Join-Path $SourceDir "scripts\task_queue.cjs") -Destination (Join-Path $TargetScripts "task_queue.cjs") -Force
Copy-Item -Path (Join-Path $SourceDir "scripts\run_automation.js") -Destination (Join-Path $TargetDir "run_automation.js") -Force

# 3. Cria workflow.json inicial se não existir
$WorkflowDest = Join-Path $TargetDir "workflow.json"
if (-not (Test-Path $WorkflowDest)) {
  Copy-Item -Path (Join-Path $SourceDir "templates\workflow.template.json") -Destination $WorkflowDest -Force
}

# 4. Gera GEMINI.md e CLAUDE.md a partir dos templates
function Render-Template([string]$TemplatePath, [string]$DestPath) {
  if (Test-Path $DestPath) {
    Write-Host "[Export] Mantendo arquivo existente: $DestPath" -ForegroundColor Yellow
    return
  }
  $content = Get-Content -Path $TemplatePath -Raw -Encoding UTF8
  $content = $content.Replace("{{PROJECT_NAME}}", $ProjectName)
  $content = $content.Replace("{{REPO_URL}}", $RepoUrl)
  $content = $content.Replace("{{PROD_URL}}", $ProdUrl)
  $content = $content.Replace("{{SPEC_FILE}}", $SpecFile)
  $content = $content.Replace("{{WORKTREE_PREFIX}}", $WorktreePrefix)
  Set-Content -Path $DestPath -Value $content -Encoding UTF8
  Write-Host "[Export] Criado: $DestPath" -ForegroundColor Green
}

Render-Template (Join-Path $SourceDir "templates\GEMINI.template.md") (Join-Path $TargetDir "GEMINI.md")
Render-Template (Join-Path $SourceDir "templates\CLAUDE.template.md") (Join-Path $TargetDir "CLAUDE.md")

Write-Host "`n✅ Metodologia exportada com sucesso para: $TargetDir" -ForegroundColor Green
Write-Host "   Próximo passo no novo projeto: rodar o SQL de methodology\supabase\dev_feedback.sql no Supabase."
