# Loot Filter Builder (retired)

> **This standalone builder is retired. Use the [integrated Loot Filter Builder](https://projectd2r.com/loot-filter/) instead.** The original source is retained here for reference; saved browser filters are not migrated.

A buildless web app that makes a loot filter for **Project Diablo 2: Resurrected**: pick a strictness and colour theme, adjust any row or item, test it on random loot, and download `filter.json` for the mod's own loot filter plugin (`loot-filter.dll`), which reads the [Pyre Loot Filter](https://github.com/Pyre-Flies/D2R-Mods/blob/main/plugins/pyre-lootfilter/README.md) schema v3 and adds light beams and circular glows. In Chrome, Edge or Opera, **Connect game folder** saves straight into the game, which reloads the filter while it runs.

## Hosting

The legacy GitHub Pages site now redirects to https://projectd2r.com/loot-filter/. The manual Pages workflow publishes only the redirect documents.

## Development

Serve the folder with any static server that sends `.js` as `text/javascript` (Python's default on Windows does not); `.claude/launch.json` does, on port 8766.

```
python tools/build-data.py ../pd2-resurrected
node tools/check.mjs
```

The first regenerates the item data from the mod tables, the second checks the catalog and compiled filters.

| File | Purpose |
| --- | --- |
| `index.html`, `styles.css`, `app.js` | Interface, browser autosave, share links. |
| `catalog.js` | Tiers, strictness levels, rows, value ratings and themes. Rows run top to bottom; the first match wins. |
| `compile.js` | Turns settings into `filter.json` and matches items the way the plugin does. |
| `game-folder.js` | Reads and writes filters in the game folder. |
| `data/pd2r-items.json` | Generated. Do not edit. |
| `sounds/` | The plugin's drop sounds, for preview, from the Pyre Loot Filter release. |
| `tools/export.mjs` | Writes a ready filter at a strictness level. |

## Limits

- Pyre matches a base, rarity and tier, so uniques sharing a base share one toggle.
- In **My picks**, add an item, choose a property, enter a name or ID and a comparison, then select **Add condition**. All conditions on that pick must match. Use separate picks for alternatives. The first match wins.
- Single-skill bonuses (107) include staffmods. Pyre cannot identify their source. Non-class skills (97), class skills (83), skill tabs (188) and all skills (127) are distinct. Select an explicit ID for ambiguous names. Tab numbers are runtime layers from the class and tree, not affix table indexes.
- **Other stat** uses the mod's stat names and raw values with an optional numeric layer. In **Simulate & test**, set the item level and rolls on a selected item. Unidentified magic or better gear skips stat rules. Imported rules are preserved, but the preview does not interpret every external alias or continued rule.
- Each preset keeps +3 selected skills and Amazon attack tabs. +2 gets quieter. From Ultra strict, nonethereal +2 lookalikes hide and ethereal ones follow the base rules. Paladin shields with 25 or more all resistances stay highlighted. Four-socket ethereal elite spears and polearms stay highlighted for Infinity and Insight. Four-socket Flails for Heart of the Oak drop out at Ultra strict.
- Open schema v3 files only, including catch-all rules without conditions. Pyre also reads v1 and v2, but their flat rule format cannot be opened here. Files exceeding 2,900 kept rules or with unsupported builder metadata are refused.
- Chase, High Value and Notable drops get a light beam like the shipped PD2R presets: 63×610, 51×455 and 39×330, coloured by rarity or category. Each tier, rarity, row and item can turn its beam off or set its colour, width (2 to 128) and height (10 to 2,160), the sizes the plugin accepts. Only the mod's plugin draws beams.
- In **Looks & sounds**, a row or item's own look, or **My picks > Beam and circular glow**, set **Circular glow** to **On** for a custom colour and opacity, or **Off** to suppress it even with a beam. Turn off the beam for a glow alone. **Inherit** follows the parent look. With no override the game adds a warm glow only to configured beams. The line and coloured dot in the editor and simulator indicate configured effects. In-game visibility depends on plugin support and game settings.
- New exports carry a fingerprint of the filter and settings. An unchanged export reopens with editable settings even after catalog updates. A hand edit reopens as kept rules in a separate copy. The previous seven presets and personalized exports are checked against their original rows. For ambiguous older files, choose whether to rebuild from settings or retain the exact rules. Both choices leave the source unlinked.

## Credits

- Strictness levels follow [HiimFilter](https://github.com/Maaaaaarrk/HiimFilter-PD2-Filter)'s standard filter; the unique and set star ratings are copied from its `builderfilter/data/unique-set-tiers.json`. Ratings and gold amounts are snapshots.
- FilterBlade style themes use the tier label colours of [NeverSink's filter styles](https://github.com/NeverSinkDev/NeverSink-Filter) (MIT).
- The idea follows the [D2R Reimagined filter builder](https://www.d2r-reimagined.com/loot-filterv2) and [FilterBlade](https://www.filterblade.xyz/); no code from either is used.
- Item data comes from [pd2-resurrected](https://github.com/Project-Resurrected/pd2-resurrected).
