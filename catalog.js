// What the builder lets players tier, in rule order: earlier groups win over later ones.
// Each group has a default tier `t` and optional strictness steps `s` ({level: tier}, applied from that level up).

// `B` keeps the id it had when it was the third tier, so saved filters still load.
export const TIERS = [
  { id: 'S', name: 'Chase', hint: 'Loudest sound, big minimap star, bright box' },
  { id: 'A', name: 'High Value', hint: 'Sound, minimap icon, coloured box' },
  { id: 'N', name: 'Notable', hint: 'Soft sound, small minimap icon, coloured border' },
  { id: 'B', name: 'Good', hint: 'Coloured border, small minimap dot' },
  { id: 'SHOW', name: 'Show', hint: 'Normal label, no extras' },
  { id: 'HIDE', name: 'Hide', hint: 'No label on the ground. Hold Ctrl to pick it up anyway' },
];

// Levels follow HiimFilter's standard Hiim.filter (github.com/Maaaaaarrk/HiimFilter-PD2-Filter), whose own
// level numbers are about: Starter 1, Regular 3, Semi strict 4, Strict 5, Very strict 7, Ultra strict 8, Endgame 9.
// `gold`: piles under this amount are hidden unless the player picks their own.
export const LEVELS = [
  {
    name: 'Starter', tag: 'Everything', gold: 0, who: 'A fresh character, Normal difficulty, or anyone who wants to see every drop.',
    text: 'Nothing is hidden. Valuable drops still get borders, sounds and minimap icons, so the good stuff stands out from the clutter. Use it while you still need potions, scrolls, ammo and any gear with stats.',
  },
  {
    name: 'Regular', tag: 'Light cleanup', gold: 1000, who: 'Most of Nightmare, and anyone farming early Hell.',
    text: 'Hides potions below super, utility potions, scrolls, keys, ammo, gems below flawless, inferior items, plain normal-tier bases, magic normal-tier gear, magic rings and gold piles under 1,000. Every rune, unique and set item still shows.',
  },
  {
    name: 'Semi strict', tag: 'Moderate', gold: 1000, who: 'Settled into Hell, still gearing up.',
    text: 'Also hides magic exceptional gear, rare normal-tier gear, plain exceptional and socketed normal-tier bases, and unrated or unlisted uniques and set items (elite uniques still show).',
  },
  {
    name: 'Strict', tag: 'Medium', gold: 5000, who: 'Hell difficulty and early maps, once your gear is mostly set.',
    text: 'Also hides magic amulets, magic elite gear, rare exceptional gear, socketed exceptional bases, non-elite uniques rated below zero stars and gold under 5,000.',
  },
  {
    name: 'Very strict', tag: 'Heavy', gold: 10000, who: 'Mapping and boss farming with a finished build.',
    text: 'Also hides small rejuvenation potions, magic large charms, super healing and mana potions, plain elite and ethereal exceptional bases, other elite uniques, uniques and set items rated one star or less and gold under 10,000.',
  },
  {
    name: 'Ultra strict', tag: 'Very heavy', gold: 10000, who: 'Fast map farming, where only a good drop is worth the stop.',
    text: 'Also hides runes below Lem, flawless gems except skulls, magic circlets, rare rings, superior and socketed elite bases, most runeword weapon, class item, torso and shield bases (ethereal ones still show), and two-star uniques and set items.',
  },
  {
    name: 'Endgame', tag: 'Valuables only', gold: 10000, who: 'High-tier maps and ubers, where screens fill with loot.',
    text: 'Mostly valuables stay. Also hides perfect gems, flawless skulls, rare elite gear, set rings and amulets, and elite helm and paladin shield runeword bases. Full rejuvenation potions and every map, orb and uber piece always show.',
  },
];

// Saved settings keep the level's position. Before v2 there were five: Semi strict and Ultra strict moved the later ones.
export const upgradeLevel = raw => (raw.v === 2 ? raw.level : [0, 1, 3, 4, 6][raw.level]);

// Rows split off since five levels: a choice made on the old row carries to the new one.
const SPLIT = [['rare-jewelry', 'rare-ring'], ['magic-jewelry', 'magic-ring'], ['gem-perfect', 'gem-skull'], ['gem-flawless', 'gem-skl']];
export function upgradeRows(raw, rows = {}) {
  const out = { ...rows };
  if (raw.v !== 2) for (const [from, to] of SPLIT) if (from in out) out[to] = out[from];
  return out;
}

// Value ratings by base code from HiimFilter's builderfilter/data/unique-set-tiers.json (market-based stars):
// a base takes the best rating of any unique (or set item) on it, ethereal or not, as one Pyre row covers both.
// shortcut: copied snapshot, re-copy when market values drift or the mod adds items; unlisted bases hide from Semi strict (elite uniques
// from Very strict), though some may be items Hiim does not know.
const UNIQUE_STARS = {
  '4': '6lw 6ws 7b7 7b8 7bk 7bl 7cr 7gd 7gm 7gw 7p7 7s8 7sr 7wa 7wc 7wh 7ws 8ls 8ws 9ls aar am5 amd ame amf aqv3 ci3 drd dre obe pa9 pab pac paf uar uh9 uhc uhg uhm ulc umc umg urn usk utg utp uts uul uvg xh9 xhb xow xtb xtg xvb ztb',
  '3': '6bs 7gi 7lw 7pa 7tw 7xf 8mx 8rx 9gm 9la 9s8 bae ci2 cqv3 dr6 dra drc ned nef neg obf pae tbt tgl uap ulm umb ung uow upl urg urs ush uuc uui uvc xea xhm xhn xlb xlt xmb xsh zhb zlb zvb',
  '2': '6cs 6rx 6sw 7bw 7fl 7gs 7ts 8hx 9bw 9di 9fc 9gw 9m9 9tw 9wc 9wn ama amb amc aqv2 ba6 ba7 baa bad baf cqv2 drb gsd kit ltp mbt nee oba obc obd tbl uhb uhl uit ulb uld ulg upk utu uvb xap xcl xhg xld xlg xmg xpl xth xtp xul xvg',
  '1': '6l7 72a 7br 7bt 7dg 7di 7fb 7ls 7ta 7wb 7yw 8cs 8s8 9gd bac brs cap drf fhl gix hgl mgl nea vgl xar xkp xrn xui',
  '0': '7m7 7vo 8cb 9kr kri lbb uml vbt xts',
  'none': '7sm 8lb 8sw 9b9 9fl 9sr dgr lgl',
  'unrated': 'cbw dr2 flb fld gma gth hbt mau stu wax wst',
};
const SET_STARS = {
  '4': 'lbt',
  '3': '7ws xmg',
  '2': '6cs lgl ne9 stu tow uar ucl ulg utc vbt xap xar xhm',
  '1': '7m7 7qr 9mt ci3 dr8 mbl oba paf uhm uld urn uth uul xh9 xlb xmb xrs xsk xul xvg',
  '0': '7ma amc ba5 ci0 ult uts xhb xhg xtb xtg zhb zmb zvb',
  'unrated': 'lbl vgl',
};

