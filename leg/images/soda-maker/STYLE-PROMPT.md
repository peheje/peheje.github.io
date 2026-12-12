# Art Style: Soda Maker (Variant A — Sago Classic)

This file defines the art style for **Soda Maker** (`soda-maker`, Danish title *Sodavand*) and future games in the same universe so new characters, expressions, and props match **Variant A** 100%.

## Style References
- `images/soda-maker/cat-idle.webp` — coral-orange cat with one crooked ear, striped mint scarf, and curled tail
- `images/soda-maker/dog-idle.webp` — warm caramel dog with one perked ear, red polka-dot bandana, and tiny tongue sticking out the side

## Style Characteristics
- **Lineless picture-book style** — no heavy black/brown outlines; clean, soft flat shapes with subtle matte paper texture.
- **Simple geometric shapes** — pear- or bean-shaped bodies, small stubby paws/legs.
- **Gentle goofy charm (not overdone)** — subtle asymmetry: one crooked/perked ear, wide-set round black dot eyes, crooked smile or tiny pink tongue, one colorful accessory (scarf, bandana, hat, etc.).
- **Clean background for cutout** — always centered with generous padding on pure solid `#FFFFFF` with no shadow, floor, or text.

---

## Base Prompt for New Characters / Props

```text
Generate a cute, slightly goofy children's app character illustration of [SUBJECT, e.g. "a quirky mint-green frog with a tiny yellow crown"] in classic Sago Mini flat picture-book style (simple bold geometric shapes, soft flat warm pastel colors with subtle matte paper texture, NO dark outlines—clean crisp lineless edges). Give it gentle goofy charm without overdoing it: [QUIRKY DETAIL, e.g. "a slightly pear-shaped plump body, wide-set playful black dot eyes, a cheeky crooked little smile, tiny stubby paws, and a fun colorful accessory"]. Facing forward, centered with generous padding, on a completely solid pure white (#FFFFFF) background with no shadow, no floor, no text, and no other objects.
```

## Prompt Template for Facial Expressions (Editing Existing Sprite)

Place the original sprite centered on pure `#FFFFFF` background and use:

- **Drinking (`-drink.webp`):**
  ```text
  Edit this exact character to show a happy DRINKING / GULPING expression. Keep the exact same character, lineless flat paper-cut style, body position, silhouette, colors, and pure white (#FFFFFF) background—ONLY change the face: make the eyes happy closed curved arcs (^ ^) and open the mouth wide in a cute round open "O" mouth ready to drink/gulp (showing a little pink tongue inside). No glass, no straw, no text, no shadow.
  ```

- **Sour face (`-sour.webp`):**
  ```text
  Edit this exact character making a hilarious SOUR / SILLY FACE after tasting something super sour! Keep the exact same character, lineless flat paper-cut style, body position, silhouette, colors, and pure white (#FFFFFF) background—ONLY change the face: squeeze both eyes tightly shut in comical "> <" squints, scrunch the cheeks slightly, and make a funny puckered wavy sour mouth. No text, no shadow, no extra objects.
  ```

## Post-processing
- Remove outer white background with border flood-fill (so light/white polka dots on bandanas etc. are preserved).
- Crop all expressions of the same character to the **exact same bounding box** as `-idle.webp`, so pose switches never jitter.
- Save sprites as WebP (max 512×512 px, quality `0.92`).
- **Fullscreen backgrounds (`bg-*.webp`):** Always generate in **true 4K** (e.g. `imageSize: "4K"`, `aspectRatio: "16:9"`, at least ~3840 px wide) and save as WebP (quality `0.90–0.92`) without downscaling.
