#!/usr/bin/env bash
set -euo pipefail

readonly urls=(
  # Advertising
  "https://raw.githubusercontent.com/craiu/mobiletrackers/master/list.txt ads/craiu/mobiletrackers.fork.txt"
  "https://s3.amazonaws.com/lists.disconnect.me/simple_ad.txt ads/disconnectme/simple-ad.fork.txt"
  "https://v.firebog.net/hosts/AdguardDNS.txt ads/firebog/AdguardDNS.fork.txt"
  "https://v.firebog.net/hosts/Admiral.txt ads/firebog/Admiral.fork.txt"
  "https://v.firebog.net/hosts/Easylist.txt ads/firebog/Easylist.fork.txt"
  "https://v.firebog.net/hosts/Prigent-Ads.txt ads/firebog/Prigent-Ads.fork.txt"
  "https://raw.githubusercontent.com/hagezi/dns-blocklists/main/wildcard/popupads-onlydomains.txt ads/hagezi/popupads.fork.txt"
  "https://raw.githubusercontent.com/Perflyst/PiHoleBlocklist/master/SmartTV.txt ads/MajkiIT/SmartTV-ads.fork.txt"
  "https://raw.githubusercontent.com/r-a-y/mobile-hosts/master/AdguardMobileAds.txt ads/r-a-y/AdguardMobileAds.fork.txt"
  "https://raw.githubusercontent.com/ShadowWhisperer/BlockLists/master/Lists/Ads ads/ShadowWhisperer/Ads.fork.txt"
  "https://pgl.yoyo.org/adservers/serverlist.php?hostformat=hosts&mimetype=plaintext&useip=0.0.0.0 ads/yoyo/ads-trackers-etc.fork.txt"

  # AI
  "https://raw.githubusercontent.com/ShadowWhisperer/BlockLists/master/Lists/AI ai/ShadowWhisperer/ai.fork.txt"

  # Cryptocurrency services
  "https://raw.githubusercontent.com/ShadowWhisperer/BlockLists/master/Lists/Cryptocurrency crypto/services/ShadowWhisperer/cryptocurrency.fork.txt"

  # Dating services
  "https://raw.githubusercontent.com/ShadowWhisperer/BlockLists/master/Lists/Dating dating-services/ShadowWhisperer/dating.fork.txt"

  # DNS bypass
  "https://raw.githubusercontent.com/hagezi/dns-blocklists/main/wildcard/doh-onlydomains.txt dns-bypass/hagezi/doh.fork.txt"
  "https://raw.githubusercontent.com/hagezi/dns-blocklists/main/wildcard/doh-vpn-proxy-bypass-onlydomains.txt dns-bypass/hagezi/doh-vpn-proxy-bypass.fork.txt"

  # Extensions
  "https://raw.githubusercontent.com/hagezi/dns-blocklists-legacy/main/hosts/pro.txt extensions/hagezi/pro.fork.txt"
  "https://big.oisd.nl/domainswild2 extensions/oisd/big.fork.txt"
  "https://raw.githubusercontent.com/r-a-y/mobile-hosts/master/AdguardMobileSpyware.txt extensions/r-a-y/AdguardMobileSpyware.fork.txt"

  # Fake news
  "https://raw.githubusercontent.com/StevenBlack/hosts/master/alternates/fakenews-only/hosts fakenews/StevenBlack/hosts.fork.txt"

  # Gambling
  "https://raw.githubusercontent.com/hagezi/dns-blocklists/main/wildcard/gambling-onlydomains.txt gambling/hagezi/gambling-onlydomains.fork.txt"
  "https://raw.githubusercontent.com/StevenBlack/hosts/master/alternates/gambling-only/hosts gambling/StevenBlack/hosts.fork.txt"

  # Malicious
  "https://raw.githubusercontent.com/AssoEchap/stalkerware-indicators/master/generated/hosts malicious/AssoEchap/stalkerware-indicators.fork.txt"
  "https://raw.githubusercontent.com/DandelionSprout/adfilt/master/Alternate%20versions%20Anti-Malware%20List/AntiMalwareHosts.txt malicious/DandelionSprout-AntiMalwareHosts.fork.txt"
  "https://raw.githubusercontent.com/DNSBunker/CTI/main/domains.txt malicious/DNSBunker/cti.fork.txt"
  "https://raw.githubusercontent.com/hagezi/dns-blocklists/main/wildcard/tif-onlydomains.txt malicious/hagezi/tif.fork.txt"
  "https://malware-filter.gitlab.io/malware-filter/urlhaus-filter-hosts-online.txt malicious/malware-filter/urlhaus-filter-hosts-online.fork.txt"
  "https://raw.githubusercontent.com/RPiList/specials/master/Blocklisten/malware malicious/RPiList/Malware.fork.txt"
  "https://raw.githubusercontent.com/ShadowWhisperer/BlockLists/master/Lists/Malware malicious/ShadowWhisperer/malware.fork.txt"

  # Other
  "https://raw.githubusercontent.com/StevenBlack/hosts/master/hosts other/StevenBlack/hosts.fork.txt"

  # Phishing
  "https://raw.githubusercontent.com/phishdestroy/destroylist/main/dns/content_active.txt phishing/PhishDestroy/content-active.fork.txt"
  "https://phishing.army/download/phishing_army_blocklist_extended.txt phishing/phishing.army/blocklist-extended.fork.txt"
  "https://raw.githubusercontent.com/RPiList/specials/master/Blocklisten/Phishing-Angriffe phishing/RPiList/Phishing-Angriffe.fork.txt"

  # Piracy
  "https://raw.githubusercontent.com/hagezi/dns-blocklists/main/wildcard/anti.piracy-onlydomains.txt piracy/hagezi/anti-piracy.fork.txt"

  # Polish filters
  "https://hole.cert.pl/domains/v2/domains.txt other/polish-blocklists/cert.pl/domains-hosts.fork.txt"
  "https://raw.githubusercontent.com/MajkiIT/polish-ads-filter/master/polish-pihole-filters/hostfile.txt other/polish-blocklists/MajkiIT/hostfile.fork.txt"
  "https://raw.githubusercontent.com/PolishFiltersTeam/KADhosts/master/KADhosts.txt other/polish-blocklists/PolishFiltersTeam/KADhosts.fork.txt"

  # Porn
  "https://raw.githubusercontent.com/hagezi/dns-blocklists/main/wildcard/nsfw-onlydomains.txt porn/hagezi/nsfw-onlydomains.fork.txt"
  "https://nsfw.oisd.nl/domainswild2 porn/oisd/nsfw.fork.txt"
  "https://raw.githubusercontent.com/ShadowWhisperer/BlockLists/master/Lists/Adult porn/ShadowWhisperer/adult.fork.txt"
  "https://raw.githubusercontent.com/StevenBlack/hosts/master/alternates/porn-only/hosts porn/StevenBlack/porn.fork.txt"

  # Remote access
  "https://raw.githubusercontent.com/ShadowWhisperer/BlockLists/master/Lists/Remote remote-access/ShadowWhisperer/remote.fork.txt"

  # Scam
  "https://raw.githubusercontent.com/durablenapkin/scamblocklist/master/hosts.txt scam/durablenapkin/scamblocklist.fork.txt"
  "https://raw.githubusercontent.com/hagezi/dns-blocklists/main/wildcard/fake-onlydomains.txt scam/hagezi/fake.fork.txt"
  "https://data.gov.tw/api/v2/rest/dataset/176455 scam/taiwan-165/suspended-domains.fork.txt"

  # Social
  "https://raw.githubusercontent.com/hagezi/dns-blocklists/main/wildcard/social-onlydomains.txt social/hagezi/social.fork.txt"

  # Suspicious
  "https://v.firebog.net/hosts/static/w3kbl.txt suspicious/firebog/w3kbl.fork.txt"

  # Tracking and telemetry
  "https://raw.githubusercontent.com/0Zinc/easylists-for-pihole/master/easyprivacy.txt tracking-and-telemetry/0Zinc/easyprivacy.fork.txt"
  "https://hostfiles.frogeye.fr/firstparty-trackers-hosts.txt tracking-and-telemetry/frogeye/firstparty-trackers-hosts.txt"
  "https://raw.githubusercontent.com/hagezi/dns-blocklists/main/wildcard/native.apple-onlydomains.txt tracking-and-telemetry/native/hagezi/apple.fork.txt"
  "https://raw.githubusercontent.com/hagezi/dns-blocklists/main/wildcard/native.huawei-onlydomains.txt tracking-and-telemetry/native/hagezi/huawei.fork.txt"
  "https://raw.githubusercontent.com/hagezi/dns-blocklists/main/wildcard/native.lgwebos-onlydomains.txt tracking-and-telemetry/native/hagezi/lgwebos.fork.txt"
  "https://raw.githubusercontent.com/hagezi/dns-blocklists/main/wildcard/native.oppo-realme-onlydomains.txt tracking-and-telemetry/native/hagezi/oppo-realme.fork.txt"
  "https://raw.githubusercontent.com/hagezi/dns-blocklists/main/wildcard/native.roku-onlydomains.txt tracking-and-telemetry/native/hagezi/roku.fork.txt"
  "https://raw.githubusercontent.com/hagezi/dns-blocklists/main/wildcard/native.samsung-onlydomains.txt tracking-and-telemetry/native/hagezi/samsung.fork.txt"
  "https://raw.githubusercontent.com/hagezi/dns-blocklists/main/wildcard/native.tiktok-onlydomains.txt tracking-and-telemetry/native/hagezi/tiktok.fork.txt"
  "https://raw.githubusercontent.com/hagezi/dns-blocklists/main/wildcard/native.vivo-onlydomains.txt tracking-and-telemetry/native/hagezi/vivo.fork.txt"
  "https://raw.githubusercontent.com/hagezi/dns-blocklists/main/wildcard/native.winoffice-onlydomains.txt tracking-and-telemetry/native/hagezi/winoffice.fork.txt"
  "https://raw.githubusercontent.com/hagezi/dns-blocklists/main/wildcard/native.xiaomi-onlydomains.txt tracking-and-telemetry/native/hagezi/xiaomi.fork.txt"
  "https://raw.githubusercontent.com/neodevpro/neodevhost/master/host tracking-and-telemetry/neodevpro/host.fork.txt"
  "https://gitlab.com/quidsup/notrack-blocklists/-/raw/master/trackers.hosts tracking-and-telemetry/quidsup/trackers-hosts.fork.txt"

  # URL shorteners
  "https://raw.githubusercontent.com/hagezi/dns-blocklists/main/wildcard/urlshortener-onlydomains.txt url-shorteners/hagezi/url-shorteners.fork.txt"

  # Paranoid
  "https://raw.githubusercontent.com/hagezi/dns-blocklists-legacy/main/hosts/ultimate.txt paranoid/hagezi/ultimate.fork.txt"
  "https://raw.githubusercontent.com/ShadowWhisperer/BlockLists/master/Lists/Tracking paranoid/ShadowWhisperer/tracking.fork.txt"
)

