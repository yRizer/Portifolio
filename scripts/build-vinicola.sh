#!/usr/bin/env bash
# Gera a versão web (estática) do app da Vinícola (TCC) e coloca em public/vinicola/, para ele rodar
# dentro do celular do portfólio, como o PinhalTour (ver scripts/build-pinhaltour.sh).
#
# O app depende de uma API (Fastify + MySQL), que o GitHub Pages não tem. Ele é exportado com
# EXPO_PUBLIC_API_URL=demo: a API de demonstração do próprio app (services/demoApi.ts) responde às
# mesmas rotas no navegador, com os dados de exemplo do banco, e guarda cadastros e reservas no
# localStorage de quem abre.
#
# Uso: npm run build:app   (gera os dois apps)  ou  bash scripts/build-vinicola.sh
# Variáveis opcionais:
#   VINICOLA_REF   commit do yRizer/TccVinicola (fork do GaBr1elZ/TccVinicola), fixo para o build ser reproduzível
#   VINICOLA_SRC   pasta local do app para testar mudanças antes de subir (ignora o REF)
#   VINICOLA_BASE_URL  caminho onde o app fica publicado (padrão: /Portifolio/vinicola)
set -euo pipefail

REF="${VINICOLA_REF:-dbd4aca9489b6a0047ec459feb76ce80398df20b}"  # main + API de demonstração, câmera, "Sem câmera" e ajustes de telas
BASE_URL="${VINICOLA_BASE_URL:-/Portifolio/vinicola}"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OUT="$ROOT/public/vinicola"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

if [ -n "${VINICOLA_SRC:-}" ]; then
  echo "› Copiando app da Vinícola de $VINICOLA_SRC"
  mkdir "$TMP/app"
  (cd "$VINICOLA_SRC" && git ls-files -co --exclude-standard -z | grep -zv "^node_modules" | xargs -0 -I{} cp --parents {} "$TMP/app/")
else
  echo "› Baixando yRizer/TccVinicola@$REF"
  git -C "$TMP" init -q app
  git -C "$TMP/app" fetch -q --depth 1 https://github.com/yRizer/TccVinicola.git "$REF"
  git -C "$TMP/app" checkout -q FETCH_HEAD
fi

cd "$TMP/app"
# A API (backend/) não entra na versão web
rm -rf backend

# O app é servido num subcaminho do GitHub Pages
node -e '
  const fs = require("fs");
  const cfg = JSON.parse(fs.readFileSync("app.json", "utf8"));
  cfg.expo.experiments = { ...cfg.expo.experiments, baseUrl: process.argv[1] };
  fs.writeFileSync("app.json", JSON.stringify(cfg, null, 2));
' "$BASE_URL"

echo "› Instalando dependências"
npm ci --no-audit --no-fund --loglevel=error
# jsqr: leitor de QR Code servido junto com o app (ver abaixo)
npm install --no-save --no-audit --no-fund --loglevel=error jsqr@1.2.0

# Zonas seguras emuladas (mesmo ajuste do PinhalTour): o react-native-safe-area-context passa a
# aceitar também as variáveis CSS --safe-area-* que o portfólio define dentro do celular.
SAFE_FILES=$(grep -rl 'safe-area-inset-${side}' node_modules/react-native-safe-area-context/{src,lib} || true)
[ -n "$SAFE_FILES" ] || { echo "react-native-safe-area-context mudou: revise o ajuste de zonas seguras" >&2; exit 1; }
sed -i 's/`${getSupportedEnv()}(safe-area-inset-${side})`/`max(${getSupportedEnv()}(safe-area-inset-${side}), var(--safe-area-${side}, 0px))`/' $SAFE_FILES

# Leitor de QR Code: o expo-camera carrega o jsQR do cdn.jsdelivr.net; servimos uma cópia junto com o app.
QR_FILES=$(grep -rl "https://cdn.jsdelivr.net/npm/jsqr@1.2.0/dist/jsQR.min.js" node_modules/expo-camera/build || true)
[ -n "$QR_FILES" ] || { echo "expo-camera mudou: revise o ajuste do jsQR" >&2; exit 1; }
sed -i "s#'https://cdn.jsdelivr.net/npm/jsqr@1.2.0/dist/jsQR.min.js'#self.location.origin + '$BASE_URL/jsqr.js'#" $QR_FILES

echo "› Exportando para web (com a API de demonstração)"
CI=1 EXPO_PUBLIC_API_URL=demo npx expo export --platform web --output-dir "$TMP/web"
cp node_modules/jsqr/dist/jsQR.js "$TMP/web/jsqr.js"

rm -rf "$OUT"
mv "$TMP/web" "$OUT"
echo "› Pronto: $OUT"
