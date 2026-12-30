#!/bin/bash
# Poklepáním (macOS) nebo z terminálu spustí ukázku hry s vymyšleným týmem a otevře ji v prohlížeči.
cd "$(dirname "$0")" || exit 1
if ! node -e "const [a, b] = process.versions.node.split('.').map(Number); process.exit(a > 22 || (a === 22 && b >= 18) ? 0 : 1)" 2>/dev/null; then
  echo "Chybí program Node.js, nebo je starší než 22.18. Stáhni z https://nodejs.org verzi LTS, nainstaluj ji a spusť tohle znovu."
  read -r -p "Enter zavře okno."
  exit 1
fi
if [ ! -d node_modules ]; then
  echo "Poprvé stahuji, co hra potřebuje. Trvá to minutu až dvě."
  npm install || { read -r -p "Enter zavře okno."; exit 1; }
fi
echo "Spouštím hru. Prohlížeč se otevře sám, poprvé to může trvat i dvě minuty."
node scripts/local.mjs --ukazka --termin --otevrit
