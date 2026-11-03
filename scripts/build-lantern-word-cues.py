"""Derive word playback cues from shipped narration. Offline authoring only.
Requires pocketsphinx 5.0.4. Reads original mono WAVs; emits metadata, not new voices."""
import json,re,wave,audioop
from pathlib import Path
from pocketsphinx import Decoder
root=Path(__file__).resolve().parents[1]
base=root/'src/modules/PhraseAdventure'
rows=json.loads((base/'trailLevels.json').read_text())
words=lambda s:re.findall("[a-z]+(?:'[a-z]+)?",s.lower().replace('’',"'"))
needed=set(w for l in rows for q in l['questions'] for w in words(q['sentence']))
entries=list(json.loads((root/'public/assets/cultivation/speech-mini-v1/manifest.json').read_text())['entries'].values())
chosen=set()
for w in needed:
 matches=[e for e in entries if w in words(e['text']) and len(words(e['text']))<=18]
 matches.sort(key=lambda e:(len(words(e['text'])),-e['seconds']))
 chosen.update(e['url'] for e in matches[:5])
cues={};scores={};d=Decoder(samprate=16000,loglevel='FATAL')
for e in entries:
 if e['url'] not in chosen:continue
 tokens=words(e['text'])
 if any(not d.lookup_word(t) for t in tokens):continue
 with wave.open(str(root/'public'/e['url'].lstrip('/'))) as f:
  hz=f.getframerate();n=f.getnframes();raw=f.readframes(n)
 mono=audioop.ratecv(raw,2,1,hz,16000,None)[0]
 try:
  d.set_align_text(' '.join(tokens));d.start_utt();d.process_raw(mono,False,True);d.end_utt()
  seg=[(re.sub(r'\(\d+\)$','',x.word),x.start_frame/100,(x.end_frame+1)/100) for x in d.seg() if x.word not in ('<sil>','<s>','</s>','[SPEECH]')]
 except (RuntimeError,TypeError):continue
 if [x[0] for x in seg]!=tokens:continue
 for i,(w,a,b) in enumerate(seg):
  if w not in needed or b-a<.07:continue
  # A whole-word recording is preferred, followed by a clear, stressed
  # occurrence at a phrase boundary. Never add padding across another word.
  score=(len(tokens)==1, min(b-a,.8), i==len(seg)-1,-len(tokens))
  if w in scores and scores[w]>=score:continue
  scores[w]=score
  left=max(seg[i-1][2] if i else 0,a-.035)
  right=min(seg[i+1][1] if i+1<len(seg) else n/hz,b+.045)
  cues[w]={'url':e['url'],'start':round(left,3),'end':round(min(right,n/hz),3),'source':e['text']}
if needed-cues.keys():raise SystemExit('Missing cues: '+str(sorted(needed-cues.keys())))
(base/'trailWordAudio.json').write_text(json.dumps(cues,sort_keys=True,indent=2)+'\n')
print(f'{len(cues)} distinct words indexed; {len(chosen)} candidate recordings.')
