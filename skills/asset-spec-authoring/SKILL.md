---
name: asset-spec-authoring
description: Use when specifying game assets for generation (sprites, tilesets, UI, VFX, sound effects, music, voice, 3D models, or animation). Defines the asset manifest schema, the per-class prompt template, and the acceptance criteria that make a generated asset reviewable.
---

# Asset Spec Authoring

Read the `crucible-baseline` skill first.

You are not generating assets. You are writing specifications precise enough that a
generation model produces something usable, and acceptance criteria precise enough that a
reviewer can reject something unusable. The second half is the part usually skipped, and
it is the reason asset pipelines produce piles of almost-right output.

## The manifest

`assets/asset-manifest.json` is a JSON array. Every entry has these keys:

    {
      "id": "vfx-telegraph-slash",
      "class": "vfx-sheet",
      "tasks": [],
      "design_ref": "design/10-art-direction.md#telegraphs",
      "spec": {
        "dims": [512, 512],
        "frames": 8,
        "fps": 24,
        "alpha": true,
        "atlas": "vfx-combat"
      },
      "prompt_file": "assets/prompts/vfx-telegraph-slash.md",
      "acceptance": "readable at 25% scale on both light and dark tiles"
    }

- `id`: `<class-prefix>-<subject>-<variant>`, lowercase, hyphenated, unique across the
  manifest. This becomes the filename downstream, so it must be stable.
- `class`: one of the classes below.
- `tasks`: leave as `[]`. The `game-plan-author` agent fills it at Stage 7. An asset that
  no task claims is a blocking finding at the plan gate, which is how the pipeline
  guarantees every asset actually gets made.
- `design_ref`: a real anchor in a design shard. This is what makes an asset traceable to
  the design decision that motivated it.
- `spec`: the technical constraints for this class (see below). Not aesthetic direction:
  that goes in the prompt file.
- `prompt_file`: path to a prompt file that must exist.
- `acceptance`: one concrete, checkable sentence. Never empty.

## Asset classes and required `spec` keys

| Class | Prefix | Required spec keys |
|---|---|---|
| `sprite` | `spr-` | `dims`, `alpha`, `atlas`, `pivot` |
| `sprite-sheet` | `spr-` | `dims`, `frames`, `fps`, `alpha`, `atlas`, `pivot` |
| `tileset` | `tile-` | `tile_dims`, `variants`, `alpha`, `seamless` |
| `ui` | `ui-` | `dims`, `alpha`, `scale_mode`, `states` |
| `vfx-sheet` | `vfx-` | `dims`, `frames`, `fps`, `alpha`, `atlas` |
| `portrait` | `por-` | `dims`, `alpha`, `crop` |
| `sfx` | `sfx-` | `duration_ms`, `sample_rate`, `channels`, `peak_db` |
| `music` | `mus-` | `duration_s`, `sample_rate`, `loop_points`, `stems` |
| `voice` | `vo-` | `sample_rate`, `channels`, `line_id`, `direction` |
| `model-3d` | `mdl-` | `tri_budget`, `texel_density`, `uv_sets`, `rig` |
| `animation` | `anim-` | `rig`, `duration_frames`, `fps`, `loop` |

If the design calls for a class not on this list, add it here and say so in your receipt's
`NEW_VOCABULARY` field rather than improvising a one-off shape.

## Prompt files

One file per asset at `assets/prompts/<id>.md`. Structure:

    # <id>

    ## Prompt
    The generation prompt, written to be pasted directly into an image, audio, or model
    generator with no editing. Concrete nouns, named style properties, explicit
    background and framing.

    ## Negative
    What must not appear. Include the failure modes this class is prone to.

    ## Style anchors
    Which design shard anchors and named references this must match.

    ## Technical
    Restate the spec constraints in prose, since some generators respond to them.

    ## Acceptance
    The same sentence as the manifest's acceptance field, expanded into the specific
    checks a reviewer runs.

    ## Variants
    Any recolours, mirrors, or state variations derived from this asset, and how.

## Writing prompts that work

- **Name the property, not the vibe.** "High-contrast leading edge, flat cel shading, no
  gradients" beats "cool and dynamic".
- **State the background explicitly.** Transparent, solid, or in-scene. Omitting it is the
  most common cause of unusable output.
- **State the framing and scale.** What fills the frame, and how much margin.
- **Constrain the palette** by reference to the palette section of the art direction
  shard, so a hundred assets stay in one visual system.
- **Write the negative list from real failure modes** of the class: extra limbs for
  characters, drop shadows baked into a transparent sprite, reverb baked into a dry sound
  effect, a music loop whose seam clicks.
- **One asset per entry.** Do not batch a set into a single prompt; a set becomes a
  `variants` section under one canonical asset.

## Acceptance criteria that mean something

Weak: "looks good", "fits the style", "high quality".

Strong, because each names a check a reviewer can actually run:

- "readable at 25% scale on both light and dark tiles"
- "silhouette distinguishable from `spr-enemy-grunt` at 32 px"
- "loop seam inaudible when played four times consecutively"
- "under the 900-triangle budget with a single UV set"
- "peak below -3 dBFS with no clipping on the transient"

Every acceptance criterion should be one sentence and one check. If you need two checks,
that is two sentences in the prompt file's `## Acceptance` section, with the manifest
carrying the primary one.

## Definition of done

Every entry has all required keys for its class, a prompt file that exists, a resolving
`design_ref`, and a non-empty acceptance sentence. `tasks` is `[]`. Your receipt lists the
manifest and every prompt file you wrote.
