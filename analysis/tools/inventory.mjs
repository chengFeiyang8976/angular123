import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const referenceSrc = path.join(root, 'analysis', 'reference', 'src');
const src = fs.existsSync(referenceSrc) ? referenceSrc : path.join(root, 'src');
const referencePrefix = path.relative(root, referenceSrc).replaceAll('\\', '/') + '/';
const outDir = path.join(root, 'analysis', 'inventory');
fs.mkdirSync(outDir, { recursive: true });

const EXCLUDED = new Set(['assets', 'metronic', 'node_modules', '.DS_Store']);

function walk(dir, acc = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (EXCLUDED.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, acc);
    else acc.push(full);
  }
  return acc;
}

function rel(p) {
  const value = path.relative(root, p).replaceAll('\\', '/');
  return referencePrefix !== './' && value.startsWith(referencePrefix)
    ? 'src/' + value.slice(referencePrefix.length)
    : value;
}

function csvCell(value) {
  const s = String(value ?? '');
  return /[",\r\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
}

function writeCsv(name, headers, rows) {
  const lines = [headers, ...rows].map(row => row.map(csvCell).join(','));
  fs.writeFileSync(path.join(outDir, name), '\uFEFF' + lines.join('\r\n') + '\r\n', 'utf8');
}

function lineAt(text, index) {
  return text.slice(0, index).split('\n').length;
}

function unique(arr) {
  return [...new Set(arr)];
}

const allFiles = walk(src);
const tsFiles = allFiles.filter(f => f.endsWith('.ts'));
const htmlFiles = allFiles.filter(f => f.endsWith('.html'));
const styleFiles = allFiles.filter(f => /\.(css|less|scss)$/.test(f));
const componentRows = [];
const serviceRows = [];
const signalRows = [];
const fileRows = [];
const zeroFiles = [];
const appConstRows = [];
const importRows = [];

const serviceMap = new Map();
const signalMap = new Map();

for (const file of tsFiles) {
  const buf = fs.readFileSync(file);
  const nulCount = buf.reduce((n, b) => n + (b === 0 ? 1 : 0), 0);
  const text = buf.toString('utf8');
  const lines = text.split(/\r?\n/).length;
  fileRows.push([rel(file), lines, buf.length, nulCount, nulCount === buf.length ? 'ZERO_FILLED' : nulCount ? 'CONTAINS_NUL' : 'OK']);
  if (nulCount) {
    zeroFiles.push({ file: rel(file), bytes: buf.length, nulCount, fullZero: nulCount === buf.length });
    continue;
  }

  const classMatches = [...text.matchAll(/export\s+class\s+(\w+)[^{]*\{/g)];
  for (const m of text.matchAll(/@(Component|Directive|Pipe)\s*\(\s*\{([\s\S]*?)\}\s*\)\s*(?:export\s+)?(?:default\s+)?class\s+(\w+)/g)) {
    const [, decorator, meta, className] = m;
    const selector = meta.match(/selector\s*:\s*['"`]([^'"`]*)['"`]/)?.[1] ?? '';
    const templateUrls = [...meta.matchAll(/templateUrl\s*:\s*['"`]([^'"`]*)['"`]/g)].map(x => x[1]);
    const styleUrls = [...meta.matchAll(/styleUrls\s*:\s*\[([\s\S]*?)\]/g)].flatMap(x => [...x[1].matchAll(/['"`]([^'"`]+)['"`]/g)].map(y => y[1]));
    const inlineTemplate = /template\s*:\s*[`'"]/.test(meta);
    componentRows.push([decorator, className, selector, rel(file), templateUrls.join(';'), styleUrls.join(';'), inlineTemplate ? 'inline' : '', lineAt(text, m.index)]);
  }

  for (const m of text.matchAll(/@(Injectable|NgModule)\s*\(\s*\{([\s\S]*?)\}\s*\)\s*(?:export\s+)?(?:default\s+)?class\s+(\w+)/g)) {
    const [, decorator, meta, className] = m;
    if (decorator === 'NgModule') {
      const imports = meta.match(/imports\s*:\s*\[([\s\S]*?)\]/)?.[1] ?? '';
      const providers = meta.match(/providers\s*:\s*\[([\s\S]*?)\]/)?.[1] ?? '';
      componentRows.push([decorator, className, '', rel(file), '', '', '', lineAt(text, m.index)]);
    }
  }

  for (const m of text.matchAll(/import\s*\{([\s\S]*?)\}\s*from\s*['"]([^'"]+)['"]/g)) {
    const names = m[1].split(',').map(s => s.trim().replace(/^type\s+/, '')).filter(Boolean);
    importRows.push({ file: rel(file), source: m[2], names, line: lineAt(text, m.index) });
  }

  const localVars = new Map();
  for (const m of text.matchAll(/(?:private|public|protected)?\s*(?:readonly\s+)?(_?[A-Za-z$][\w$]*)\s*:\s*([A-Za-z_][\w$]*(?:\.[A-Za-z_][\w$]*)*)\s*(?:[,)=;])/g)) {
    const [, variable, type] = m;
    if (!localVars.has(variable)) localVars.set(variable, new Set());
    localVars.get(variable).add(type);
  }
  for (const m of text.matchAll(/this\.([A-Za-z_$][\w$]*)\s*\.\s*([A-Za-z_$][\w$]*)\s*\(/g)) {
    const [, variable, method] = m;
    const types = localVars.get(variable);
    if (!types) continue;
    for (const type of types) {
      if (!/(ServiceProxy|Service|Helper|SignalrService|signalrService|SignalRService|Services|service)$/.test(type)) continue;
      if (['HttpClient', 'ChangeDetectorRef', 'NgZone'].includes(type)) continue;
      const key = `${type}.${method}`;
      if (!serviceMap.has(key)) serviceMap.set(key, { type, method, files: new Set(), vars: new Map() });
      const rec = serviceMap.get(key);
      rec.files.add(rel(file));
      if (!rec.vars.has(variable)) rec.vars.set(variable, new Set());
      rec.vars.get(variable).add(type);
    }
  }

  for (const m of text.matchAll(/\.on\(\s*['"`]([^'"`]+)['"`]\s*,/g)) {
    signalRows.push([rel(file), m[1], lineAt(text, m.index)]);
  }
  for (const m of text.matchAll(/\.invoke\(\s*['"`]([^'"`]+)['"`]/g)) {
    signalRows.push([rel(file), `invoke:${m[1]}`, lineAt(text, m.index)]);
  }
  for (const m of text.matchAll(/startConnection\s*\(\s*([^,)]+)/g)) {
    signalRows.push([rel(file), `hub:${m[1].trim()}`, lineAt(text, m.index)]);
  }
  for (const m of text.matchAll(/new\s+signalR\.HubConnectionBuilder\(\)[\s\S]{0,250}?\.withUrl\(\s*([^,)]+)/g)) {
    signalRows.push([rel(file), `hubUrl:${m[1].trim()}`, lineAt(text, m.index)]);
  }

  for (const m of text.matchAll(/AppConsts\.([A-Za-z_$][\w$]*)/g)) {
    appConstRows.push([rel(file), m[1], lineAt(text, m.index)]);
  }
}

for (const file of htmlFiles) {
  const buf = fs.readFileSync(file);
  const nul = buf.reduce((n, b) => n + (b === 0 ? 1 : 0), 0);
  fileRows.push([rel(file), buf.toString('utf8').split(/\r?\n/).length, buf.length, nul, nul === buf.length ? 'ZERO_FILLED' : nul ? 'CONTAINS_NUL' : 'OK']);
}
for (const file of styleFiles) {
  const buf = fs.readFileSync(file);
  const nul = buf.reduce((n, b) => n + (b === 0 ? 1 : 0), 0);
  fileRows.push([rel(file), buf.toString('utf8').split(/\r?\n/).length, buf.length, nul, nul === buf.length ? 'ZERO_FILLED' : nul ? 'CONTAINS_NUL' : 'OK']);
}

writeCsv('components.csv', ['decorator', 'class', 'selector', 'file', 'templateUrl', 'styleUrls', 'templateKind', 'line'], componentRows);
writeCsv('files.csv', ['file', 'lines', 'bytes', 'nulBytes', 'status'], fileRows);
writeCsv('signals.csv', ['file', 'event', 'line'], [...new Map(signalRows.map(r => [r.join('|'), r])).values()]);
writeCsv('appconsts-usage.csv', ['file', 'constant', 'line'], appConstRows);

const serviceUsage = [];
for (const rec of [...serviceMap.values()].sort((a, b) => `${a.type}.${a.method}`.localeCompare(`${b.type}.${b.method}`))) {
  serviceUsage.push([rec.type, rec.method, [...rec.files].join('; '), [...rec.vars.keys()].join(', ')]);
}
writeCsv('service-usage.csv', ['type', 'method', 'files', 'variables'], serviceUsage);

const moduleSummary = {
  generatedAt: new Date().toISOString(),
  sourceRoot: rel(src),
  counts: {
    filesScanned: allFiles.length,
    ts: tsFiles.length,
    html: htmlFiles.length,
    styles: styleFiles.length,
    zeroFilledTs: zeroFiles.filter(f => f.fullZero).length,
    zeroFilledOther: fileRows.filter(r => r[4] === 'ZERO_FILLED' && !r[0].endsWith('.ts')).length,
    components: componentRows.filter(r => r[0] === 'Component').length,
    directives: componentRows.filter(r => r[0] === 'Directive').length,
    pipes: componentRows.filter(r => r[0] === 'Pipe').length,
    modules: componentRows.filter(r => r[0] === 'NgModule').length,
    distinctServiceTypes: new Set(serviceUsage.map(r => r[0])).size,
    distinctServiceMethods: serviceUsage.length,
    signalEvents: [...new Map(signalRows.map(r => [r[1], r])).values()].length,
  },
  zeroFiles,
};
fs.writeFileSync(path.join(outDir, 'summary.json'), JSON.stringify(moduleSummary, null, 2), 'utf8');

console.log(JSON.stringify(moduleSummary.counts, null, 2));
