import test from 'node:test'
import assert from 'node:assert/strict'
import { lyricMorae, loadUtauSamples, renderVoicevox, voicevoxChoices } from '../dist/studio-loop-singing.js'

test('mixed kana and digraphs are assigned as morae', () => {
  assert.deepEqual(lyricMorae('キョウ、 しゃらら'), ['きょ','う','しゃ','ら','ら'])
  assert.throws(() => lyricMorae('歌'), /ひらがな/)
})

test('VOICEVOX uses separate query and decoder styles and preserves rests', async t => {
  const calls = []
  t.mock.method(globalThis,'fetch',async (url,options)=>{
    calls.push([url,options])
    if (url.endsWith('/singers')) return Response.json([
      {speaker_uuid:'a',name:'歌い手A',styles:[{id:10,type:'sing',name:'歌唱'},{id:11,type:'frame_decode',name:'通常'}]},
      {speaker_uuid:'b',name:'歌い手B',styles:[{id:12,type:'frame_decode',name:'元気'}]},
    ])
    if (url.endsWith('/engine_manifest')) return Response.json({frame_rate:100})
    if (url.includes('sing_frame_audio_query')) return Response.json({f0:[1]})
    return new Response(new Uint8Array([1]))
  })
  const choices = await voicevoxChoices(new AbortController().signal)
  assert.deepEqual(choices.map(singer=>[singer.name,singer.styles.map(style=>style.id)]),[['歌い手A',[11]],['歌い手B',[12]]])
  calls.length = 0
  const result = await renderVoicevox([{pitch:64,lyric:'ら',start:.5,end:1}],2,new AbortController().signal,12)
  assert.equal(result.offset,.12)
  assert.match(calls[2][0],/speaker=10$/)
  assert.deepEqual(JSON.parse(calls[2][1].body).notes,[
    {key:null,lyric:'',frame_length:12}, {key:null,lyric:'',frame_length:50},
    {key:64,lyric:'ら',frame_length:50}, {key:null,lyric:'',frame_length:112},
  ])
  assert.match(calls[3][0],/speaker=12$/)
})

test('UTAU loads matching CV aliases and respects sample bounds', async () => {
  const ctx = {decodeAudioData:async()=>({duration:1})}
  const files = [new File(['la.wav=ラ,100,0,-500,0,0'],'oto.ini'),new File(['wav'],'la.wav')]
  await assert.rejects(loadUtauSamples(ctx,[],['ら']),/先に.*フォルダ/)
  await assert.rejects(loadUtauSamples(ctx,files.slice(1),['ら']),/oto.ini がありません/)
  const samples = await loadUtauSamples(ctx,files,['ら'])
  assert.equal(samples.get('ら').start,.1)
  assert.equal(samples.get('ら').end,.6)
  await assert.rejects(loadUtauSamples(ctx,files,['り']),/り/)
})
