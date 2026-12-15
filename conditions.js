// Numeric layers keep similarly named skills and different classes' tabs separate.
const ranges = {
  itemLevel: [1, 99], quantity: [0, 4294967295], sellPrice: [0, 4294967295],
  stats: [-2147483648, 2147483647],
};
const within = (value, min, max) => Number.isInteger(value) && value >= min && value <= max;

export function validate(test) {
  const { field, stat, layer, op, value } = test;
  if (field === 'identified' && typeof value === 'boolean') return { field, value };
  if (!Object.hasOwn(ranges, field) || !Object.hasOwn(ops, op)) throw Error('Invalid comparison.');
  const [min, max] = ranges[field];
  if (!within(value, min, max)) throw Error(`Enter a whole number from ${min} to ${max}.`);
  if (field !== 'stats') return { field, op, value };
  const synthetic = ['allResist', 'anyResist', 'totalResist', 'enhancedDamage'].includes(stat);
  if (!(synthetic || within(stat, 0, 1023)) || (layer != null && (synthetic || !within(layer, 0, 65535)))) {
    throw Error('Invalid stat or layer.');
  }
  return { field, stat, layer, op, value };
}

const fields = {
  107: 'Single skill / staffmod', 83: 'Class skills', 188: 'Skill tab', 127: 'All skills',
  97: 'Non-class skill', stat: 'Other stat', itemLevel: 'Item level', quantity: 'Quantity',
  sellPrice: 'Sell price', identified: 'Identified', allResist: 'All resistances',
  totalResist: 'Total resistances', anyResist: 'Highest resistance', enhancedDamage: 'Enhanced damage',
};
const ops = { gte: '≥', eq: '=', lte: '≤', gt: '>', lt: '<' };
const names = (kind, data) => ({
  107: data.skills, 97: data.skills, 83: data.classes, 188: data.tabs, stat: data.stats,
})[kind];
const label = v => Array.isArray(v) ? [...new Set(v.filter(Boolean))].join(' / ') : v;
const entry = (id, v) => id + ' · ' + label(v);

export function lists(data, esc) {
  return ['107', '83', '188', 'stat'].map(kind =>
    `<datalist id="catalog-${kind}">${Object.entries(names(kind, data)).map(([id, v]) =>
      `<option value="${esc(entry(id, v))}"></option>`).join('')}</datalist>`).join('');
}

export function inputs(kind = '107', sample = false) {
  const lookup = ['107', '97', '83', '188', 'stat'].includes(kind);
  const options = (obj, selected) => Object.entries(obj).map(([k, text]) =>
    `<option value="${k}" ${k === selected ? 'selected' : ''}>${text}</option>`).join('');
  const kinds = sample ? Object.fromEntries(Object.entries(fields).filter(([k]) => Number(k) || k === 'stat')) : fields;
  return `<select aria-label="Property" data-kind>${options(kinds, kind)}</select>
    ${lookup ? `<input aria-label="Name or ID" placeholder="Name or ID" list="catalog-${kind === '97' ? '107' : kind}" data-id>` : ''}
    ${kind === 'stat' ? '<input aria-label="Optional layer" placeholder="Layer" type="number" min="0" max="65535" data-layer>' : ''}
    ${kind === 'identified' ? '<select data-value aria-label="Identified"><option>Yes</option><option>No</option></select>' :
      (sample ? '' : `<select aria-label="Comparison" data-op>${options(ops)}</select>`) +
      '<input aria-label="Value" data-value type="number" value="1" required>'}
    <button type="button" class="link-btn" data-append>${sample ? 'Set roll' : 'Add condition'}</button>`;
}

export function readTest(el, data) {
  const kind = el.querySelector('[data-kind]').value;
  const op = el.querySelector('[data-op]')?.value ?? 'eq';
  const raw = el.querySelector('[data-value]').value;
  if (kind === 'identified') return { field: kind, value: raw === 'Yes' };
  const value = raw === '' ? NaN : Number(raw);
  if (Object.hasOwn(ranges, kind) && kind !== 'stats') return validate({ field: kind, op, value });
  const catalog = names(kind, data);
  let stat = Number(kind) || kind, layer;
  if (catalog) {
    const q = el.querySelector('[data-id]').value.trim().toLowerCase();
    let hits = Object.entries(catalog).filter(([id, v]) => id === q || entry(id, v).toLowerCase() === q ||
      [].concat(v).slice(0, 2).some(n => n && n.toLowerCase() === q));
    if (hits.length > 1 && catalog === data.skills) {
      hits = hits.filter(([, [name, , cls]]) => cls && name.toLowerCase() === q);
    }
    if (hits.length !== 1) throw Error('Choose one matching name or ID from the list.');
    if (kind === 'stat') {
      stat = Number(hits[0][0]);
      const input = el.querySelector('[data-layer]');
      if (!input.checkValidity()) throw Error('Layer must be an integer from 0 to 65535.');
      if (input.value) layer = Number(input.value);
    } else layer = Number(hits[0][0]);
  }
  return validate({ field: 'stats', stat, layer, op, value });
}

export function describe({ field, stat, layer, op, value }, data) {
  const name = fields[stat ?? field] ?? data.stats[stat] ?? stat;
  const detail = layer == null ? '' : ' · ' + entry(layer, names(stat, data)?.[layer] ?? 'layer');
  return [name + detail, ops[op] ?? '=', value].join(' ');
}

export function append(tests, input) {
  const test = validate(input);
  if (test.field === 'stats') {
    if (tests.filter(t => t.field === 'stats').length >= 32) throw Error('Pyre supports 32 stat checks per rule.');
  } else if (tests.some(t => t.field === test.field && t.op?.slice(0, 2) === test.op?.slice(0, 2))) {
    throw Error('Remove the existing bound first.');
  }
  tests.push(test);
}