const range = (prefix, from, to, pad = 2) =>
  Array.from({ length: to - from + 1 }, (_, i) => prefix + String(from + i).padStart(pad, '0'));

// Rune bands, highest first: [id, label, from, to, tier, strictness steps]. Rune numbers: El 1 ... Zod 33.
const RUNE_BANDS = [
  ['runes-high', 'High runes', 28, 33, 'S', {}],
  ['runes-upper', 'Upper mid runes', 23, 27, 'A', {}],
  ['runes-mid', 'Mid runes', 20, 22, 'N', {}],
  ['runes-lmid', 'Lower mid runes', 15, 19, 'B', { 5: 'HIDE' }],
  ['runes-low', 'Low runes', 9, 14, 'SHOW', { 5: 'HIDE' }],
  ['runes-start', 'Starter runes', 1, 8, 'SHOW', { 5: 'HIDE' }],
];

const gem = (q, codes) => codes.map(c => q + c);
const GEM_COLORS = ['v', 'y', 'b', 'g', 'r', 'w'];

export function buildCatalog(data) {
  const name = code => data.misc[code]?.n ?? data.bases[code]?.n ?? code;
  const codes = (id, label, list, t, s = {}, look = 'normal') => ({ id, label, codes: list, t, s, look });
  const when = (id, label, conditions, t, s = {}, look = 'normal', sample) => ({ id, label, when: conditions, t, s, look, sample });
  const mapsOf = type => Object.keys(data.misc).filter(c => data.misc[c].t === type);
  // Every map is Notable; `own` is the row's built-in look, under the player's own.
  const maps = (type, label) => ({ ...codes(type, label, mapsOf(type), 'N'), own: { sound: 'Filter04' } });
  // One rarity on a list of bases: one item per base, named after the uniques or set items on it.
  const rated = (id, label, list, rarity, t, s) => ({ ...codes(id, label, list, t, s, rarity), rarity });
  const stars = (list, keep = () => true) => list.split(' ').filter(keep);
  const belowElite = c => data.bases[c]?.tier !== 'elite';
  // Bases carrying a unique (or set item) that none of the `taken` lists covers.
  const rest = (names, taken, keep = () => true) => {
    const used = new Set(taken.flatMap(l => l.split(' ')));
    return Object.keys(names).filter(c => data.bases[c] && keep(c) && !used.has(c)); // rings, charms and the like have their own rows
  };
  // Runeword bases: by default white or superior, with at least the sockets the usual runewords need.
  // Players can change rarity, socket range and ethereal per row (compile.js alsoOf). Other bases fall through to White bases.
  const taken = new Set();
  const base = (id, label, list, sockets, t, s = {}) => {
    list.forEach(c => taken.add(c));
    return { ...codes(id, label, list, t, s, 'gray'), opts: { rarity: 'both', min: sockets, max: 0, eth: 'any' } };
  };
  const family = (id, label, types, sockets, t, s) => base(id, label,
    Object.keys(data.bases).filter(c => data.bases[c].tier === 'elite' && types.includes(data.bases[c].t) && !taken.has(c)), sockets, t, s);

  const categories = [
    {
      id: 'runes', label: 'Runes', beam: '#ff8c00', blurb: 'Runes in bands from Zod down to El. Expand a band to tier single runes.',
      groups: RUNE_BANDS.map(([id, label, from, to, t, s]) => {
        const list = Array.from({ length: to - from + 1 }, (_, i) => 'r' + String(to - i).padStart(2, '0')); // highest first
        const short = c => name(c).replace(/ Rune$/, '');
        return codes(id, `${label} (${short(list[0])} to ${short(list.at(-1))})`, list, t, s, 'rune');
      }),
    },
    {
      id: 'currency', label: 'Orbs & currency', beam: '#00dcff', blurb: 'PD2 crafting currency: orbs, shards, puzzle pieces and infusions.',
      groups: [
        codes('cur-pinnacle', 'Pinnacle currency', ['lbox', 'cwss'], 'S', {}, 'crafted'),
        codes('cur-map', 'Map orbs', ['upmp', 'fort', 'scou'], 'A', {}, 'crafted'),
        codes('cur-orbs', 'Crafting orbs', ['upma', 'imra', 'rera', 'imma', 'imrn'], 'A', {}, 'crafted'),
        codes('infused', 'Infused orbs', ['irma', 'irrn', 'irra', 'rrra', 'urma'], 'A', {}, 'crafted'),
        codes('wss', 'Worldstone and Catalyst shards', ['wss', 'iwss'], 'A', {}, 'crafted'),
        codes('cur-mats', 'Larzuk, Horadrim and uber materials', ['cm2f', 'lpp', 'scrb', 'rkey', 'toa'], 'A', {}, 'crafted'),
        codes('crft', 'Craft infusions', ['crfb', 'crfc', 'crfs', 'crfh', 'crfv', 'crfu', 'crfp'], 'B', {}, 'crafted'),
        codes('cur-minor', 'Malus and jewel fragments', ['lmal', 'jewf'], 'B', {}, 'crafted'),
        codes('elx', name('elx') + ' and ' + name('0sc'), ['elx', '0sc'], 'B'),
      ],
    },
    {
      id: 'ubers', label: 'Ubers & bosses', beam: '#ff2828', blurb: 'Keys, organs, essences and pinnacle boss pieces.',
      groups: [
        codes('dclone', 'Diablo Clone pieces', ['dcma', 'dcbl', 'dcho', 'dcso'], 'S', {}, 'unique'),
        codes('rathma', 'Rathma and Lilith pieces', ['rtma', 'rtmo', 'rtmv', 'llmr', 'lsvl'], 'S', {}, 'unique'),
        codes('navigator', name('rtp') + ' and ' + name('rid'), ['rtp', 'rid'], 'S', {}, 'unique'),
        // D2R's own Uber Ancients: the five statue drops open the Colossal Summit. PD2's relic, sigils and talisman are retired.
        codes('ancients', 'Uber Ancients fragments', range('ua', 1, 5, 1), 'A', {}, 'unique'),
        codes('lucion', 'Lucion pieces', ['luca', 'lucb', 'lucc', 'lucd'], 'A', {}, 'unique'),
        codes('ears', 'Corrupted ears', ['ivea', 'ivez', 'iveb', 'ived', 'iven', 'ivep', 'ives'], 'A', {}, 'unique'),
        codes('ukeys', 'Uber keys', ['pk1', 'pk2', 'pk3'], 'A', {}, 'unique'),
        codes('organs', 'Uber organs', ['dhn', 'bey', 'mbr'], 'A', {}, 'unique'),
        codes('shards', 'Worldstone fragments', range('xa', 1, 5, 1), 'A', {}, 'unique'),
        codes('essences', 'Essences', ['tes', 'ceh', 'bet', 'fed'], 'N', {}, 'unique'),
        codes('tokens', 'Defender, Protector and Guardian tokens', range('um', 1, 6, 1), 'B', {}, 'unique'),
        codes('std', name('std'), ['std'], 'B', {}, 'unique'),
      ],
    },
    {
      id: 'maps', label: 'Maps', beam: '#be5aff', blurb: 'Map drops by tier. Rarity does not change these rows.',
      groups: [
        maps('t3m', 'Tier 3 maps'),
        maps('t2m', 'Tier 2 maps'),
        maps('t1m', 'Tier 1 maps'),
      ],
    },
    {
      id: 'gems', label: 'Gems', blurb: 'All seven gem colours by quality.',
      groups: [
        codes('gem-perfect', 'Perfect gems', gem('gp', GEM_COLORS), 'B', { 6: 'HIDE' }),
        codes('gem-skull', name('skz'), ['skz'], 'B'),
        codes('gem-flawless', 'Flawless gems', ['gzv', 'gly', 'glb', 'glg', 'glr', 'glw'], 'SHOW', { 5: 'HIDE' }),
        codes('gem-skl', name('skl'), ['skl'], 'SHOW', { 6: 'HIDE' }),
        codes('gem-normal', 'Gems', [...gem('gs', GEM_COLORS), 'sku'], 'SHOW', { 1: 'HIDE' }),
        codes('gem-flawed', 'Flawed gems', [...gem('gf', GEM_COLORS), 'skf'], 'SHOW', { 1: 'HIDE' }),
        codes('gem-chipped', 'Chipped gems', [...gem('gc', GEM_COLORS), 'skc'], 'SHOW', { 1: 'HIDE' }),
      ],
    },
    {
      id: 'bonuses', label: 'Identified skill gear',
      blurb: 'Magic, rare and crafted rolls only. Unidentified drops keep their usual rules.',
      groups: [
        ...[[127, 2, 'all skills'], [83, 2, 'class skills'], [188, 3, 'one skill tab']].map(([id, gte, name]) =>
          when('bonus-' + id, '+' + gte + ' to ' + name, {
            rarity: ['magic', 'rare', 'crafted'], identified: true, stats: [{ id, gte }],
          }, 'A', { 4: 'N' }, 'magic', 'Amulet')),
      ],
    },
    {
      id: 'jewelry', label: 'Charms, jewels & jewelry', blurb: 'Rings, amulets, charms, jewels and circlets by rarity.',
      groups: [
        when('cs2', 'Sunder charms', { code: 'cs2' }, 'S', {}, 'unique', 'Grand Charm'),
        when('uniq-charm', 'Unique charms', { itemType: 'char', rarity: 'unique' }, 'S', {}, 'unique', 'Annihilus'),
        when('torch', 'Torches', { code: 'tch' }, 'S', {}, 'unique', 'Hellfire Torch'),
        when('cjw', 'Colossal jewels', { code: 'cjw' }, 'S', {}, 'unique', 'Colossal Jewel'),
        when('uniq-jewelry', 'Unique rings and amulets', { itemType: ['ring', 'amul'], rarity: 'unique' }, 'S', {}, 'unique', "The Stone of Jordan"),
        when('uniq-jewel', 'Unique jewels', { itemType: 'jewl', rarity: 'unique' }, 'S', {}, 'unique', 'Rainbow Facet'),
        when('set-jewelry', 'Set rings and amulets', { itemType: ['ring', 'amul'], rarity: 'set' }, 'N', { 4: 'B', 5: 'SHOW', 6: 'HIDE' }, 'set', "Tal Rasha's Adjudication"),
        when('rare-ring', 'Rare rings', { itemType: 'ring', rarity: 'rare' }, 'N', { 4: 'B', 5: 'HIDE' }, 'rare', 'Rare Ring'),
        when('rare-jewelry', 'Rare amulets and crafted rings and amulets', { itemType: ['ring', 'amul'], rarity: ['rare', 'crafted'] }, 'N', {}, 'rare', 'Rare Amulet'),
        when('rare-jewel', 'Rare and crafted jewels', { itemType: 'jewl', rarity: ['rare', 'crafted'] }, 'B', {}, 'rare', 'Rare Jewel'),
        when('rare-circlet', 'Rare and crafted circlets', { itemType: 'circ', rarity: ['rare', 'crafted'] }, 'B', {}, 'rare', 'Rare Diadem'),
        when('gc', 'Magic grand charms', { itemType: 'lcha', rarity: 'magic' }, 'N', {}, 'magic', 'Grand Charm'),
        when('sc', 'Magic small charms', { itemType: 'scha', rarity: 'magic' }, 'B', {}, 'magic', 'Small Charm'),
        when('lc', 'Magic large charms', { itemType: 'mcha', rarity: 'magic' }, 'SHOW', { 4: 'HIDE' }, 'magic', 'Large Charm'),
        when('magic-jewel', 'Magic jewels', { itemType: 'jewl', rarity: 'magic' }, 'SHOW', {}, 'magic', 'Jewel'),
        when('magic-circlet', 'Magic circlets', { itemType: 'circ', rarity: 'magic' }, 'SHOW', { 5: 'HIDE' }, 'magic', 'Circlet'),
        when('magic-ring', 'Magic rings', { itemType: 'ring', rarity: 'magic' }, 'SHOW', { 1: 'HIDE' }, 'magic', 'Ring'),
        when('magic-jewelry', 'Magic amulets', { itemType: 'amul', rarity: 'magic' }, 'SHOW', { 3: 'HIDE' }, 'magic', 'Amulet'),
      ],
    },
    {
      id: 'uniques', label: 'Uniques & sets', blurb: 'Equipment by the value of the best item on its base. A filter cannot tell two uniques on the same base apart.',
      groups: [
        // No base is in two rows: four to two stars, then every other elite unique, then the lower ratings.
        rated('u-4', 'Four-star uniques', stars(UNIQUE_STARS['4']), 'unique', 'S'),
        rated('u-3', 'Three-star uniques', stars(UNIQUE_STARS['3']), 'unique', 'A'),
        rated('u-2', 'Two-star uniques', stars(UNIQUE_STARS['2']), 'unique', 'N', { 4: 'B', 5: 'HIDE' }),
        rated('u-elite', 'Other elite uniques', rest(data.uniques, [UNIQUE_STARS['4'], UNIQUE_STARS['3'], UNIQUE_STARS['2']], c => !belowElite(c)), 'unique', 'B', { 4: 'HIDE' }),
        rated('u-1', 'One-star uniques', stars(UNIQUE_STARS['1'], belowElite), 'unique', 'B', { 4: 'HIDE' }),
        rated('u-0', 'Zero-star uniques', stars(UNIQUE_STARS['0'], belowElite), 'unique', 'B', { 4: 'HIDE' }),
        rated('u-none', 'Below zero-star uniques', stars(UNIQUE_STARS.none, belowElite), 'unique', 'SHOW', { 3: 'HIDE' }),
        rated('u-unrated', 'Unrated uniques', stars(UNIQUE_STARS.unrated, belowElite), 'unique', 'SHOW', { 2: 'HIDE' }),
        rated('u-new', 'Unlisted uniques', rest(data.uniques, Object.values(UNIQUE_STARS), belowElite), 'unique', 'B', { 2: 'HIDE' }),
        when('u-other', 'Any other unique', { rarity: 'unique' }, 'B', {}, 'unique', 'Unique item'),
        rated('s-4', 'Four-star set items', stars(SET_STARS['4']), 'set', 'A'),
        rated('s-3', 'Three-star set items', stars(SET_STARS['3']), 'set', 'N'),
        rated('s-2', 'Two-star set items', stars(SET_STARS['2']), 'set', 'B', { 4: 'SHOW', 5: 'HIDE' }),
        rated('s-1', 'One-star set items', stars(SET_STARS['1']), 'set', 'SHOW', { 4: 'HIDE' }),
        rated('s-0', 'Zero-star set items', stars(SET_STARS['0']), 'set', 'SHOW', { 4: 'HIDE' }),
        rated('s-unrated', 'Unrated set items', stars(SET_STARS.unrated), 'set', 'SHOW', { 2: 'HIDE' }),
        rated('s-new', 'Unlisted set items', rest(data.sets, Object.values(SET_STARS)), 'set', 'SHOW', { 2: 'HIDE' }),
        when('s-other', 'Any other set item', { rarity: 'set' }, 'SHOW', {}, 'set', 'Set item'),
      ],
    },
    {
      id: 'rolls', label: 'Skill rolls & bases',
      blurb: 'Visible bonuses only. Single-skill bonuses include staffmods from any source. These rows run before the general base rules.',
      groups: [
        ...[3, 2].flatMap(rank => {
          const white = { rarity: ['normal', 'superior'] };
          const tier = rank === 3 ? 'A' : 'N';
          const steps = rank === 3 ? { 6: 'N' } : { 2: 'B', 4: 'SHOW', 5: 'HIDE' };
          return [
            when('skill-' + rank, '+' + rank + ' caster, trap or buff skill', { ...white,
              stats: [{ id: 107, skill: [47, 58, 59, 64, 70, 74, 84, 92, 112, 117, 121, 122, 123, 149, 245, 248, 271, 276, 438], gte: rank }] },
              tier, steps, 'gray', 'Bone Wand'),
            when('amazon-' + rank, '+' + rank + ' Bow or Javelin skills', { ...white,
              itemType: ['abow', 'aspe', 'ajav'], stats: [{ id: 188, tab: [0, 2], gte: rank }] },
              tier, steps, 'gray', 'Grand Matron Bow'),
          ];
        }),
        // PD2R automagic group 304 tops out at 30 (Chromatic rolls 20-30).
        when('res-shield', 'Paladin shields with 25+ all resistances', { rarity: ['normal', 'superior'],
          itemType: 'ashd', stats: [{ stat: 'allResist', gte: 25 }] }, 'A', { 5: 'N' }, 'gray', 'Sacred Targe'),
        when('merc-four', 'Ethereal elite polearms and spears for Infinity or Insight', {
          rarity: ['normal', 'superior'], itemType: ['pole', 'spea'], tier: 'elite', ethereal: true, sockets: { eq: 4 },
        }, 'A', {}, 'gray', 'Thresher [4]'),
        when('hoto-flail', 'Four-socket Flail for Heart of the Oak', {
          rarity: ['normal', 'superior'], code: 'fla', sockets: { eq: 4 },
        }, 'N', { 3: 'B', 4: 'SHOW', 5: 'HIDE' }, 'gray', 'Flail [4]'),
      ],
    },
    {
      id: 'rwbases', label: 'Runeword & crafting bases',
      blurb: 'Elite white and superior bases with enough sockets for the usual runewords, plus magic bases for crafting. Bases with fewer sockets fall through to White bases.',
      groups: [
        base('rw-armor', 'Premier body armours', ['utp', 'uui', 'uea', 'urs', 'uar', 'uth', 'uld', 'uul', 'upl'], 3, 'A'),
        base('rw-pb', 'Phase Blades', ['7cr', '7cr2'], 5, 'A'),
        base('rw-zerk', 'Berserker Axes', ['7wa'], 5, 'A'),
        base('rw-monarch', 'Monarch, Aegis and Ward', ['uit', 'uow', 'uts'], 4, 'A'),
        family('rw-pala', 'Paladin shields', ['ashd'], 4, 'A', { 2: 'N', 4: 'B', 6: 'HIDE' }),
        family('rw-pole', 'Elite polearms and scythes', ['pole', 'sc9'], 4, 'A', { 5: 'N', 6: 'B' }),
        base('rw-diadem', 'Diadems and tiaras', ['ci3', 'ci2'], 2, 'A'),
        family('rw-helm', 'Elite helms', ['helm'], 2, 'N', { 4: 'B', 6: 'HIDE' }),
        family('rw-tors', 'Other elite body armours', ['tors'], 3, 'N', { 4: 'SHOW', 5: 'HIDE' }),
        family('rw-shield', 'Other elite shields', ['shie'], 2, 'N', { 4: 'SHOW', 5: 'HIDE' }),
        family('rw-class', 'Elite class items: orbs, heads, pelts, barbarian helms, grimoires', ['orb', 'head', 'pelt', 'phlm', 'grim'], 2, 'N', { 2: 'B', 4: 'SHOW', 5: 'HIDE' }),
        family('rw-sword', 'Elite swords', ['swor', '2hcs'], 4, 'N', { 3: 'B', 4: 'SHOW', 5: 'HIDE' }),
        family('rw-axe', 'Elite axes', ['axe'], 4, 'N', { 3: 'B', 4: 'SHOW', 5: 'HIDE' }),
        family('rw-bow', 'Elite bows and crossbows', ['bow', 'xbow', 'abow'], 4, 'N', { 3: 'B', 4: 'SHOW', 5: 'HIDE' }),
        family('rw-spear', 'Elite spears', ['spea', 'aspe'], 4, 'N', { 3: 'B', 4: 'SHOW', 5: 'HIDE' }),
        family('rw-blunt', 'Elite maces, hammers and clubs', ['mace', 'hamm', 'club'], 3, 'N', { 3: 'B', 4: 'SHOW', 5: 'HIDE' }),
        family('rw-caster', 'Elite staves, wands and scepters', ['staf', 'wand', 'scep'], 2, 'N', { 3: 'B', 4: 'SHOW', 5: 'HIDE' }),
        family('rw-claw', 'Elite claws', ['h2h2'], 3, 'N', { 3: 'B', 4: 'SHOW', 5: 'HIDE' }),
        family('rw-small', 'Elite daggers, javelins and throwing weapons', ['knif', 'tkni', 'taxe', 'jave', 'ajav'], 2, 'B', { 2: 'SHOW', 5: 'HIDE' }),
        when('craft-magic', 'Magic elite gloves, belts and boots', { itemType: ['glov', 'belt', 'boot'], rarity: 'magic', tier: 'elite' }, 'N', {}, 'magic', 'Vampirebone Gloves'),
      ],
    },
    {
      id: 'bases', label: 'White bases', blurb: 'Normal and superior gear for runewords and crafting.',
      groups: [
        when('eth-elite', 'Ethereal elite bases', { rarity: ['normal', 'superior'], tier: 'elite', ethereal: true }, 'A', { 4: 'N', 6: 'B' }, 'gray', 'Ethereal Thresher'),
        when('sock-elite', 'Socketed elite bases', { rarity: ['normal', 'superior'], tier: 'elite', sockets: { gte: 1 } }, 'N', { 3: 'B', 4: 'SHOW', 5: 'HIDE' }, 'gray', 'Monarch [4]'),
        when('sup-elite', 'Superior elite bases', { rarity: 'superior', tier: 'elite' }, 'SHOW', { 5: 'HIDE' }, 'normal', 'Superior Archon Plate'),
        when('elite', 'Plain elite bases', { rarity: 'normal', tier: 'elite' }, 'SHOW', { 4: 'HIDE' }, 'normal', 'Archon Plate'),
        when('eth-exc', 'Ethereal exceptional bases', { rarity: ['normal', 'superior'], tier: 'exceptional', ethereal: true }, 'SHOW', { 4: 'HIDE' }, 'gray', 'Ethereal Cryptic Axe'),
        when('sock-exc', 'Socketed exceptional bases', { rarity: ['normal', 'superior'], tier: 'exceptional', sockets: { gte: 1 } }, 'SHOW', { 3: 'HIDE' }, 'gray', 'Crystal Sword [4]'),
        when('exc', 'Plain exceptional bases', { rarity: ['normal', 'superior'], tier: 'exceptional' }, 'SHOW', { 2: 'HIDE' }, 'normal', 'Sharkskin Gloves'),
        when('sock-norm', 'Socketed normal bases', { rarity: ['normal', 'superior'], tier: 'normal', sockets: { gte: 1 } }, 'SHOW', { 2: 'HIDE' }, 'gray', 'Broad Sword [3]'),
        when('norm', 'Plain normal bases', { rarity: ['normal', 'superior'], tier: 'normal' }, 'SHOW', { 1: 'HIDE' }, 'normal', 'Short Sword'),
        when('inferior', 'Inferior items', { rarity: 'inferior' }, 'SHOW', { 1: 'HIDE' }, 'gray', 'Cracked Short Sword'),
      ],
    },
    {
      id: 'magic', label: 'Rare, crafted & magic gear', blurb: 'Weapons and armour with affixes.',
      groups: [
        when('crafted', 'Crafted gear', { rarity: 'crafted' }, 'N', {}, 'crafted', 'Crafted Gloves'),
        when('r-elite', 'Rare elite gear', { rarity: 'rare', tier: 'elite' }, 'SHOW', { 6: 'HIDE' }, 'rare', 'Rare Elite Helm'),
        when('r-exc', 'Rare exceptional gear', { rarity: 'rare', tier: 'exceptional' }, 'SHOW', { 3: 'HIDE' }, 'rare', 'Rare Exceptional Boots'),
        when('r-norm', 'Rare normal gear', { rarity: 'rare', tier: 'normal' }, 'SHOW', { 2: 'HIDE' }, 'rare', 'Rare Gloves'),
        when('m-elite', 'Magic elite gear', { rarity: 'magic', tier: 'elite' }, 'SHOW', { 3: 'HIDE' }, 'magic', 'Magic Monarch'),
        when('m-exc', 'Magic exceptional gear', { rarity: 'magic', tier: 'exceptional' }, 'SHOW', { 2: 'HIDE' }, 'magic', 'Magic Grim Shield'),
        when('m-norm', 'Magic normal gear', { rarity: 'magic', tier: 'normal' }, 'SHOW', { 1: 'HIDE' }, 'magic', 'Magic Buckler'),
      ],
    },
    {
      id: 'misc', label: 'Potions & misc', blurb: 'Potions, scrolls, keys, ammo and gold. Gold is always picked up, even when hidden.',
      groups: [
        codes('rvl', name('rvl'), ['rvl'], 'SHOW', {}, 'potion-r'),
        codes('rvs', name('rvs'), ['rvs'], 'SHOW', { 4: 'HIDE' }, 'potion-r'),
        codes('pot5', 'Super healing and mana potions', ['hp5', 'mp5'], 'SHOW', { 4: 'HIDE' }, 'potion-h'),
        codes('pot4', 'Greater healing and mana potions', ['hp4', 'mp4'], 'SHOW', { 1: 'HIDE' }, 'potion-h'),
        codes('pot-low', 'Minor, light and plain healing and mana potions', ['hp1', 'hp2', 'hp3', 'mp1', 'mp2', 'mp3'], 'SHOW', { 1: 'HIDE' }, 'potion-h'),
        codes('pot-util', 'Stamina, antidote and thawing potions', ['vps', 'yps', 'wms'], 'SHOW', { 1: 'HIDE' }),
        codes('scrolls', 'Town portal and identify scrolls', ['tsc', 'isc'], 'SHOW', { 1: 'HIDE' }),
        codes('tomes', 'Tomes', ['tbk', 'ibk'], 'SHOW', {}),
        codes('keys', 'Keys', ['key'], 'SHOW', { 1: 'HIDE' }),
        codes('ammo', 'Arrows and bolts', ['aqv', 'aqv2', 'aqv3', 'cqv', 'cqv2', 'cqv3'], 'SHOW', { 1: 'HIDE' }),
        codes('gold', 'Gold', ['gld'], 'SHOW', {}, 'gold'),
      ],
    },
  ];
  // Currency and uber pieces below Chase share one drop sound, whatever tier a row is moved to.
  const tierOwn = Object.fromEntries(['A', 'N', 'B'].map(t => [t, { sound: 'Filter02' }]));
  for (const c of categories) {
    c.groups = c.groups.filter(g => g.codes?.length !== 0);
    if (['currency', 'ubers'].includes(c.id)) c.groups = c.groups.map(g => ({ ...g, tierOwn }));
  }
  return categories;
}

