"""Offline build step for default prompts. Requires Node 24 and gTTS."""
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
import json, subprocess, time
from gtts import gTTS

root = Path(__file__).resolve().parents[1]
dest = root / 'public/recall/te'
dest.mkdir(exist_ok=True)
inventory = json.loads(subprocess.check_output(['node', '--input-type=module','-e',
    'import {recordings} from "./src/recall/telugu.js"; console.log(JSON.stringify([...recordings]))'],cwd=root))

def generate(pair):
    text, key = pair
    file = dest / (key + '.mp3')
    if file.exists() and file.stat().st_size > 500:
        return
    if key.endswith('-use'):
        text = text.replace('. ఏ వస్తువును', ' ఏ వస్తువును')
    if key.endswith('-learn'):
        text += ' వాడతాం.'
    if key.endswith('-good'):
        text = text.replace('. తదుపరి', '. ఇప్పుడు ముందుకు వెళ్లండి.')
    for attempt in range(3):
        try:
            data = b''.join(gTTS(text, lang='te', lang_check=False,timeout=15).stream())
            if len(data)>500:
                file.write_bytes(data)
                return
        except Exception as error:
            if attempt==2: print(key,str(error))
            time.sleep(2**attempt)
with ThreadPoolExecutor(4) as pool:
    list(pool.map(generate,inventory))
print(len(list(dest.glob('*.mp3'))),len(inventory))
