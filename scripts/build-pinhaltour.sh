#!/usr/bin/env bash
# Gera a versão web (estática) do app PinhalTour e coloca em public/pinhaltour/,
# para ele rodar dentro do celular do portfólio direto no navegador de quem abre,
# sem Expo Snack nem servidor próprio (é só HTML + JS servido pelo GitHub Pages).
#
# Uso: npm run build:app
# Variáveis opcionais:
#   PINHALTOUR_REF   commit/branch do yRizer/PinhalTour (fixo para o build ser reproduzível)
#   APP_BASE_URL     caminho onde o app fica publicado (padrão: /Portifolio/pinhaltour)
set -euo pipefail

REF="${PINHALTOUR_REF:-80b227183794e5ab0d5b1942c704230d3d523af2}"
BASE_URL="${APP_BASE_URL:-/Portifolio/pinhaltour}"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OUT="$ROOT/public/pinhaltour"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

echo "› Baixando yRizer/PinhalTour@$REF"
git -C "$TMP" init -q app
git -C "$TMP/app" fetch -q --depth 1 https://github.com/yRizer/PinhalTour.git "$REF"
git -C "$TMP/app" checkout -q FETCH_HEAD

cd "$TMP/app"
# Ajustes só para a versão web (ex.: ícone animado da tela Mapa que quebra no react-native-web)
git apply "$ROOT/scripts/pinhaltour-web.patch"

# O app é servido num subcaminho do GitHub Pages
node -e '
  const fs = require("fs");
  const cfg = JSON.parse(fs.readFileSync("app.json", "utf8"));
  cfg.expo.experiments = { ...cfg.expo.experiments, baseUrl: process.argv[1] };
  fs.writeFileSync("app.json", JSON.stringify(cfg, null, 2));
' "$BASE_URL"

echo "› Instalando dependências"
npm ci --no-audit --no-fund --loglevel=error

echo "› Exportando para web"
CI=1 npx expo export --platform web --output-dir "$TMP/web"

rm -rf "$OUT"
mv "$TMP/web" "$OUT"
echo "› Pronto: $OUT"
