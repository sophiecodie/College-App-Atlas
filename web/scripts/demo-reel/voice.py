"""Generates the reel's narration with Kokoro (open-weights TTS, Apache-2.0) into voice/ and voiceover.json.

  python3 -m venv .venv && .venv/bin/pip install kokoro-onnx soundfile
  # model files (~350 MB, not committed): https://huggingface.co/fastrtc/kokoro-onnx -> put in scripts/demo-reel/model/
  .venv/bin/python voice.py af_heart     # other voices: am_michael, bf_emma, ...

Edit the lines in lines.json ([id, spoken text, caption or null = same as spoken]), rerun this, then rerun record.mjs.
"""
import json, sys, pathlib, soundfile as sf
HERE = pathlib.Path(__file__).parent
from kokoro_onnx import Kokoro
voice = sys.argv[1] if len(sys.argv) > 1 else "af_heart"
k = Kokoro(str(HERE / "model/kokoro-v1.0.onnx"), str(HERE / "model/voices-v1.0.bin"))
out = {}
for id_, text, cap in json.load(open(HERE / "lines.json")):
    samples, sr = k.create(text, voice=voice, speed=1.0, lang="en-us")
    sf.write(HERE / "voice" / f"vo_{id_}.wav", samples, sr)
    out[id_] = {"text": text, "caption": text if cap is None else cap, "dur": round(len(samples) / sr, 3)}
    print(id_, out[id_]["dur"])
json.dump(out, open(HERE / "voiceover.json", "w"), indent=1)
