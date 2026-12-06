#!/usr/bin/env node
import { readFileSync, existsSync } from 'node:fs'
import { resolve } from 'node:path'

/**
 * Load GEMINI_API_KEY from environment or .env.local / .env.
 * @returns {string}
 */
function loadApiKey() {
  if (process.env.GEMINI_API_KEY) return process.env.GEMINI_API_KEY.trim()
  for (const name of ['.env.local', '.env']) {
    const file = resolve(process.cwd(), name)
    if (!existsSync(file)) continue
    const text = readFileSync(file, 'utf8')
    const match = text.match(/^\s*GEMINI_API_KEY\s*=\s*["']?([^"'\r\n]+)["']?/m)
    if (match) return match[1].trim()
  }
  throw new Error('GEMINI_API_KEY is not set in environment or .env.local')
}

/**
 * Extract model text from Gemini Interactions API response.
 * @param {any} data
 * @returns {string}
 */
function extractOutputText(data) {
  if (typeof data?.output_text === 'string') return data.output_text
  const items = [
    ...(Array.isArray(data?.outputs) ? data.outputs : []),
    ...(Array.isArray(data?.steps) ? data.steps.filter(s => s?.type === 'model_output') : []),
  ]
  const texts = []
  for (const item of items) {
    if (typeof item?.text === 'string') texts.push(item.text)
    if (Array.isArray(item?.content)) {
      for (const part of item.content) {
        if (typeof part?.text === 'string') texts.push(part.text)
      }
    }
  }
  return texts.join('\n').trim()
}

/**
 * Read a CLI flag value.
 * @param {string[]} args
 * @param {string} flag
 * @param {string} fallback
 * @returns {string}
 */
function flagValue(args, flag, fallback) {
  const idx = args.indexOf(flag)
  return idx >= 0 && args[idx + 1] ? args[idx + 1] : fallback
}

async function main() {
  const args = process.argv.slice(2)
  const urls = args.filter(a => a.startsWith('http://') || a.startsWith('https://'))
  const genreName = flagValue(args, '--genre', '対象ジャンル')
  const model = flagValue(args, '--model', 'gemini-3.8-flash')
  const full = args.includes('--full')
  const startOffset = flagValue(args, '--start', '0s')
  const endOffset = flagValue(args, '--end', '90s')

  if (!urls.length) {
    console.error('Usage: node scripts/analyze-youtube-genre.mjs --genre "ジャンル名" [--start 0s] [--end 90s] [--full] <youtube-url> [...]')
    process.exit(1)
  }

  const apiKey = loadApiKey()
  const prompt = [
    `あなたはプロの音楽プロデューサー兼編曲家です。以下のYouTube音源を実際に聴いて、「${genreName}」の8小節試奏サンプル（Otto向け）を精密に作るための音楽的観察レポートを簡潔かつ具体的に日本語で出力してください。`,
    '',
    '以下の7項目を、実際に聴こえた拍位置・音色・コード進行に絞って簡潔に出力してください：',
    '1. BPM・拍子・キー・ノリ（ストレートかシャッフル/レイドバックか）',
    '2. ドラム＆パーカッション（キック・スネア・ハット・小節末の抜きやフィル。不要な連打は避け、実際のパターンを記述）',
    '3. ベース（音色、ライン、キックとの絡み、オクターブや経過音）',
    '4. 和声・コード進行（代表的な4〜8小節進行と度数、テンションやセカンダリードミナント）',
    '5. 鍵盤・ギター・ストリングス等のバッキング（音色・音域・刻みと歌との掛け合い）',
    '6. リードボーカルとコーラス（単声とハモリの切り替え、歌い回しやメリスマ）',
    '7. 8小節ループで一発で聴き分けられる最重要ポイント3つ',
  ].join('\n')

  /** @type {Array<Record<string, any>>} */
  const input = [{ type: 'text', text: prompt }]
  for (const uri of urls) {
    /** @type {Record<string, any>} */
    const block = { type: 'video', uri, resolution: 'low' }
    if (!full) {
      block.processing = { type: 'static', start_offset: startOffset, end_offset: endOffset }
    }
    input.push(block)
  }

  const startedAt = Date.now()
  const res = await fetch('https://generativelanguage.googleapis.com/v1beta/interactions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': apiKey,
    },
    body: JSON.stringify({ model, input }),
  })

  const raw = await res.text()
  if (!res.ok) {
    console.error(`Gemini API error (${res.status}):`, raw)
    process.exit(1)
  }

  const data = JSON.parse(raw)
  const elapsed = ((Date.now() - startedAt) / 1000).toFixed(1)
  if (data?.usage) {
    console.error(`[gemini] ${model} ${elapsed}s | in=${data.usage.total_input_tokens ?? '?'} out=${data.usage.total_output_tokens ?? '?'} (${full ? 'full' : `${startOffset}-${endOffset}`})`)
  }
  const text = extractOutputText(data)
  if (!text) {
    console.error('No text output found in response:', JSON.stringify(data, null, 2))
    process.exit(1)
  }
  console.log(text)
}

main().catch(err => {
  console.error(err)
  process.exit(1)
})
