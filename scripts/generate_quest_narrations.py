"""Generate natural, warm, kid-friendly Indonesian audio narrations for all 8 WILDEX Quest species.
Engine: Gemini 3.8 Flash TTS (gemini-3.8-flash-tts) via official google-genai SDK.
Voice: id-id-storyteller-1 (Young adult Indonesian female storyteller).
Saves directly to frontend/assets/audio/narration/<animal_id>.mp3.
"""
import base64
import os
from pathlib import Path
from google import genai

BASE = Path(__file__).resolve().parent.parent
OUTPUT_DIR = BASE / "frontend" / "assets" / "audio" / "narration"
OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

MODEL = os.getenv("GEMINI_TTS_MODEL", "gemini-3.8-flash-tts")
VOICE = os.getenv("GEMINI_TTS_VOICE", "id-id-storyteller-1")
STYLE = os.getenv(
    "GEMINI_TTS_STYLE",
    "warm, cheerful, friendly young Indonesian female guide speaking enthusiastically to children in clear standard Indonesian",
)

NARRATIONS = {
    "deer": (
        "Wah, hebat! Kamu berhasil menemukan Rusa! "
        "Tahukah kamu? Rusa bernafas dengan paru-paru dengan bantuan otot diafragma dan tulang rusuk. "
        "Saat berlari kencang, langkah kaki rusa ikut membantu pernafasannya, lho! "
        "Setiap kali kaki depannya menjejak tanah, organ dalam tubuhnya terdorong ke depan dan menekan diafragma, sehingga udara terpompa keluar dari paru-paru secara otomatis. Keren banget, kan?"
    ),
    "spotted_deer": (
        "Yeay, mantap! Kamu menemukan Rusa Tutul! "
        "Rusa Tutul bernafas dengan paru-paru dengan bantuan kontraksi diafragma dan pergerakan tulang rusuk. "
        "Uniknya, rongga hidung rusa tutul punya lipatan tulang tipis yang kaya pembuluh darah untuk menghangatkan udara dingin sebelum masuk ke paru-paru, sekaligus menangkap kembali uap air saat mengembuskan nafas agar tubuhnya tidak cepat dehidrasi!"
    ),
    "peacock": (
        "Luar biasa! Kamu berhasil menemukan Merak! "
        "Merak bernafas dengan paru-paru yang didukung oleh sistem kantong udara servikal, toraks, dan abdominal. "
        "Ketika merak jantan mengembangkan bulu ekornya yang besar dan berat, kantong udara di bagian dada dan perutnya ikut terisi penuh untuk menjaga keseimbangan tubuh, sekaligus memastikan suplai oksigen tetap stabil saat ototnya menegang!"
    ),
    "iguana": (
        "Wah, keren sekali! Kamu berhasil menemukan Iguana! "
        "Iguana bernafas dengan paru-paru, dibantu pergerakan tulang rusuk dan otot diafragmatikus. "
        "Iguana tidak memiliki sekat diafragma sejati, jadi mereka mengandalkan otot tulang rusuk dan otot diafragmatikus untuk memompa udara. "
        "Bahkan, Iguana bisa menahan nafas lebih dari tiga puluh menit saat menyelam di air, lho!"
    ),
    "goose": (
        "Hebat! Kamu menemukan Angsa! "
        "Angsa bernafas dengan paru-paru yang dibantu oleh sistem kantong udara. "
        "Angsa punya batang tenggorokan yang sangat panjang hingga melingkar masuk ke dalam tulang dadanya! "
        "Nah, batang tenggorokan ini berfungsi menghangatkan udara dingin ekstrem sebelum masuk ke paru-paru saat mereka terbang bermigrasi di ketinggian."
    ),
    "duck": (
        "Asyik! Kamu berhasil menemukan Bebek! "
        "Bebek bernafas dengan paru-paru dan kantong udara, dengan lubang hidung di pangkal atas paruhnya. "
        "Selain menyimpan oksigen, kantong udara bebek juga berfungsi seperti pelampung alami agar tubuhnya bisa mengapung di permukaan air. "
        "Saat ingin menyelam mencari makan, bebek tinggal mengempiskan kantong udaranya untuk mengurangi daya apung!"
    ),
    "pigeon": (
        "Selamat! Kamu menemukan Burung Merpati! "
        "Burung Merpati bernafas dengan paru-paru dan kantong udara. "
        "Merpati punya sistem aliran udara satu arah yang membuat oksigen terus mengalir melewati paru-paru, baik saat menarik maupun mengembuskan napas. "
        "Makin cepat Merpati mengepakkan sayapnya, makin lancar juga pernafasannya!"
    ),
    "chicken": (
        "Wah, asyik! Kamu berhasil menemukan Ayam! "
        "Ayam bernafas dengan paru-paru yang terhubung dengan sembilan kantong udara. "
        "Berbeda dengan paru-paru manusia yang elastis seperti balon, paru-paru ayam bersifat kaku dan ukurannya tidak berubah. "
        "Jadi, kantong-kantong udaralah yang bekerja seperti pompa untuk mendorong udara mengalir melewati paru-paru ayam!"
    ),
}


def generate_audio(client: genai.Client, animal_id: str, script: str):
    out_path = OUTPUT_DIR / f"{animal_id}.mp3"
    print(f"Synthesizing [{animal_id}] with {MODEL} (voice={VOICE})...")
    interaction = client.interactions.create(
        model=MODEL,
        input=[{
            "type": "user_input",
            "content": [{
                "type": "text",
                "text": script,
                "annotations": [{
                    "type": "speech_metadata",
                    "style": STYLE,
                }],
            }],
        }],
        response_format={"type": "audio", "mime_type": "audio/mp3"},
        generation_config={
            "speech_config": [
                {"voice": VOICE},
            ]
        },
        store=False,
    )
    if not interaction.output_audio or not interaction.output_audio.data:
        raise RuntimeError(f"No audio returned for {animal_id}")
    audio_bytes = base64.b64decode(interaction.output_audio.data)
    out_path.write_bytes(audio_bytes)
    size_kb = len(audio_bytes) / 1024
    print(f" -> Saved {out_path.name} ({size_kb:.1f} KB, mime={interaction.output_audio.mime_type})")


def main():
    print("=" * 64)
    print("🎙️ Generating Natural Indonesian Audio Narrations (Gemini 3.8 TTS)")
    print(f"   Model : {MODEL}")
    print(f"   Voice : {VOICE}")
    print(f"   Style : {STYLE}")
    print(f"   Target: {OUTPUT_DIR}")
    print("=" * 64)

    client = genai.Client(http_options={"api_version": "v1beta"})
    for animal_id, script in NARRATIONS.items():
        generate_audio(client, animal_id, script)

    print(f"\n🎉 All {len(NARRATIONS)} quest narrations generated successfully!")


if __name__ == "__main__":
    main()
