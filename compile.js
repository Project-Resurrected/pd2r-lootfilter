// Turns builder settings into a Pyre Loot Filter filter.json (schema v3, first matching rule wins),
// and evaluates items against it the way the plugin does, for the simulator.
import { TIERS, LEVELS, THEMES, VANILLA, BEAMS, TIER_BEAMS, BEAM_LIMITS } from './catalog.js';

const MAX_VALUES = 64; // Pyre rejects condition arrays longer than this
export const STYLED = ['S', 'A', 'N', 'B', 'SHOW'];

export function presetTier(group, level) {
  let tier = group.t;
  for (const [from, t] of Object.entries(group.s)) if (level >= Number(from)) tier = t;
  return tier;
}

// Gold piles under this amount are hidden: the player's choice, else the level's.
export const goldOf = state => state.goldMin ?? LEVELS[state.level].gold;

// Extra conditions of a base row: its default options with the player's changes on top.
export const BASE_RARITY = { both: ['normal', 'superior'], normal: 'normal', superior: 'superior' };
export const baseOpts = (group, state) => ({ ...group.opts, ...state.baseOptions?.[group.id] });
export function alsoOf(group, state) {
  if (group.rarity) return { rarity: group.rarity };
  if (!group.opts) return undefined;
  const o = baseOpts(group, state);
  const also = { rarity: BASE_RARITY[o.rarity] };
  const sockets = {};
  if (o.min > 0) sockets.gte = o.min;
  if (o.max > 0) sockets.lte = Math.max(o.max, o.min);
  if (Object.keys(sockets).length) also.sockets = sockets;
  if (o.eth !== 'any') also.ethereal = o.eth === 'only';
  return also;
}

export const tierOf = (group, state) => state.overrides[group.id] ?? presetTier(group, state.level);
// What an item's own tier and look are saved under: one base can sit in a unique, a set and a base row.
export const itemKey = (group, code) => (group.rarity ? `${code}@${group.rarity}` : code);
export const itemTierOf = (group, code, state) => state.itemOverrides?.[itemKey(group, code)] ?? tierOf(group, state);

// Rarity groups that can get their own look per tier, on top of the tier look.
export const KINDS = [
  { id: 'unique', name: 'Unique', rarities: ['unique'] },
  { id: 'set', name: 'Set', rarities: ['set'] },
  { id: 'rare', name: 'Rare', rarities: ['rare'] },
  { id: 'crafted', name: 'Crafted', rarities: ['crafted', 'tempered'] },
  { id: 'magic', name: 'Magic', rarities: ['magic'] },
  { id: 'base', name: 'White bases', rarities: ['inferior', 'normal', 'superior'] },
];
const KIND_OF = Object.fromEntries(KINDS.flatMap(k => k.rarities.map(r => [r, k.id])));
// The kinds a rule's rarity condition covers; empty when it does not check rarity.
export const kindsOf = conditions => [...new Set(list(conditions?.rarity ?? []).map(r => KIND_OF[r]).filter(Boolean))];

export const merge = (base, edit = {}) => {
  const out = { ...base, ...edit };
  for (const k of ['icon', 'beam']) {
    const v = k in edit ? edit[k] : base[k];
    out[k] = v && { ...(base[k] ?? {}), ...v };
  }
  return out;
};

// An entry's own look: the row's built-in one, the player's row edit, then the item's edit on top.
// Only changed fields, so the rest follow the tier.
export function entryLook(state, group, code, tier) {
  const layers = [group.own, group.tierOwn?.[tier], state.rowLooks?.[group.id], code ? state.itemLooks?.[itemKey(group, code)] : null].filter(Boolean);
  if (!layers.length) return null;
  return layers.reduce((under, over) => {
    const out = { ...under, ...over };
    for (const k of ['icon', 'beam']) if (under[k] && over[k]) out[k] = { ...under[k], ...over[k] };
    return out;
  }, {});
}