// The game's own name colours. Looks keep them so a drop still reads as unique, set, rare and so on.
export const VANILLA = { unique: '#c7b377', set: '#1eff00', rare: '#ffff64', magic: '#7878ff', crafted: '#ffa800', rune: '#ffa800', gray: '#9a9a9a', normal: '#ffffff', superior: '#ffffff', inferior: '#9a9a9a', gold: '#ffffff', 'potion-r': '#e070e0', 'potion-h': '#ffffff' };

// Light beams, as in the shipped PD2R presets: a beam colour per rarity kind (compile.js KINDS), or the category's
// own `beam`, else the item's game colour. Every theme beams Chase, High Value and Notable drops by tier.
export const BEAMS = { unique: '#ffc828', set: '#1eff00', rare: '#ffff64', crafted: '#ffff64', magic: '#6e6eff', base: '#ffffff' };
// The shipped loot-filter.dll refuses the whole filter for a beam outside these sizes (each inclusive).
export const BEAM_LIMITS = { width: [2, 128], height: [10, 2160] };
export const TIER_BEAMS = { S: { color: 'item', width: 63, height: 610 }, A: { color: 'item', width: 51, height: 455 }, N: { color: 'item', width: 39, height: 330 } };

// Colour presets for Looks & sounds. A theme colour of 'item' is the item's own game colour and 'deep' a darker
// shade of it (compile.js paint). The Resurrected themes are built on those; the FilterBlade styles use the
// apex/A/B/C currency tier label colours of NeverSink's PoE filter styles (MIT, github.com/NeverSinkDev/NeverSink-Filter)
// for Chase/High Value/Notable/Good. NeverSink gives every style the same minimap icons; ours give each style
// its own shapes in its own palette. Player edits are layered on top of the chosen theme.
const icon = (shape, size, fill, border = '#ffffff') => ({ shape, size, fill, border });
const look = (border, background, sound, ic, text = '', bgAlpha = 0.85) => ({ text, border, background, bgAlpha, sound, icon: ic });
const plain = look('', '', '', null);
// Chase: pale box, dark item-colour text and border. High Value: item-colour box, pale text and border.
// Notable: item-colour border on `dark`. Good: dim border. `light` and `dark` are what tell themes apart.
const vanilla = (light, dark, sounds, icons) => ({
  S: look('deep', light, 'Filter06', icons[0], 'deep', 0.95),
  A: look(light, 'deep', sounds[0], icons[1], light, 0.95),
  N: look('item', dark, sounds[1], icons[2]),
  B: look('deep', '', '', icons[3]),
  SHOW: plain,
});