readonly REQUIRED_COMMANDS=("curl" "node")
readonly BASE_OUTPUT_DIR="blocklists/templates"
readonly MAX_JOBS=4
readonly CURL_TIMEOUT=32
readonly TAIWAN_165_CSV_TIMEOUT=120
readonly TAIWAN_165_PARSER="scripts/pipeline/taiwan165.js"
readonly CURL_RETRY=2
readonly CURL_RETRY_DELAY=3
readonly MIN_SUCCESS_PERCENT=75
readonly SHRINK_CHECK_MIN_ENTRIES=1000
readonly ACCEPT_SHRUNK_LISTS="${ACCEPT_SHRUNK_LISTS:-false}"
readonly ENTRY_REGEX='^[[:space:]]*([0-9a-fA-F.:]+[[:space:]]+|\|\||\*\.)?[A-Za-z0-9_-]+(\.[A-Za-z0-9_-]+)+\.?([[:space:]^#]|$)'

check_dependencies() {
  local missing_deps=()

  for cmd in "${REQUIRED_COMMANDS[@]}"; do
    if ! command -v "$cmd" >/dev/null 2>&1; then
      missing_deps+=("$cmd")
    fi
  done

  if [[ ${#missing_deps[@]} -gt 0 ]]; then
    echo "Missing required dependencies: ${missing_deps[*]}" >&2
    exit 1
  fi
}

format_size() {
  awk -v bytes="$1" 'BEGIN {
    if (bytes >= 1048576) printf "%.2f MB", bytes/1048576
    else if (bytes >= 1024) printf "%.2f KB", bytes/1024
    else printf "%d B", bytes
  }'
}

count_entries() {
  if [[ -f "$1" ]]; then
    LC_ALL=C grep -cE "$ENTRY_REGEX" "$1" || true
  else
    echo 0
  fi
}

fetch_url() {
  local -r url="$1"
  local -r output_path="$2"
  local -r timeout="${3:-$CURL_TIMEOUT}"

  curl \
    --fail \
    --silent \
    --show-error \
    --location \
    --user-agent "$user_agent" \
    --retry "$CURL_RETRY" \
    --retry-delay "$CURL_RETRY_DELAY" \
    --max-time "$timeout" \
    --output "$output_path" \
    "$url"
}

# The CSV URL changes with each release and old ones keep serving stale data, so it is read from the API every time
fetch_taiwan_165() {
  local -r metadata_url="$1"
  local -r output_path="$2"
  local -r metadata_path="${output_path}.json"
  local -r csv_path="${output_path}.csv"
  local csv_url
  local status=0

  {
    fetch_url "$metadata_url" "$metadata_path" &&
      csv_url=$(node "$TAIWAN_165_PARSER" url "$metadata_path") &&
      fetch_url "$csv_url" "$csv_path" "$TAIWAN_165_CSV_TIMEOUT" &&
      node "$TAIWAN_165_PARSER" domains "$csv_path" > "$output_path"
  } || status=$?

  rm -f "$metadata_path" "$csv_path"
  return "$status"
}

download_file() {
  local -r entry="$1"
  local -r download_url="${entry%% *}"
  local -r full_path="${BASE_OUTPUT_DIR}/${entry#* }"
  local -r temp_path="${full_path}.tmp"
  local file_size
  local old_entries
  local new_entries
  local error_msg=""
  local fetcher="fetch_url"

  [[ "$full_path" == */scam/taiwan-165/* ]] && fetcher="fetch_taiwan_165"
  mkdir -p "${full_path%/*}"

  # Download next to the target, so a failed or broken response keeps the previous copy
  if ! error_msg=$("$fetcher" "$download_url" "$temp_path" 2>&1); then
    error_msg="${error_msg##*$'\n'}"
  elif grep -m 1 -E '[^[:space:]]' "$temp_path" | grep -qE '^[[:space:]]*<'; then
    error_msg="Received an HTML page instead of a list"
  else
    old_entries=$(count_entries "$full_path")
    new_entries=$(count_entries "$temp_path")

    if [[ "$new_entries" -eq 0 ]]; then
      error_msg="The list has no domain entries"
    elif [[ "$ACCEPT_SHRUNK_LISTS" != "true" && "$old_entries" -ge "$SHRINK_CHECK_MIN_ENTRIES" && $((new_entries * 2)) -lt "$old_entries" ]]; then
      error_msg="The list shrank from $old_entries to $new_entries entries, run the workflow with accept_shrunk to accept it"
    else
      file_size=$(wc -c < "$temp_path")
      mv -f "$temp_path" "$full_path"
      echo "SUCCESS|$download_url|$(format_size "$file_size")|$file_size"
      return
    fi
  fi

  rm -f "$temp_path"
  echo "FAILED|$download_url|$error_msg"
}

process_result() {
  local -r result="$1"
  local status
  local url
  local info

  IFS='|' read -r status url info _ <<< "$result"

  if [[ "$status" == "SUCCESS" ]]; then
    echo "✔️ $url [$info]"
  elif [[ "$status" == "FAILED" ]]; then
    echo "❌ $url - $info"
    if [[ "${GITHUB_ACTIONS:-}" == "true" ]]; then
      echo "::warning title=Download failed::$url - $info"
    fi
  fi
}

calculate_statistics() {
  local -r temp_file="$1"
  local success_count=0
  local total_bytes=0
  local status
  local url
  local info
  local size_bytes

  while IFS='|' read -r status url info size_bytes; do
    if [[ "$status" == "SUCCESS" ]]; then
      ((success_count++))
      [[ -n "${size_bytes:-}" ]] && total_bytes=$((total_bytes + size_bytes))
    fi
  done < "$temp_file"

  echo "$success_count|$total_bytes"
}

cleanup() {
  [[ -n "${TEMP_RESULTS:-}" ]] && rm -f "$TEMP_RESULTS"
}

main() {
  check_dependencies

  if [[ ! -d "$BASE_OUTPUT_DIR" ]]; then
    mkdir -p "$BASE_OUTPUT_DIR"
  fi

  if [[ ! -f "./package.json" ]]; then
    echo "package.json not found." >&2
    exit 1
  fi

  local version
  local stats
  local success_count
  local total_bytes
  local total_size

  version=$(node -p "require('./package.json').version")
  readonly user_agent="Mozilla/5.0 (compatible; SefinekBlocklists/${version}; +https://blocklist.sefinek.net)"

  TEMP_RESULTS=$(mktemp)
  readonly TEMP_RESULTS

  trap cleanup EXIT INT TERM

  echo "Starting to download ${#urls[@]} files..."

  for entry in "${urls[@]}"; do
    while [[ $(jobs -r -p | wc -l) -ge $MAX_JOBS ]]; do
      wait -n 2>/dev/null
    done

    {
      result=$(download_file "$entry")
      echo "$result" >> "$TEMP_RESULTS"
      process_result "$result"
    } &
  done

  wait

  stats=$(calculate_statistics "$TEMP_RESULTS")
  IFS='|' read -r success_count total_bytes <<< "$stats"
  total_size=$(format_size "$total_bytes")

  echo "Downloaded: $success_count/${#urls[@]} | Size: $total_size"

  if [[ $((success_count * 100)) -lt $((${#urls[@]} * MIN_SUCCESS_PERCENT)) ]]; then
    echo "Fewer than ${MIN_SUCCESS_PERCENT}% of the lists were downloaded, aborting." >&2
    exit 1
  fi
}

main "$@"