const SHADE = { item: 1, deep: 0.55 };
// A style with its 'item' and 'deep' colours filled in from the item's game colour (grey when unknown).
// A beam colour of 'item' takes `beam` (the rule's kind or category beam colour), else the item's.
export function paint(style, tint, beam) {
  const out = { ...style };
  for (const key of ['text', 'border', 'background']) {
    const shade = SHADE[out[key]];
    if (shade) out[key] = '#' + (VANILLA[tint] ?? VANILLA.gray).slice(1).replace(/../g, h => Math.round(parseInt(h, 16) * shade).toString(16).padStart(2, '0'));
  }
  if (out.beam?.color === 'item') out.beam = { ...out.beam, color: beam ?? BEAMS[tint] ?? VANILLA[tint] ?? '#ffffff' };
  return out;
}

// The chosen theme with the player's own edits on top, then the edits for one rarity kind if given.
export function effectiveStyles(state, kind) {
  const theme = (THEMES.find(t => t.id === state.theme) ?? THEMES[0]).styles;
  const out = {};
  for (const tier of STYLED) {
    out[tier] = merge({ beam: TIER_BEAMS[tier] ?? null, ...theme[tier] }, state.styleEdits?.[tier]);
    if (kind) out[tier] = merge(out[tier], state.rarityEdits?.[kind]?.[tier]);
  }
  return out;
}

// Pyre's own label text: 1 to 3 lines of 1 to 55 plain ASCII characters, 79 at most in all.
// One bad name makes Pyre refuse the whole file, so anything else is reported and never written.
export function labelProblem(v) {
  const text = String(v ?? '').replace(/\r/g, '').trim();
  if (!text) return '';
  const lines = text.split('\n').map(l => l.trim());
  if (lines.length > 3) return 'Use at most 3 lines.';
  if (lines.some(l => !l)) return 'Remove the empty line.';
  if (lines.some(l => !/^[\x20-\x7e]+$/.test(l))) return 'Use plain English letters, numbers and symbols only (no accents or emoji).';
  if (lines.some(l => l.length > 55)) return 'Keep each line to 55 characters.';
  if (lines.join('\n').length > 79) return 'Keep the whole label to 79 characters.';
  return '';
}
export const labelName = v => (labelProblem(v) ? '' : String(v ?? '').replace(/\r/g, '').trim().split('\n').map(l => l.trim()).join('\n'));

// A beam width or height the plugin accepts: rounded into BEAM_LIMITS, or the Notable size when not a number.
export const beamSize = (axis, v, fallback = TIER_BEAMS.N[axis]) => {
  const [lo, hi] = BEAM_LIMITS[axis];
  const n = typeof v === 'string' && v.trim() ? Number(v) : v; // hand-edited settings may hold "20"
  return Number.isFinite(n) ? Math.min(hi, Math.max(lo, Math.round(n))) : fallback;
};

