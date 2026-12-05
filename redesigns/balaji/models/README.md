# Real 3D models for the suit reveal

The page currently uses stand-in models built in code (`suit3d.js`). To use real models, add two GLB files here and name them in `models.json`:

```json
{ "human": "human.glb", "suit": "suit.glb", "height": 1.9, "rotateY": 0 }
```

Leave `human` or `suit` as `null` to keep the stand-ins. Nothing else needs to change.

## What the two files need

- **human.glb**: a realistic rigged man in a plain dark T-shirt or work uniform, standing upright with arms relaxed.
- **suit.glb**: the aluminised proximity suit, fitted to the **same skeleton and pose** as the human. It is easiest to export both from one source file (Blender, Character Creator, MetaHuman and so on).
- Both files must use the same units, origin and facing direction. The page scales both by the human's height, puts the feet on the floor and centres them, so they stay aligned. Use `rotateY` (radians) if the model doesn't face the camera.
- **Suit piece names**: the reveal removes the suit in this order: visor, hood, jacket, gloves, trousers, boots. Each suit mesh (or a parent node, or its material) needs one of these words in its name:
  - visor: `visor`, `glass`, `shield`, `faceplate`
  - hood: `hood`, `helmet`, `head`
  - jacket: `jacket`, `coat`, `sleeve`, `arm`, `torso`, `body` (also the default)
  - gloves: `glove`, `hand`, `finger`, `thumb`, `gauntlet`
  - trousers: `trouser`, `pant`, `leg`
  - boots: `boot`, `shoe`, `sole`, `foot`
- **Idle motion (optional)**: an animation clip named with `idle` or `breath` plays on both models at the same time. Both need the same clip so they move together.
- **Smile (optional)**: a morph target (blend shape) on the human with `smile` in its name, for example the ARKit `mouthSmileLeft` / `mouthSmileRight`, fades in as the face appears.
- **Size**: keep each file under about 15 MB. Compress textures (KTX2/WebP) and keep meshes reasonably light so phones stay smooth. Draco- or Meshopt-compressed files would need an extra decoder in `suit3d.js`.
- **Rights**: only use models you are licensed to put on a public website, including any real person's likeness.
