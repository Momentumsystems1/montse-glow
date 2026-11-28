"""Publish only the six new campaign assets to managed object storage.

Does not modify product records, original packshots, prices or user data.
"""
import asyncio
import io
import sys
from pathlib import Path

import requests
from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import server as S  # noqa: E402

SOURCES = {
    "serum": "https://static.prod-images.emergentagent.com/jobs/fd0ed265-1390-446f-90ea-c059818fe8b9/images/27d3adfc8adc6bacf25e6954a68583821778f6d66b2c22a223731c9299e9fd32.jpeg",
    "hyaluronic": "https://static.prod-images.emergentagent.com/jobs/fd0ed265-1390-446f-90ea-c059818fe8b9/images/ac8b5b853a8383e05d8c22d7003ae4b0c99e226b4f7e910be786190eada4bacd.jpeg",
    "tone": "https://static.prod-images.emergentagent.com/jobs/fd0ed265-1390-446f-90ea-c059818fe8b9/images/c9f896b9bb12ff6ef26b194e90765457cd5d82fbb70813ed0b57aaaa8863504a.jpeg",
    "cleanser": "https://static.prod-images.emergentagent.com/jobs/fd0ed265-1390-446f-90ea-c059818fe8b9/images/51c5c4264ea62641b4c2b924bc84d32d4464fed06ed9bae861b00b4fbd2e8515.jpeg",
    "eye": "https://static.prod-images.emergentagent.com/jobs/fd0ed265-1390-446f-90ea-c059818fe8b9/images/88eabba68abe8174290139094c1baed19dc83651f26983ae9dad53b55f3d12dc.jpeg",
    "oil": "https://static.prod-images.emergentagent.com/jobs/fd0ed265-1390-446f-90ea-c059818fe8b9/images/d9e0308cf5544197d36d2f1872535269ffd9bae7b569b8f2cbb89e54b2713f13.jpeg",
}

async def main():
    for name, url in SOURCES.items():
        asset = f"campaign-v1-{name}.jpg"
        path = f"{S.APP_NAME}/public/{asset}"
        if await S.db.files.find_one({"storage_path": path, "public": True}, {"_id": 0, "id": 1}):
            print(f"Already present: {asset}")
            continue
        response = requests.get(url, timeout=60)
        response.raise_for_status()
        image = Image.open(io.BytesIO(response.content)).convert("RGB")
        image.thumbnail((1024, 1536))
        output = io.BytesIO()
        image.save(output, format="JPEG", quality=88, optimize=True)
        result = await asyncio.to_thread(S.put_object, path, output.getvalue(), "image/jpeg")
        await S.db.files.update_one({"storage_path": result["path"]}, {"$setOnInsert": {
            "id": S.new_id(), "owner_id": "brand", "public": True, "content_type": "image/jpeg",
            "created_at": S.now_utc().isoformat(), "source": "editorial-campaign", "asset_name": asset,
        }}, upsert=True)
        print(f"Published: /api/media/{asset} ({len(output.getvalue())} bytes)")
    S.client.close()

if __name__ == "__main__":
    asyncio.run(main())