export function rgba(hex, alpha = 1) {
  const n = parseInt(hex.slice(1), 16);
  return `RGBA(${n >> 16}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
}

// Missing glow retains the plugin's warm, beam-dependent default.
export function cleanGlow(g) {
  if (typeof g?.enabled !== 'boolean') return undefined;
  const color = typeof g.color === 'string' && /^#[0-9a-f]{6}$/i.test(g.color) ? g.color.toLowerCase() : '#ffca75';
  const alpha = Number.isFinite(g.alpha) ? Math.max(0, Math.min(1, g.alpha)) : 1;
  return { enabled: g.enabled, color, alpha };
}

export function lightGlow(g) {
  const glow = cleanGlow(g);
  if (!glow) return undefined;
  return glow.enabled ? { enabled: true, color: rgba(glow.color, glow.alpha) } : { enabled: false };
}

function decorate(block, style) {
  const tooltip = {};
  if (style.text) tooltip.textColor = rgba(style.text);
  if (style.border) tooltip.borderColor = rgba(style.border);
  if (style.background) tooltip.backgroundColor = rgba(style.background, style.bgAlpha ?? 0.85);
  if (Object.keys(tooltip).length) block.tooltip = tooltip;
  if (labelName(style.name)) block.name = labelName(style.name);
  if (style.sound) block.dropSound = style.sound;
  if (style.icon) {
    block.minimapIcon = { shape: style.icon.shape, borderColor: rgba(style.icon.border), fillColor: rgba(style.icon.fill), size: style.icon.size };
  }
  if (style.beam) block.lightBeam = { color: rgba(style.beam.color), width: beamSize('width', style.beam.width), height: beamSize('height', style.beam.height) };
  const glow = lightGlow(style.glow);
  if (glow) block.lightGlow = glow;
  return block;
}

function rule(tier, ruleName, conditions, styles, look, tint, beam) {
  const block = { ruleName, conditions };
  return tier === 'HIDE' ? { hide: block } : { show: decorate(block, paint(look ? merge(styles[tier], look) : styles[tier], tint, beam)) };
}

// One rule, styled for the rarities it checks. A rule spanning kinds that look different is split per kind.
// `tint` names the game colour of what the rule matches, where its rarity does not say; `beam` its category's beam colour.
function emit(rules, tier, ruleName, conditions, state, styles, look = null, tint, beam) {
  const kinds = tier === 'HIDE' ? [] : kindsOf(conditions);
  const tintOf = k => (!k || k === 'base' ? tint : k);
  const beamOf = k => BEAMS[k] ?? beam;
  if (kinds.length < 2) return rules.push(rule(tier, ruleName, conditions, styles(kinds[0]), look, tintOf(kinds[0]), beamOf(kinds[0])));
  const edited = kinds.filter(k => Object.keys(state.rarityEdits?.[k]?.[tier] ?? {}).length);
  const merged = merge(styles()[tier], look ?? {});
  if (!edited.length && !['text', 'border', 'background'].some(key => merged[key] in SHADE)) {
    return rules.push(rule(tier, ruleName, conditions, styles(kinds[0]), look, tint, beamOf(kinds[0])));
  }
  for (const k of kinds) {
    const rarity = list(conditions.rarity).filter(r => KIND_OF[r] === k);
    rules.push(rule(tier, ruleName, { ...conditions, rarity: rarity.length === 1 ? rarity[0] : rarity }, styles(k), look, tintOf(k), beamOf(k)));
  }
}

// A pick without a rarity borrows the colour of the builder row that lists its code.
export const pickTint = (catalog, pick) => pick.rarity
  || catalog.flatMap(c => c.groups).find(g => !g.rarity && g.codes?.includes(pick.code))?.look;
// And the beam colour of that row's category, so a picked rune beams like the Runes rows.
export const pickBeam = (catalog, pick) => pick.rarity ? undefined
  : catalog.find(c => c.groups.some(g => !g.rarity && g.codes?.includes(pick.code)))?.beam;

const chunk = (list, size) => Array.from({ length: Math.ceil(list.length / size) }, (_, i) => list.slice(i * size, i * size + size));

export function pickConditions(pick) {
  const conditions = { code: pick.code };
  if (pick.rarity) conditions.rarity = pick.rarity;
  if (pick.ethereal) conditions.ethereal = true;
  if (pick.sockets) conditions.sockets = { gte: pick.sockets };
  for (const { field, op, value, stat, layer } of pick.tests ?? []) {
    if (field === 'stats') {
      (conditions.stats ??= []).push({ stat, ...(layer == null ? {} : { param: layer }), [op]: value });
    } else if (field === 'identified') conditions.identified = value;
    else (conditions[field] ??= {})[op] = value;
  }
  return conditions;
}

export function compile(catalog, state) {
  const rules = [];
  const cache = {};
  const styles = (kind = '') => (cache[kind] ??= effectiveStyles(state, kind));
  const tierName = id => TIERS.find(t => t.id === id).name;

  for (const pick of state.picks) {
    emit(rules, pick.tier, `My pick: ${pick.label || pick.code}`, pickConditions(pick), state, styles, pick.effects, pickTint(catalog, pick), pickBeam(catalog, pick));
  }
  // Rules kept from a filter the builder did not make, exactly as they were.
  rules.push(...(state.imported?.rules ?? []));

  for (const category of catalog) {
    // Gold under the chosen amount: hidden before the Gold row shows the rest. Pyre reads a pile's amount as its quantity.
    const gold = category.groups.find(g => g.id === 'gold');
    if (gold && goldOf(state) > 0 && tierOf(gold, state) !== 'HIDE') {
      rules.push({ hide: { ruleName: `${category.label}: Gold under ${goldOf(state)}`, conditions: { code: 'gld', quantity: { lt: goldOf(state) } } } });
    }
    // Code groups never overlap each other, so merge their items per tier (and extra conditions) to keep the file short.
    const byTier = new Map();
    const flush = () => {
      for (const { tier, also, look, tint, codes } of byTier.values()) {
        for (const part of chunk([...new Set(codes)], MAX_VALUES)) {
          emit(rules, tier, `${category.label}: ${tierName(tier)}${look ? ' · own look' : ''}`, { code: part.length === 1 ? part[0] : part, ...also }, state, styles, look, tint, category.beam);
        }
      }
      byTier.clear();
    };
    for (const group of category.groups) {
      if (group.codes) {
        for (const code of group.codes) {
          const tier = itemTierOf(group, code, state);
          let also = alsoOf(group, state);
          // A level hiding a base row leaves ethereal ones to the White bases rows; the player's own Hide takes all.
          const preset = !(group.id in state.overrides) && !(itemKey(group, code) in (state.itemOverrides ?? {}));
          if (tier === 'HIDE' && preset && group.opts && also.ethereal === undefined) also = { ...also, ethereal: false };
          const look = tier === 'HIDE' ? null : entryLook(state, group, code, tier);
          const tint = tier === 'HIDE' ? undefined : group.look;
          const key = tier + JSON.stringify(also ?? {}) + JSON.stringify(look) + tint;
          if (!byTier.has(key)) byTier.set(key, { tier, also, look, tint, codes: [] });
          byTier.get(key).codes.push(code);
        }
      } else {
        flush(); // rows above a condition row stay above it
        const tier = tierOf(group, state);
        // Preset +2 hides must leave ethereal bases to their socket and base rules.
        const keepEth = tier === 'HIDE' && !(group.id in state.overrides) && ['skill-2', 'amazon-2'].includes(group.id);
        const when = keepEth ? { ...group.when, ethereal: false } : group.when;
        emit(rules, tier, `${category.label}: ${group.label}`, when, state, styles, entryLook(state, group, undefined, tier), group.look, category.beam);
      }
    }
    flush();
  }

  const filter = { ...state.extra, version: 3, rules };
  if (state.name?.trim()) return { name: state.name.trim(), ...filter };
  return filter;
}

/* ---------- evaluation (simulator) ---------- */

// Every item type an item belongs to, by code and by name, following itemtypes.txt parents.
function typesOf(code, data) {
  const item = data.misc[code] ?? data.bases[code];
  const seen = new Set();
  const walk = t => {
    if (!t || seen.has(t) || !data.types[t]) return;
    seen.add(t);
    data.types[t].p.forEach(walk);
  };
  walk(item?.t);
  return new Set([...seen, ...[...seen].map(t => data.types[t].n)]);
}

const list = v => (Array.isArray(v) ? v : [v]);
const num = (test, value) => Boolean(test) && typeof test === 'object' && Object.entries(test).every(([op, n]) =>
  op === 'eq' ? value === n : op === 'gt' ? value > n : op === 'gte' ? value >= n : op === 'lt' ? value < n : op === 'lte' || op === 'max' ? value <= n : op === 'min' && value >= n);

function statMatches(spec, facts, data) {
  const { id, stat = id, param, layer, skill, tab, value, class: cls, ...bounds } = spec;
  const compare = n => num(bounds, n) && (value === undefined || num(value, n));
  const read = id => facts.find(f => f.id === id && !f.layer)?.value ?? 0;
  const res = [39, 41, 43, 45].map(read);
  switch (String(stat).toLowerCase()) {
    case 'allresist': case 'allres': return compare(Math.min(...res));
    case 'anyresist': case 'anyres': return compare(Math.max(...res));
    case 'totalresist': case 'totalres': return compare(res.reduce((a, b) => a + b));
    case 'enhanceddamage': case 'ed': return compare(Math.max(read(17), read(18)));
  }
  const key = typeof stat === 'number' ? stat : Number(Object.keys(data.stats).find(k => data.stats[k] === stat));
  if (!Number.isInteger(key)) return false;
  const rows = facts.filter(f => f.id === key);
  const layers = param ?? layer ?? skill ?? tab ?? cls;
  if (layers == null) return rows.length ? rows.some(f => compare(f.value)) : compare(0);
  return list(layers).some(l => {
    let index = Number(l);
    if (typeof l === 'string' && !Number.isInteger(index)) {
      const norm = s => s.toLowerCase().replace(/[^a-z0-9]/g, '');
      const catalog = key === 83 ? data.classes : key === 188 ? data.tabs : data.skills;
      index = Number(Object.keys(catalog).find(k => {
        const name = key === 83 || key === 188 ? catalog[k] : catalog[k][1];
        return norm(name) === norm(l) || (key === 83 && norm(name).slice(0, 3) === norm(l));
      }));
    }
    return Number.isInteger(index) && compare(rows.find(f => (f.layer ?? 0) === index)?.value ?? 0);
  });
}

function statsMatch(want, item, data) {
  if (!item.identified && !visibleBase(item)) return false;
  if (!want) return false;
  const tests = Array.isArray(want) ? want : Object.entries(want).map(([stat, test]) =>
    typeof test === 'boolean' ? (test ? { stat, gte: 1 } : { stat, eq: 0 }) : { stat, ...test });
  return tests.every(test => test && statMatches(test, item.stats ?? [], data));
}

export const visibleBase = item => ['inferior', 'normal', 'superior'].includes(item.rarity) || item.code === 'gld';

export function matches(conditions = {}, item, data) {
  const base = data.bases[item.code];
  for (const [key, want] of Object.entries(conditions)) {
    if (key === 'stats' && !statsMatch(want, item, data)) return false;
    if (key === 'identified' && (visibleBase(item) || Boolean(item.identified)) !== want) return false;
    if (key === 'baseName' && !list(want).includes(base?.n)) return false;
    if (['itemLevel', 'sellPrice'].includes(key) && !num(want, item[key])) return false;
    if (key === 'code' && !list(want).includes(item.code)) return false;
    if (key === 'itemType') { const types = typesOf(item.code, data); if (!list(want).some(t => types.has(t))) return false; }
    if (key === 'rarity' && !list(want).includes(item.rarity)) return false;
    if (key === 'tier' && (!base || !list(want).includes(base.tier))) return false;
    if (key === 'ethereal' && Boolean(item.ethereal) !== want) return false;
    if (key === 'sockets' && !num(want, item.sockets ?? 0)) return false;
    if (key === 'quantity' && !num(want, item.gold ?? item.quantity ?? 1)) return false;
  }
  return true;
}

// Returns { rule, index, visible } for the first matching rule, or the plugin default (shown, unstyled).
export function evaluate(filter, item, data) {
  const index = filter.rules.findIndex(r => matches((r.show ?? r.hide).conditions, item, data));
  if (index < 0) return { rule: null, index, visible: true };
  const r = filter.rules[index];
  return { rule: r.show ?? r.hide, index, visible: Boolean(r.show) };
}
