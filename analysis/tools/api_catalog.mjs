import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const ref = path.join(root, 'analysis', 'reference');
const outDir = path.join(root, 'analysis', 'inventory');
fs.mkdirSync(outDir, { recursive: true });

const files = [
  ['main', 'src/shared/service-proxies/service-proxies.ts'],
  ['light', 'src/shared/service-light/service-light.ts'],
  ['home', 'src/shared/service-home/service-home.ts'],
  ['monitor', 'src/shared/monitor/montior.ts'],
  ['outline', 'src/shared/service-outline/service-outline.ts'],
  ['code', 'src/shared/code/code.ts'],
];

function csvCell(value) {
  const s = String(value ?? '');
  return /[",\r\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
}

function writeCsv(name, headers, rows) {
  const lines = [headers, ...rows].map(row => row.map(csvCell).join(','));
  fs.writeFileSync(path.join(outDir, name), '\uFEFF' + lines.join('\r\n') + '\r\n', 'utf8');
}

function cleanType(t) {
  return String(t ?? '').replace(/\s+/g, ' ').trim();
}

const methodRows = [];
const proxyRows = [];
const dtoRows = [];
const enumRows = [];
const notes = [];

for (const [area, relFile] of files) {
  const text = fs.readFileSync(path.join(ref, relFile), 'utf8');
  const clean = text.replace(/^\uFEFF/, '');
  const classStarts = [...clean.matchAll(/^export\s+class\s+(\w+)\b[^{]*\{/gm)].map(m => ({
    name: m[1],
    start: m.index,
    bodyStart: m.index + m[0].length,
  }));
  for (let ci = 0; ci < classStarts.length; ci++) {
    const c = classStarts[ci];
    const next = classStarts[ci + 1]?.start ?? clean.length;
    const block = clean.slice(c.bodyStart, next);
    const isProxy = /@Injectable\(\)/.test(clean.slice(Math.max(0, c.start - 80), c.start))
      || /private\s+http\s*:\s*HttpClient/.test(block);

    if (isProxy) {
      const ctorBaseMatch = block.match(/this\.baseUrl\s*=\s*([^;]+);/);
      const ctorBase = ctorBaseMatch?.[1] ?? '';
      const defaultHost = /lightServiceBaseUrl/.test(ctorBase) ? 'lightServiceBaseUrl'
        : /remoteServiceBaseUrl/.test(ctorBase) ? 'remoteServiceBaseUrl'
        : /lightServiceBaseUrl/.test(clean.slice(Math.max(0, c.start - 5000), c.start)) && area === 'light'
          && !/ServicesMarkersService/.test(c.name) ? 'lightServiceBaseUrl'
        : area === 'monitor' ? 'videoServiceBaseUrl/localhost' : 'remoteServiceBaseUrl';
      const methods = [];
      const sigRe = /^ {2,8}([A-Za-z_$][\w$]*)\s*\(([^)]*)\)\s*:\s*([^\r\n{]+)\s*\{/gm;
      const ms = [...block.matchAll(sigRe)];
      for (let i = 0; i < ms.length; i++) {
        const m = ms[i];
        const method = m[1];
        if (method === 'constructor') continue;
        const bodyStart = m.index + m[0].length;
        const bodyEnd = ms[i + 1]?.index ?? Math.min(block.length, bodyStart + 9000);
        const body = block.slice(bodyStart, bodyEnd);
        const urlExpr = body.match(/let\s+url_\s*=\s*([^;\r\n]+)/)?.[1]?.trim() ?? '';
        const req = body.match(/this\.http\.request\(\s*["']([a-z]+)["']/i)?.[1]
          ?? body.match(/this\.http\.(get|post|put|delete|patch)\(/i)?.[1] ?? '';
        const url = urlExpr.replace(/^this\.baseUrl\s*\+\s*/, '');
        const host = /AppConsts\.lightServiceBaseUrl/.test(urlExpr) ? 'lightServiceBaseUrl'
          : /AppConsts\.remoteServiceBaseUrl/.test(urlExpr) ? 'remoteServiceBaseUrl'
          : /AppConsts\.VideoServiceBaseUrl|videoServiceBaseUrl/.test(urlExpr) ? 'videoServiceBaseUrl'
          : /127\.0\.0\.1/.test(urlExpr) ? 'hardcoded localhost:10006'
          : /AppConsts\./.test(urlExpr) ? (urlExpr.match(/AppConsts\.(\w+)/)?.[1] ?? 'AppConsts')
          : /this\.baseUrl/.test(urlExpr) ? defaultHost : 'other';
        methods.push({
          area, service: c.name, method, http: req.toUpperCase(), url: url.replace(/^["']|["']$/g, ''),
          urlExpr, host, returns: cleanType(m[3]), params: cleanType(m[2]),
        });
      }
      for (const mm of methods) methodRows.push([area, mm.service, mm.method, mm.http, mm.host, mm.url, mm.returns, mm.params]);
      const prefixes = [...new Set(methods.map(m => m.url.split('?')[0].split('/').slice(0, 2).join('/')))].slice(0, 5).join('; ');
      proxyRows.push([area, c.name, methods.length, prefixes, relFile]);
    } else {
      // DTO / enum declarations at module level
      const props = [...block.matchAll(/^ {4}(?:public\s+)?([A-Za-z_$][\w$]*)[!?]?\s*:\s*([^;=\r\n]+)/gm)]
        .map(m => `${m[1]}: ${cleanType(m[2])}`);
      if (props.length) {
        dtoRows.push([area, c.name, props.length, props.join('; '), relFile]);
      }
    }
  }

  for (const m of clean.matchAll(/^export\s+enum\s+(\w+)\s*\{([\s\S]*?)^\}/gm)) {
    const values = m[2].replace(/\r/g, '').split('\n').map(s => s.trim()).filter(s => s && !s.startsWith('//') && !s.startsWith('/*') && !s.startsWith('*'));
    enumRows.push([area, m[1], values.length, values.join(' ').slice(0, 1500), relFile]);
  }
}

writeCsv('api-methods.csv', ['area', 'service', 'method', 'http', 'host', 'url', 'returns', 'params'], methodRows);
writeCsv('api-proxies.csv', ['area', 'service', 'methodCount', 'prefixSamples', 'source'], proxyRows);
writeCsv('api-dtos.csv', ['area', 'dto', 'propertyCount', 'properties', 'source'], dtoRows);
writeCsv('api-enums.csv', ['area', 'enum', 'valueCount', 'values', 'source'], enumRows);

const stats = {
  generatedAt: new Date().toISOString(),
  proxyFiles: files.map(f => f[1]),
  proxyCount: proxyRows.length,
  methodCount: methodRows.length,
  dtoCount: dtoRows.length,
  enumCount: enumRows.length,
  byArea: Object.fromEntries(['main', 'light', 'home', 'monitor', 'outline', 'code'].map(area => {
    const ms = methodRows.filter(r => r[0] === area);
    return [area, {
      proxies: proxyRows.filter(r => r[0] === area).length,
      methods: ms.length,
      hosts: Object.fromEntries([...new Set(ms.map(r => r[4]))].map(h => [h, ms.filter(r => r[4] === h).length])),
    }];
  })),
  topServices: proxyRows.map(r => ({ area: r[0], service: r[1], methods: r[2] })).sort((a, b) => b.methods - a.methods).slice(0, 30),
};
fs.writeFileSync(path.join(outDir, 'api-summary.json'), JSON.stringify(stats, null, 2), 'utf8');
console.log(JSON.stringify(stats, null, 2));
