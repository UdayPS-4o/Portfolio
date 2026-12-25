/** Mail scanners, link previews and scripts that fetch links by themselves. */
const BOT_RE =
  /(?<!cu)bot\b|bot[\/;_-]|crawl|spider|slurp|preview|scanner|headless|phantomjs|playwright|puppeteer|selenium|lighthouse|facebookexternalhit|facebookcatalog|^whatsapp|embedly|quora link|vkshare|skypeuri|outlook-?link|safelinks|barracuda|proofpoint|mimecast|symantec|forcepoint|trendmicro|urlscan|virustotal|curl|wget|python|aiohttp|httpx|axios|node-fetch|undici|^node$|go-http|okhttp|java\/|apache-httpclient|libwww|ruby|perl|postman|insomnia|monitor|uptime/i;

export function isBotUa(ua: string): boolean {
  return !ua.trim() || BOT_RE.test(ua);
}
