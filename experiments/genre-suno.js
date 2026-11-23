/**
 * Count the exact pasteable text using the same UTF-16 units as HTML maxlength.
 * Budgets are Otto's editorial targets. Keep variants self-contained.
 * @param {string} label
 * @param {string} text
 * @param {number} budget
 */
export function budgetPrompt(label, text, budget) {
  const count = text.length
  if (count > budget) throw new RangeError(`${label}: ${count}/${budget} characters`)
  return {label, text, budget, count}
}

export const touhouSuno = {
  usage: 'Suno の Create にどちらか一方を貼り付けて、インスト曲を生成します。200字・1,000字は Otto の編集目安です。入力欄に表示される残り文字数に合わせて選んでください。',
  prompts: [
    budgetPrompt('短縮版', 'Instrumental bullet-hell stage loop, 158 BPM, A minor. Bright sampled trumpet leaps to a held note, then skips down. Rippling piano eighths, octave bass, crisp backbeat. E7 pulls the tune home.', 200),
    budgetPrompt('詳細版', [
      'Write an original instrumental theme for a turn-of-the-millennium Japanese bullet-hell game. Bittersweet, airborne, urgent. Straight 4/4 at 158 BPM.',
      'Eight bars, one chord per bar: F | G | Am | Am | Dm | F | E7 | Am. Give the high sampled synth trumpet a bright, piercing attack and a singing vibrato on long notes. After a sixteenth rest play A4-C5 lightly, then sing out F5 for a dotted quarter. Answer B4-D5-G5 with a new ending. Recall the hook over Dm, reach a single high C6 over F, and resolve G-sharp to A across the final bar line.',
      'Roll piano eighths beneath held brass. Add lower strings answering the lead and sparse bell accents. Keep the bass clipped on roots, fifths and octaves, snare on two and four. Open the hats in the second half; a short snare fill closes bar four. Leave half a beat of air before the loop.',
    ].join(' '), 1000),
  ],
  source: {label:'Suno 公式 · プロンプトの書き方（v6 FAQ）', url:'https://help.suno.com/en/articles/13924481'},
}
