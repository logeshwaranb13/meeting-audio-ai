from pathlib import Path

from app.services.audio_processor import (
    validate_audio_file,
    convert_audio,
    split_audio
)

# Original audio file
input_audio = "storage/audio/two_minute_meeting_sample (2).wav"

# Check whether the file exists
if not Path(input_audio).exists():
    print("Audio file not found!")
    print("Please copy the audio file into backend/storage/audio/")
else:
    print("\nSTEP 1: Validating audio...")

    details = validate_audio_file(input_audio)
    print(details)

    print("\nSTEP 2: Converting audio...")

    converted_audio = "storage/processed/meeting_converted.wav"
    convert_audio(input_audio, converted_audio)
    print("Audio converted successfully!")

    print("\nSTEP 3: Splitting audio...")

    chunks = split_audio(
        converted_audio,
        "storage/processed/test_chunks",
        chunk_minutes=1
    )

    print("Total audio chunks:", len(chunks))

    for chunk in chunks:
        print(chunk)

    print("\nALL TESTS COMPLETED!")