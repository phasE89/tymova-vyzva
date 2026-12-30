@echo off
rem Poklepanim spusti ukazku hry s vymyslenym tymem a otevre ji v prohlizeci.
chcp 65001 >nul
cd /d "%~dp0"
node -e "const [a, b] = process.versions.node.split('.').map(Number); process.exit(a > 22 || (a === 22 && b >= 18) ? 0 : 1)" >nul 2>nul
if errorlevel 1 (
  echo Chybí program Node.js, nebo je starší než 22.18. Otevírám stránku: stáhni verzi LTS, nainstaluj ji a spusť tohle znovu.
  start "" https://nodejs.org
  pause
  exit /b 1
)
if not exist node_modules (
  echo Poprvé stahuji, co hra potřebuje. Trvá to minutu až dvě.
  call npm install
  if errorlevel 1 (
    pause
    exit /b 1
  )
)
if not exist node_modules\.bin\next.cmd (
  echo Hru tu připravoval jiný systém. Stahuji její části znovu pro Windows, trvá to minutu až dvě.
  call npm ci
  if errorlevel 1 (
    pause
    exit /b 1
  )
)
echo Spouštím hru. Prohlížeč se otevře sám, poprvé to může trvat i dvě minuty.
node scripts/local.mjs --ukazka --termin --otevrit
pause
