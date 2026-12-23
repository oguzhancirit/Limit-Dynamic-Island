#!/usr/bin/env bash
# Claude Code durum satırı betiği: Claude Code'un stdin'e verdiği JSON'u
# ~/.claude/limit-island/usage.json dosyasına yazar. Limit Dynamic Island bu
# dosyadaki rate_limits alanını okur (5 saatlik ve haftalık kullanım yüzdesi).
# Dosya yalnızca bu Mac'te kalır; hiçbir yere gönderilmez.
DIR="$HOME/.claude/limit-island"
mkdir -p "$DIR"
TMP="$(mktemp "$DIR/.usage.XXXXXX")"
cat > "$TMP"
mv -f "$TMP" "$DIR/usage.json"
# Durum satırında bir şey göstermek istemiyoruz; boş çıktı yeterli.
