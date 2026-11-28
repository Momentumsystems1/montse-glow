"""One-off: generates brand imagery (replaceable placeholders) and stores it in object storage under <APP>/public/."""
import asyncio
import base64
import io
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent))

from PIL import Image  # noqa: E402
from emergentintegrations.llm.chat import LlmChat, UserMessage  # noqa: E402

import server  # noqa: E402

STYLE = (
    "Ultra premium skincare advertising photography, pure white seamless background, soft diffused studio light, "
    "subtle milk and golden serum splashes, champagne-gold metallic caps, minimalist luxury, photorealistic, no people, "
    "vertical 4:5 composition, product centered with generous white space. "
)
LABEL = 'The packaging label reads exactly "MONTSE JIMÉNEZ" in thin dark charcoal geometric sans-serif capitals with a tiny thin gold diamond emblem above it. '

ITEMS = {
    "prod-serum-c": STYLE + LABEL + "A frosted glass dropper bottle 30 ml with golden vitamin C serum, a slice of orange light reflection, small text 'Sérum Vitamina C'.",
    "prod-crema-hialuronica": STYLE + LABEL + "An open rounded glass jar 50 ml of white silky hyaluronic moisturizing cream with gold lid beside it, clear water droplets, small text 'Crema Hialurónica'.",
    "prod-despigmentante": STYLE + LABEL + "A matte ivory airless pump bottle 50 ml with gold collar, a creamy swatch smear next to it, small text 'Anti-manchas'.",
    "prod-gel-limpiador": STYLE + LABEL + "A tall translucent bottle 150 ml of clear gentle cleansing gel with gold pump, soft foam bubbles and aloe leaf, small text 'Gel Limpiador'.",
    "prod-contorno": STYLE + LABEL + "A small slim 15 ml eye cream tube with gold metal applicator tip, pearl of cream beside it, small text 'Contorno de Ojos'.",
    "prod-aceite": STYLE + LABEL + "A 100 ml clear glass bottle of golden body oil with gold cap, flowing golden oil splash and rosehip, small text 'Aceite Corporal'.",
    "ona": "Cute premium mascot character for a luxury skincare brand app: a single glossy golden serum droplet with a soft champagne-gold to honey gradient, pearly highlights, two small friendly dark eyes, a gentle smile and subtle rosy cheeks, tiny sparkle on top. 3D soft clay render, minimalist, elegant, centered, square 1:1, pure white background, no text, no hands, no props.",
    "onb-asesora": "Editorial beauty photograph, vertical 9:16, extreme close-up of a woman's radiant glowing cheek and closed eye, a glass dropper releasing a golden serum drop onto her skin, pure white background, soft light, luxury skincare campaign, photorealistic, no text.",
    "onb-citas": "Editorial photograph, vertical 9:16, serene bright white and gold luxury beauty treatment cabin, esthetician's hands gently massaging a relaxed woman's face lying on a white treatment bed, soft natural light, calm, photorealistic, no text.",
    "onb-productos": "Editorial still life photograph, vertical 9:16, a curated line-up of five premium skincare products (jar, dropper serum, pump bottle, tube, oil) in ivory glass with champagne-gold caps on white stone podiums, milk and golden serum splashes, pure white background, photorealistic, no text.",
}


async def gen(slug: str, prompt: str) -> None:
    path = f"{server.APP_NAME}/public/{slug}.jpg"
    if await server.db.files.find_one({"storage_path": path}):
        print("skip", slug)
        return
    chat = LlmChat(api_key=server.EMERGENT_LLM_KEY, session_id=f"media-{slug}", system_message="You are a product photographer.")
    chat.with_model("gemini", "gemini-3.1-flash-image-preview").with_params(modalities=["image", "text"])
    _text, images = await chat.send_message_multimodal_response(UserMessage(text=prompt))
    if not images:
        print("no image", slug)
        return
    im = Image.open(io.BytesIO(base64.b64decode(images[0]["data"]))).convert("RGB")
    im.thumbnail((1100, 1500))
    buf = io.BytesIO()
    im.save(buf, "JPEG", quality=84)
    res = server.put_object(path, buf.getvalue(), "image/jpeg")
    await server.db.files.insert_one({"id": server.new_id(), "storage_path": res.get("path", path), "owner_id": "public", "public": True, "content_type": "image/jpeg", "created_at": server.now_utc().isoformat()})
    Path("/tmp/w").mkdir(exist_ok=True)
    im.save(f"/tmp/w/{slug}.jpg", "JPEG", quality=60)
    print("ok", slug, im.size)


async def main() -> None:
    for slug, prompt in ITEMS.items():
        for attempt in range(2):
            try:
                await gen(slug, prompt)
                break
            except Exception as exc:  # noqa: BLE001
                print("fail", slug, attempt, str(exc)[:200])


asyncio.run(main())