export const THEMES = [
  { id: 'resurrected', group: 'Resurrected', name: 'Resurrected', styles: vanilla('#ffffff', '#000000', ['Filter05', 'Filter07'],
    [icon('star', 24, '#ff4444'), icon('diamond', 18, '#ff9100'), icon('kite', 10, '#ffd24a'), icon('circle', 8, '#e6d278', '#000000')]) },
  { id: 'sanctuary', group: 'Resurrected', name: 'Sanctuary Gold', styles: vanilla('#ffeeb8', '#24170a', ['Filter04', 'Filter08'],
    [icon('star', 24, '#ffd24a'), icon('diamond', 18, '#e0a040'), icon('kite', 10, '#b99555'), icon('circle', 8, '#9d8a6a', '#000000')]) },
  { id: 'neon', group: 'Resurrected', name: 'Neon', styles: vanilla('#ffd9fb', '#1c0030', ['Filter05', 'Filter08'],
    [icon('star', 24, '#ff3df2'), icon('hexagon', 18, '#00e5ff'), icon('diamond', 10, '#7dff5a'), icon('circle', 8, '#8c7dff', '#000000')]) },
  { id: 'bloodmoon', group: 'Resurrected', name: 'Blood Moon', styles: vanilla('#ffd5c8', '#330000', ['Filter05', 'Filter09'],
    [icon('bullseye', 24, '#ff5a1f'), icon('diamond', 18, '#e02424'), icon('triangle', 10, '#ff7a3d'), icon('circle', 8, '#a04848', '#000000')]) },
  { id: 'frost', group: 'Resurrected', name: 'Frost', styles: vanilla('#d6f6ff', '#061a33', ['Filter04', 'Filter10'],
    [icon('spark', 24, '#9af3ff'), icon('diamond', 18, '#4aa8ff'), icon('hexagon', 10, '#4de0c0'), icon('circle', 8, '#7f9ab5', '#000000')]) },
  { id: 'minimal', group: 'Resurrected', name: 'Minimal', styles: {
    S: look('item', '', 'Filter06', icon('star', 18, '#ffffff', '#000000')),
    A: look('deep', '', 'Filter05', icon('circle', 13, '#bdbdbd', '#000000')),
    N: look('deep', '', '', icon('circle', 7, '#8a8a8a', '#000000')),
    B: look('', '', '', null),
    SHOW: plain } },
  { id: 'fb-classic', name: 'Classic', group: 'FilterBlade styles', styles: {
    S: look('#ff0000', '#ffffff', 'Filter06', icon('star', 24, '#ff4040', '#ffffff'), '#ff0000', 1.0),
    A: look('#ffffff', '#f05a23', 'Filter05', icon('diamond', 19, '#f05a23', '#ffffff'), '#ffffff', 1.0),
    N: look('#000000', '#f05a23', 'Filter07', icon('triangle', 12, '#f99619', '#000000'), '#000000', 1.0),
    B: look('#000000', '#f99619', '', icon('circle', 9, '#ffffff', '#000000'), '#000000', 1.0),
    SHOW: plain } },
  { id: 'fb-abyss', name: 'Abyss', group: 'FilterBlade styles', styles: {
    S: look('#ff0000', '#ffffff', 'Filter06', icon('bullseye', 24, '#ff2020', '#ffffff'), '#ff0000', 1.0),
    A: look('#ff0000', '#280005', 'Filter05', icon('hexagon', 19, '#ff4040', '#ffffff'), '#ff0000', 1.0),
    N: look('#90e538', '#002905', 'Filter07', icon('diamond', 12, '#90e538', '#000000'), '#90e538', 1.0),
    B: look('#90e538', '#141400', '', icon('circle', 9, '#6fae2a', '#000000'), '#90e538', 1.0),
    SHOW: plain } },
  { id: 'fb-alloy', name: 'Alloy', group: 'FilterBlade styles', styles: {
    S: look('#ff0000', '#ffffff', 'Filter06', icon('star', 24, '#ff2020', '#ffffff'), '#ff0000', 1.0),
    A: look('#ffffff', '#eab22b', 'Filter05', icon('square', 19, '#eab22b', '#ffffff'), '#ffffff', 1.0),
    N: look('#000000', '#eab22b', 'Filter07', icon('diamond', 12, '#eab22b', '#000000'), '#000000', 1.0),
    B: look('#000000', '#c9c0bb', '', icon('circle', 9, '#c9c0bb', '#000000'), '#000000', 1.0),
    SHOW: plain } },
  { id: 'fb-azurite', name: 'Azurite', group: 'FilterBlade styles', styles: {
    S: look('#0094ff', '#ffffff', 'Filter06', icon('spark', 24, '#0094ff', '#ffffff'), '#0094ff', 1.0),
    A: look('#ffffff', '#0094ff', 'Filter05', icon('diamond', 19, '#4fb3ff', '#ffffff'), '#ffffff', 1.0),
    N: look('#000000', '#82d6ff', 'Filter07', icon('kite', 12, '#82d6ff', '#000000'), '#000000', 1.0),
    B: look('#000000', '#82d6ff', '', icon('circle', 9, '#ffffff', '#000000'), '#000000', 1.0),
    SHOW: plain } },
  { id: 'fb-cobalt', name: 'Cobalt', group: 'FilterBlade styles', styles: {
    S: look('#ff0000', '#ffffff', 'Filter06', icon('star', 24, '#ff2020', '#ffffff'), '#ff0000', 1.0),
    A: look('#ffffff', '#b90078', 'Filter05', icon('hexagon', 19, '#e0189a', '#ffffff'), '#ffffff', 1),
    N: look('#ffffff', '#821ebe', 'Filter07', icon('diamond', 12, '#9b3ad8', '#000000'), '#ffffff', 1),
    B: look('#ffffff', '#3246be', '', icon('circle', 9, '#4a63e0', '#000000'), '#ffffff', 1),
    SHOW: plain } },
  { id: 'fb-crimson', name: 'Crimson', group: 'FilterBlade styles', styles: {
    S: look('#d71414', '#ffffff', 'Filter06', icon('bullseye', 24, '#ff3030', '#ffffff'), '#d71414', 1.0),
    A: look('#ffffff', '#d71414', 'Filter05', icon('diamond', 19, '#ff4b4b', '#ffffff'), '#ffffff', 1.0),
    N: look('#ffffff', '#970707', 'Filter07', icon('triangle', 12, '#c73030', '#000000'), '#ffffff', 1.0),
    B: look('#c7c7c7', '#970707', '', icon('circle', 9, '#c7c7c7', '#000000'), '#c7c7c7', 1.0),
    SHOW: plain } },
  { id: 'fb-elder', name: 'Elder', group: 'FilterBlade styles', styles: {
    S: look('#ff0000', '#ffffff', 'Filter06', icon('star', 24, '#ff2020', '#ffffff'), '#ff0000', 1.0),
    A: look('#ffaa78', '#280c0c', 'Filter05', icon('hexagon', 19, '#ffaa78', '#ffffff'), '#ffaa78', 1.0),
    N: look('#ffaa78', '#141400', 'Filter07', icon('kite', 12, '#ffaa78', '#000000'), '#ffaa78', 1.0),
    B: look('#f5c378', '#141400', '', icon('circle', 9, '#f5c378', '#000000'), '#f5c378', 1.0),
    SHOW: plain } },
  { id: 'fb-gaia', name: 'Gaia', group: 'FilterBlade styles', styles: {
    S: look('#ff0000', '#ffffff', 'Filter06', icon('spark', 24, '#ff2020', '#ffffff'), '#ff0000', 1.0),
    A: look('#ffffff', '#fa6e5a', 'Filter05', icon('diamond', 19, '#fa6e5a', '#ffffff'), '#ffffff', 1.0),
    N: look('#000000', '#fa6e5a', 'Filter07', icon('kite', 12, '#fa6e5a', '#000000'), '#000000', 1.0),
    B: look('#000000', '#e39b2c', '', icon('circle', 9, '#e39b2c', '#000000'), '#000000', 1.0),
    SHOW: plain } },
  { id: 'fb-lunaris', name: 'Lunaris', group: 'FilterBlade styles', styles: {
    S: look('#ff0000', '#ffffff', 'Filter06', icon('star', 24, '#ff2020', '#ffffff'), '#ff0000', 1.0),
    A: look('#ffffff', '#f05a23', 'Filter05', icon('chevron', 19, '#f05a23', '#ffffff'), '#ffffff', 1.0),
    N: look('#ff6400', '#530e0e', 'Filter07', icon('triangle', 12, '#ff6400', '#000000'), '#ff6400', 1.0),
    B: look('#ffcf84', '#4c330c', '', icon('circle', 9, '#ffcf84', '#000000'), '#ffcf84', 1.0),
    SHOW: plain } },
  { id: 'fb-necros', name: 'Necros', group: 'FilterBlade styles', styles: {
    S: look('#ff0000', '#ffffff', 'Filter06', icon('cross', 24, '#ff2020', '#ffffff'), '#ff0000', 1.0),
    A: look('#fcffff', '#d97f0a', 'Filter05', icon('diamond', 19, '#d97f0a', '#ffffff'), '#fcffff', 1.0),
    N: look('#fcffb4', '#d97f0a', 'Filter07', icon('kite', 12, '#fcffb4', '#000000'), '#fcffb4', 1.0),
    B: look('#fcffb4', '#928300', '', icon('circle', 9, '#c9b800', '#000000'), '#fcffb4', 1.0),
    SHOW: plain } },
  { id: 'fb-purple', name: 'Purple', group: 'FilterBlade styles', styles: {
    S: look('#ff0000', '#ffffff', 'Filter06', icon('star', 24, '#ff2020', '#ffffff'), '#ff0000', 1.0),
    A: look('#ffffff', '#f05a23', 'Filter05', icon('hexagon', 19, '#f05a23', '#ffffff'), '#ffffff', 1.0),
    N: look('#140028', '#f05a23', 'Filter07', icon('diamond', 12, '#f99619', '#000000'), '#140028', 1.0),
    B: look('#140028', '#f99619', '', icon('circle', 9, '#9b6bff', '#000000'), '#140028', 1.0),
    SHOW: plain } },
  { id: 'fb-vaal', name: 'Vaal', group: 'FilterBlade styles', styles: {
    S: look('#ff0000', '#ffffff', 'Filter06', icon('bullseye', 24, '#ff2020', '#ffffff'), '#ff0000', 1.0),
    A: look('#ffffff', '#be1e1e', 'Filter05', icon('triangleDown', 19, '#e03030', '#ffffff'), '#ffffff', 1.0),
    N: look('#000000', '#be1e1e', 'Filter07', icon('diamond', 12, '#ff5a3a', '#000000'), '#000000', 1.0),
    B: look('#000000', '#b44c3a', '', icon('circle', 9, '#b44c3a', '#000000'), '#000000', 1.0),
    SHOW: plain } },
  { id: 'fb-velvet', name: 'Velvet', group: 'FilterBlade styles', styles: {
    S: look('#ea57df', '#ffffff', 'Filter06', icon('star', 24, '#ea57df', '#ffffff'), '#ea57df', 1.0),
    A: look('#ffffff', '#ea57df', 'Filter05', icon('kite', 19, '#ea57df', '#ffffff'), '#ffffff', 1.0),
    N: look('#000000', '#ea57df', 'Filter07', icon('diamond', 12, '#c865f2', '#000000'), '#000000', 1.0),
    B: look('#000000', '#c865f2', '', icon('circle', 9, '#ffffff', '#000000'), '#000000', 1.0),
    SHOW: plain } },
];
