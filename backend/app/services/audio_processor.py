
import subprocess
import json
from pathlib import Path


SUPPORTED_FORMATS = {".mp3", ".wav", ".m4a"}


def validate_audio_file(file_path: str):
    """Check whether the uploaded audio file is valid."""

    path = Path(file_path)

    if not path.exists():
        raise FileNotFoundError("Audio file not found.")

    if path.suffix.lower() not in SUPPORTED_FORMATS:
        raise ValueError("Only MP3, WAV and M4A files are supported.")

    command = [
        "ffprobe",
        "-v", "error",
        "-show_entries", "format=duration",
        "-of", "json",
        str(path)
    ]

    result = subprocess.run(
        command,
        capture_output=True,
        text=True
    )

    if result.returncode != 0:
        raise ValueError("Invalid or corrupted audio file.")

    info = json.loads(result.stdout)
    duration = float(info["format"]["duration"])

    if duration <= 0:
        raise ValueError("Audio file has no valid duration.")

    return {
        "valid": True,
        "filename": path.name,
        "duration_seconds": duration,
        "duration_minutes": round(duration / 60, 2)
    }


def convert_audio(input_path: str, output_path: str):
    """Convert audio to mono WAV, 16 kHz."""

    source = Path(input_path)
    destination = Path(output_path)

    destination.parent.mkdir(parents=True, exist_ok=True)

    command = [
        "ffmpeg",
        "-y",
        "-i", str(source),
        "-vn",
        "-ac", "1",
        "-ar", "16000",
        "-c:a", "pcm_s16le",
        str(destination)
    ]

    result = subprocess.run(
        command,
        capture_output=True,
        text=True
    )

    if result.returncode != 0:
        raise RuntimeError("Audio conversion failed: " + result.stderr)

    return str(destination)


def split_audio(input_path: str, output_folder: str, chunk_minutes: int = 25):
    """Split audio into smaller WAV chunks."""

    source = Path(input_path)
    folder = Path(output_folder)

    folder.mkdir(parents=True, exist_ok=True)

    chunk_seconds = chunk_minutes * 60 * 1000

    command = [
        "ffmpeg",
        "-y",
        "-i", str(source),
        "-f", "segment",
        "-segment_time", str(chunk_seconds / 1000),
        "-reset_timestamps", "1",
        "-c", "copy",
        str(folder / "chunk_%03d.wav")
    ]

    result = subprocess.run(
        command,
        capture_output=True,
        text=True
    )

    if result.returncode != 0:
        raise RuntimeError("Audio splitting failed: " + result.stderr)

    return sorted(str(file) for file in folder.glob("chunk_*.wav"))
