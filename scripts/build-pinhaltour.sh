#!/usr/bin/env bash
# Gera a versão web (estática) do app PinhalTour e coloca em public/pinhaltour/,
# para ele rodar dentro do celular do portfólio direto no navegador de quem abre,
# sem Expo Snack nem servidor próprio (é só HTML + JS servido pelo GitHub Pages).
#
# Uso: npm run build:app
# Variáveis opcionais:
#   PINHALTOUR_REF   commit/branch do yRizer/PinhalTour (fixo para o build ser reproduzível;
#                    trocar de commit pode exigir atualizar scripts/pinhaltour-web.patch)
#   APP_BASE_URL     caminho onde o app fica publicado (padrão: /Portifolio/pinhaltour)
set -euo pipefail

REF="${PINHALTOUR_REF:-34391b8ce35789527cc98b1a5fc2d45cdec99fa1}"  # branch MapaIntegrado (mapa com Mapbox)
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
# Ajustes só para a versão web da tela Mapa: ícone animado que quebra no react-native-web,
# localização do usuário (só existe no nativo) e clique nos marcadores do mapa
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
# na web o @rnmapbox/maps desenha o mapa com o mapbox-gl (versão pedida pelo @rnmapbox/maps 10)
npm install --no-save --no-audit --no-fund --loglevel=error mapbox-gl@2.15.0

# Zonas seguras emuladas: na web o react-native-safe-area-context lê env(safe-area-inset-*), que no
# computador é sempre 0. Fazemos ele aceitar também as variáveis CSS --safe-area-* que o portfólio
# define quando o app roda dentro do celular (no celular de verdade continua valendo o env()).
SAFE_FILES=$(grep -rl 'safe-area-inset-${side}' node_modules/react-native-safe-area-context/{src,lib} || true)
[ -n "$SAFE_FILES" ] || { echo "react-native-safe-area-context mudou: revise o ajuste de zonas seguras" >&2; exit 1; }
sed -i 's/`${getSupportedEnv()}(safe-area-inset-${side})`/`max(${getSupportedEnv()}(safe-area-inset-${side}), var(--safe-area-${side}, 0px))`/' $SAFE_FILES

echo "› Exportando para web"
CI=1 npx expo export --platform web --output-dir "$TMP/web"

rm -rf "$OUT"
mv "$TMP/web" "$OUT"
echo "› Pronto: $OUT"
