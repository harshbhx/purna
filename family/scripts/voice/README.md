# Purna's voice

A round can be heard as well as read. Every line it can say, in every language, is a small recording in [`web/public/voice`](../../web/public/voice), made on this computer by [Kokoro](https://github.com/hexgrad/kokoro), an open model (Apache 2.0). Kokoro doesn't speak Gujarati, so that voice is [Indic-TTS](https://github.com/AI4Bharat/Indic-TTS) by AI4Bharat, open as well (MIT). Nothing is sent anywhere, when they're recorded or when they're played.

## When a word changes

`web/src/lib/spoken.ts` lists what can be said. A recording is named after its own words, so a line that changes can never be read out the old way: until it's recorded again it stays silent, and `web-test/voice.test.ts` fails and names it.

```sh
cd family
KOKORO_DIR=~/kokoro npm run voice             # records what's missing, takes away what nothing says any more
KOKORO_DIR=~/kokoro npm run voice -- --all    # everything again
```

`KOKORO_DIR` holds two files from [kokoro-onnx's releases](https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0), `kokoro-v1.0.onnx` and `voices-v1.0.bin`. It also needs `pip install kokoro-onnx numpy` and ffmpeg. 550 lines take about half an hour on two processor cores.

For Gujarati, `INDIC_DIR` holds the two folders, `fastpitch` and `hifigan`, from [`gu.zip`](https://github.com/AI4Bharat/Indic-TTS/releases/tag/v1-checkpoints-release) (1.5 GB). It needs `pip install torch numpy` and none of the training code: `indic.py` is all of it. Its 135 lines take four minutes.

## Listening to it

```sh
python3 scripts/voice/listen.py
```

A speech recogniser (Whisper, through `pip install faster-whisper`) writes down what it hears, and the script prints the lines where that's far from what was meant. It's a check for a machine's mistakes, like a word swallowed at the start. Whether the voice is kind, clear and right in Hindi or Gujarati takes a person who speaks it, and nobody has done that yet.

Whisper hardly knows Gujarati, so there it's Meta's Omnilingual ASR through `pip install sherpa-onnx`: `EAR_DIR` holds the two files of [its small model](https://github.com/k2-fsa/sherpa-onnx/releases/tag/asr-models) (`sherpa-onnx-omnilingual-asr-1600-languages-300M-ctc-int8`). It isn't told the language, so it writes some of what it hears in other letters, and the comparison goes by sound.

## The rules

- **It says what to do, and what was found. Never where to look.** Words like "a bell rings from the left" stay on the screen: said out loud they'd be a stronger hint than the bell, and the record of a round counts bells.
- **It stops for the bell,** so the bell is heard on its own.
- **It doesn't start by itself.** The first words come after someone presses a button.
- **It's a little slow** (0.9 of the usual speed), with a real pause between two sentences.
