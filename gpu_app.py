import os
from functools import lru_cache
from pathlib import Path
import tempfile

import spaces
import gradio as gr
import numpy as np
import soundfile as sf
import torch
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from gradio.data_classes import FileData
from huggingface_hub import snapshot_download
from qwen_tts import Qwen3TTSModel


STATIC = Path(__file__).resolve().parent / "static"
MODEL_ID = "aungzaythant/Howard-0.6B"
MODEL_REVISION = "e599d7f8fd1744dba6f2eb6a3a4a35bf4009620e"
MAX_CHARACTERS = 1000
MAX_CHUNK_CHARACTERS = 160
MAX_CHUNKS = 16
SAMPLE_RATE = 24_000
VOICE_FILES = {
    "female": STATIC / "assets" / "voice-female.wav",
    "male": STATIC / "assets" / "voice-male.wav",
}

model_path = snapshot_download(
    MODEL_ID,
    revision=MODEL_REVISION,
    allow_patterns=[
        "config.json",
        "generation_config.json",
        "merges.txt",
        "model.safetensors",
        "preprocessor_config.json",
        "speech_tokenizer/*",
        "tokenizer_config.json",
        "vocab.json",
    ],
)
model = Qwen3TTSModel.from_pretrained(
    model_path,
    device_map="cuda",
    dtype=torch.bfloat16,
    attn_implementation="sdpa",
)

app = gr.Server(title="Howard 0.6B")
app.mount("/static", StaticFiles(directory=STATIC), name="static")
demo = app


@app.get("/")
async def homepage():
    return FileResponse(STATIC / "index.html")


def gpu_duration(chunks, voice):
    return min(90, 45 + sum(map(len, chunks)) // 20)


@lru_cache(maxsize=len(VOICE_FILES))
def preset_prompt(voice):
    reference, sample_rate = sf.read(VOICE_FILES[voice], dtype="float32")
    return model.create_voice_clone_prompt(
        ref_audio=(reference, sample_rate),
        x_vector_only_mode=True,
    )


@spaces.GPU(duration=gpu_duration)
def generate_on_gpu(chunks, voice):
    with torch.inference_mode():
        torch.manual_seed(42)
        return model.generate_voice_clone(
            text=chunks,
            language="Auto",
            voice_clone_prompt=preset_prompt(voice),
            non_streaming_mode=True,
            max_new_tokens=340,
            temperature=0.65,
            top_p=0.90,
            subtalker_temperature=0.15,
        )


@app.api(name="generate", concurrency_limit=1, time_limit=120)
def generate(chunks: list[str], voice: str) -> FileData:
    """Synthesize a list of text sections using a preset reference voice."""
    if not isinstance(chunks, list) or not 1 <= len(chunks) <= MAX_CHUNKS:
        raise gr.Error("Enter text to speak.")
    if any(not isinstance(chunk, str) for chunk in chunks):
        raise gr.Error("Enter valid text.")
    chunks = [chunk.strip() for chunk in chunks]
    if not all(chunks):
        raise gr.Error("Enter text in each section.")
    if sum(map(len, chunks)) > MAX_CHARACTERS:
        raise gr.Error(f"Enter {MAX_CHARACTERS} characters or fewer.")
    if any(len(chunk) > MAX_CHUNK_CHARACTERS for chunk in chunks):
        raise gr.Error(f"Split text into sections of {MAX_CHUNK_CHARACTERS} characters or fewer.")
    if any("\x00" in chunk or any(0xD800 <= ord(char) <= 0xDFFF for char in chunk) for chunk in chunks):
        raise gr.Error("Enter valid Unicode text.")
    if not isinstance(voice, str) or voice not in VOICE_FILES:
        raise gr.Error("Select one of the preset voices.")

    wavs, sample_rate = generate_on_gpu(chunks, voice)
    if sample_rate != SAMPLE_RATE or len(wavs) != len(chunks):
        raise gr.Error("Howard could not finish the audio. Please try again.")
    if any(wav.ndim != 1 or not wav.size or not np.isfinite(wav).all() for wav in wavs):
        raise gr.Error("Howard could not finish the audio. Please try again.")
    pause = np.zeros(SAMPLE_RATE // 6, dtype=np.float32)
    clips = [wavs[0]]
    for wav in wavs[1:]:
        clips.extend((pause, wav))
    audio = np.concatenate(clips)

    output_dir = Path(os.environ.get("GRADIO_TEMP_DIR") or Path(tempfile.gettempdir()) / "gradio")
    output_dir.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(dir=output_dir, suffix=".wav", delete=False) as file:
        output = Path(file.name)
    try:
        sf.write(output, audio, sample_rate, subtype="PCM_16")
    except Exception:
        output.unlink(missing_ok=True)
        raise
    return FileData(path=str(output), orig_name="howard-speech.wav", mime_type="audio/wav")


if __name__ == "__main__":
    demo.launch(server_name="0.0.0.0", ssr_mode=False)
