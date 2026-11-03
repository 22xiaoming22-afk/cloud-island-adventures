"""Build static word audio with an offline Festvox Flite cmu_us_slt executable."""
import json, re, subprocess, sys, tempfile, wave
from pathlib import Path
root = Path(__file__).resolve().parent.parent
data = root / 'src/modules/PhraseAdventure'
out = root / 'public/assets/cultivation/lantern-words-v1'
if (out.parent / 'phrase-mini-v1').exists():
    sys.exit('Mini recordings are installed; refusing to overwrite the live word index.')
out.mkdir(exist_ok=True)
read = lambda name: json.loads((data / name).read_text())
lines = []
for level in read('trailLevels.json'):
    lines.append(level['intro'])
    for q in level['questions']:
        lines.extend([q['sentence'], q['prompt'], q['clue'], *(x['label'] for x in q['choices'])])
words = sorted({w.lower().replace('’', "'") for line in lines for w in re.findall(r"[A-Za-z]+(?:['’][A-Za-z]+)*", line)} - set(read('trailWordAudio.json')))
cues = {}
with tempfile.TemporaryDirectory() as scratch:
    sample = Path(scratch) / 'sample.wav'
    for i in range(0, len(words), 24):
        name = 'words-%02d.wav' % (1 + i // 24)
        frames = 0
        with wave.open(str(out / name), 'wb') as pack:
            for word in words[i:i+24]:
                subprocess.run([sys.argv[1], '-t', word, '-o', str(sample)], check=True)
                with wave.open(str(sample), 'rb') as src:
                    rate, n = src.getframerate(), src.getnframes()
                    assert n > rate / 12 and src.getsampwidth() == 2 and src.getnchannels() == 1
                    if not frames:
                        pack.setparams((1, 2, rate, 0, 'NONE', 'not compressed'))
                    cues[word] = dict(url='/assets/cultivation/lantern-words-v1/'+name,start=frames/rate,end=(frames+n)/rate)
                    pack.writeframes(src.readframes(n))
                    gap = rate // 12
                    pack.writeframes(bytes(gap*2))
                    frames += n+gap
(data / 'trailExtraAudio.json').write_text(json.dumps(cues, indent=1)+'\n')
print('Prepared',len(cues),'supplemental words.')
