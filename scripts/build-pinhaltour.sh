#!/usr/bin/env bash
# Gera a versão web (estática) do app PinhalTour e coloca em public/pinhaltour/,
# para ele rodar dentro do celular do portfólio direto no navegador de quem abre,
# sem Expo Snack nem servidor próprio (é só HTML + JS servido pelo GitHub Pages).
#
# Uso: npm run build:app
# Variáveis opcionais:
#   PINHALTOUR_REF   commit/branch do yRizer/PinhalTour (fixo para o build ser reproduzível;
#                    trocar de commit pode exigir atualizar scripts/pinhaltour-web.patch)
#   PINHALTOUR_SRC   pasta local do PinhalTour para testar mudanças antes de subir (ignora o REF)
#   APP_BASE_URL     caminho onde o app fica publicado (padrão: /Portifolio/pinhaltour)
set -euo pipefail

REF="${PINHALTOUR_REF:-cf6b507d4ecb978bc07d255cf1cc914d450c8577}"  # MapaIntegrado + PinhalTour#6, #7 e #8 (correções para web)
BASE_URL="${APP_BASE_URL:-/Portifolio/pinhaltour}"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OUT="$ROOT/public/pinhaltour"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

if [ -n "${PINHALTOUR_SRC:-}" ]; then
  echo "› Copiando PinhalTour de $PINHALTOUR_SRC"
  mkdir "$TMP/app"
  (cd "$PINHALTOUR_SRC" && git ls-files -co --exclude-standard -z | grep -zv "^node_modules" | xargs -0 -I{} cp --parents {} "$TMP/app/")
  git -C "$TMP/app" init -q
else
  echo "› Baixando yRizer/PinhalTour@$REF"
  git -C "$TMP" init -q app
  git -C "$TMP/app" fetch -q --depth 1 https://github.com/yRizer/PinhalTour.git "$REF"
  git -C "$TMP/app" checkout -q FETCH_HEAD
fi

cd "$TMP/app"
# Ajuste só para a versão web: layout raiz sem o SafeAreaView que o Expo Router põe por padrão
# (as correções do app em si ficam no próprio repositório do PinhalTour)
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
# Pacotes só da versão web (num único install: cada --no-save apaga o anterior):
# - mapbox-gl: o @rnmapbox/maps desenha o mapa com ele na web (versão pedida pelo @rnmapbox/maps 10)
# - jsqr: leitor de QR Code servido junto com o app (ver abaixo)
npm install --no-save --no-audit --no-fund --loglevel=error mapbox-gl@2.15.0 jsqr@1.2.0

# Zonas seguras emuladas: na web o react-native-safe-area-context lê env(safe-area-inset-*), que no
# computador é sempre 0. Fazemos ele aceitar também as variáveis CSS --safe-area-* que o portfólio
# define quando o app roda dentro do celular (no celular de verdade continua valendo o env()).
SAFE_FILES=$(grep -rl 'safe-area-inset-${side}' node_modules/react-native-safe-area-context/{src,lib} || true)
[ -n "$SAFE_FILES" ] || { echo "react-native-safe-area-context mudou: revise o ajuste de zonas seguras" >&2; exit 1; }
sed -i 's/`${getSupportedEnv()}(safe-area-inset-${side})`/`max(${getSupportedEnv()}(safe-area-inset-${side}), var(--safe-area-${side}, 0px))`/' $SAFE_FILES

# Leitor de QR Code: o expo-camera carrega o jsQR do cdn.jsdelivr.net dentro de um worker.
# Servimos uma cópia junto com o app, para não depender de servidor externo.
QR_FILES=$(grep -rl "https://cdn.jsdelivr.net/npm/jsqr@1.2.0/dist/jsQR.min.js" node_modules/expo-camera/build || true)
[ -n "$QR_FILES" ] || { echo "expo-camera mudou: revise o ajuste do jsQR" >&2; exit 1; }
sed -i "s#'https://cdn.jsdelivr.net/npm/jsqr@1.2.0/dist/jsQR.min.js'#self.location.origin + '$BASE_URL/jsqr.js'#" $QR_FILES

echo "› Exportando para web"
CI=1 npx expo export --platform web --output-dir "$TMP/web"
cp node_modules/jsqr/dist/jsQR.js "$TMP/web/jsqr.js"

rm -rf "$OUT"
mv "$TMP/web" "$OUT"
echo "› Pronto: $OUT"
