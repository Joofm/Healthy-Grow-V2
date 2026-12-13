#Requires -Version 5.1
$ErrorActionPreference = "Stop"

# Move to project root (parent of setup\) regardless of where this script is called from
Set-Location (Split-Path -Parent $PSScriptRoot)

Write-Host "==========================================================" -ForegroundColor Green
Write-Host "  Healthy Growth - Automated Windows Setup (PowerShell)   " -ForegroundColor Green
Write-Host "==========================================================" -ForegroundColor Green

# Resolve Python executable (prefer active venv, then local .venv, then py -3, then python)
if ($env:VIRTUAL_ENV -and (Test-Path (Join-Path $env:VIRTUAL_ENV "Scripts\python.exe"))) {
    $PythonExe = Join-Path $env:VIRTUAL_ENV "Scripts\python.exe"
    $PythonArgsPrefix = @()
} elseif (Test-Path ".\.venv\Scripts\python.exe") {
    $PythonExe = ".\.venv\Scripts\python.exe"
    $PythonArgsPrefix = @()
} elseif (Get-Command py -ErrorAction SilentlyContinue) {
    $PythonExe = "py"
    $PythonArgsPrefix = @("-3")
} elseif (Get-Command python -ErrorAction SilentlyContinue) {
    $PythonExe = "python"
    $PythonArgsPrefix = @()
} else {
    throw "Python 3 was not found. Please install Python 3 first."
}

Write-Host "[1/3] Installing Python dependencies from requirements.txt..." -ForegroundColor Cyan
& $PythonExe @PythonArgsPrefix -m pip install -r requirements.txt

Write-Host "[2/3] Verifying trained ML models (PictoBlox Pose + Face Expression CNN)..." -ForegroundColor Cyan
if (-not (Test-Path ".\models\model.weights.bin")) {
    throw "Missing models\model.weights.bin! Please ensure the PictoBlox exported weights are in .\models\."
}
if (-not (Test-Path ".\models\face_expression\facial_expression_model_weights.h5")) {
    throw "Missing models\face_expression\facial_expression_model_weights.h5!"
}

Write-Host "[3/3] Running automated test suite..." -ForegroundColor Cyan
& $PythonExe @PythonArgsPrefix .\test\automatic_test.py

Write-Host "`nSetup complete! Start the app with:" -ForegroundColor Green
Write-Host "  py run_app.py   (or double-click Buka_Healthy_Growth_App.bat)" -ForegroundColor White
