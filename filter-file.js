// Preserve rule order, but ignore formatting and object-key order during comparison.
import { compile } from './compile.js';

const format = 'pd2r-filter-builder';
const canonical = value => JSON.stringify(value, (_, v) =>
  v && typeof v === 'object' && !Array.isArray(v)
    ? Object.fromEntries(Object.keys(v).sort().map(k => [k, v[k]])) : v);

// A synchronous change detector for the live preview, not an authentication token.
// Include settings so an edit to either side of the export invalidates the pair.
function fingerprint(filter, settings) {
  const text = canonical([filter, settings]);
  let a = 2166136261, b = 5381;
  for (let i = 0; i < text.length; i++) {
    a = Math.imul(a ^ text.charCodeAt(i), 16777619);
    b = Math.imul(b, 33) ^ text.charCodeAt(i);
  }
  return [text.length, a >>> 0, b >>> 0].join('-');
}

export function exportFilter(filter, settings) {
  return { ...filter, builder: { format, version: 1, settings, fingerprint: fingerprint(filter, settings) } };
}

// The last unsigned seven-level builder (8b44b4e) differed in these four rows.
// Compare the full output, including personal picks, styles and any kept rules.
function legacyCatalog(catalog) {
  const maps = {
    t3m: 'm07 m09 m11 m14 m17 m18 m19 m22 m25',
    t2m: 'm02 m03 m08 m10 m13 m15 m16 m21',
    t1m: 'm01 m04 m05 m06 m12 m20 m23 m24',
  };
  return catalog.filter(c => !['bonuses', 'rolls'].includes(c.id)).map(c => ({
    ...c, groups: c.groups.map(g => {
      if (Object.hasOwn(maps, g.id)) return { ...g, codes: maps[g.id].split(' ') };
      if (g.id === 'u-elite') return { ...g, codes: g.codes.filter(code => code !== '7cr2') };
      return g;
    }),
  }));
}

const withoutLighting = filter => ({ ...filter, rules: filter.rules.map(r =>
  Object.fromEntries(Object.entries(r).map(([action, { lightBeam, lightGlow, ...block }]) => [action, block]))) });

// Links carry settings as base64 (standard or URL-safe) of UTF-8 JSON.
export const unpackLink = b64 => decodeURIComponent(escape(atob(b64.replace(/-/g, '+').replace(/_/g, '/'))));

// The old address hands its saved settings over in the link. Take them only when nothing but the
// `untouched` defaults is saved here. Anyone can write such a link, so `check` must accept it first.
export function takeMoved(hash, saved, untouched, check) {
  const moved = hash.match(/[#&]moved=([^&]+)/)?.[1];
  if (!moved || (saved && saved !== untouched)) return saved;
  try {
    const text = unpackLink(moved);
    check(JSON.parse(text));
    return text;
  } catch { return saved; }
}

export function importFilter(json, filename, catalog, sanitize, chooseSettings) {
  const { builder, ...actual } = json ?? {};
  const { version, rules, name, ...extra } = actual;
  if (version !== 3 || !Array.isArray(rules) || !rules.length) {
    throw Error('Open a schema v3 filter with rules. The original file is unchanged.');
  }
  if (builder !== undefined) {
    if (builder?.format !== format || builder.version !== 1 || !builder.settings ||
        Object.keys(builder).some(k => !['format', 'version', 'settings', 'fingerprint'].includes(k))) {
      throw Error('Unsupported builder metadata. The original file is unchanged.');
    }
    const settings = sanitize(builder.settings);
    const equal = filter => canonical(filter) === canonical(actual);
    if (Object.hasOwn(builder, 'fingerprint')) {
      // A catalog may also remove a saved pick or override. Keep the original
      // rules if sanitizing the settings would discard that customization.
      const portable = { ...settings, picks: settings.picks.map(({ id, label, ...p }) => p) };
      // The shipped PD2R presets gained light beams by hand (PD2R #3465) and kept their earlier fingerprint.
      if ((builder.fingerprint === fingerprint(actual, builder.settings) || equal(compile(catalog, settings))) &&
          canonical(portable) === canonical(builder.settings)) return { settings, linked: true };
    } else {
      // Unsigned files predate light beams.
      if ([catalog, legacyCatalog(catalog)].some(c => equal(withoutLighting(compile(c, settings))))) return { settings, linked: true };
      if (chooseSettings()) return { settings: { ...settings, extra }, linked: false };
    }
  }
  // The actual rules may contain hand edits. Never link this copy back to its source.
  const settings = sanitize({ extra, name: typeof name === 'string' ? name : filename.replace(/\.json$/i, ''),
    level: 0, imported: { from: filename, rules } });
  return { settings, linked: false, kept: rules.length };
}
