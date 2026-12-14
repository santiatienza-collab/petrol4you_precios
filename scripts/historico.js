// Añade al histórico la media diaria por provincia y combustible de la copia de precios actual.
// Uso: node historico.js precios.json.gz historico_previo.json.gz|- salida.json.gz
// Mismas reglas que la app: precios entre 0,5 y 4,0 €/l, media por provincia (en mayúsculas) y combustible estándar.
const fs = require('fs'), zlib = require('zlib');
const [, , preciosPath, prevPath, outPath] = process.argv;
const KEEP_DAYS = 400;
const FUELS = { DIESEL: 'Precio Gasoleo A', GASOLINE_95: 'Precio Gasolina 95 E5', GASOLINE_98: 'Precio Gasolina 98 E5', LPG: 'Precio Gases licuados del petróleo' };
const data = JSON.parse(zlib.gunzipSync(fs.readFileSync(preciosPath)));
const m = /^(\d{2})\/(\d{2})\/(\d{4})/.exec(data.Fecha || '');
if (!m) { console.error('Fecha no válida: ' + data.Fecha); process.exit(1); }
const day = Math.floor(Date.UTC(+m[3], +m[2] - 1, +m[1]) / 86400000);
let rows = [];
if (prevPath !== '-') rows = JSON.parse(zlib.gunzipSync(fs.readFileSync(prevPath))).rows;
rows = rows.filter(r => r.d !== day && r.d >= day - KEEP_DAYS);
const byProv = new Map();
for (const s of data.ListaEESSPrecio) {
  const p = (s.Provincia || '').trim().toUpperCase();
  if (!p) continue;
  if (!byProv.has(p)) byProv.set(p, []);
  byProv.get(p).push(s);
}
let added = 0;
for (const [p, list] of byProv) {
  for (const [f, key] of Object.entries(FUELS)) {
    const prices = list.map(s => parseFloat(String(s[key] || '').replace(',', '.'))).filter(v => v >= 0.5 && v <= 4.0);
    if (prices.length) { rows.push({ d: day, p, f, a: Math.round(prices.reduce((x, y) => x + y, 0) / prices.length * 1e4) / 1e4, n: prices.length }); added++; }
  }
}
if (added < 100) { console.error('Muy pocas filas nuevas: ' + added); process.exit(1); }
rows.sort((a, b) => a.d - b.d || a.p.localeCompare(b.p) || a.f.localeCompare(b.f));
fs.writeFileSync(outPath, zlib.gzipSync(JSON.stringify({ rows }), { level: 9 }));
console.log(`Día ${day}: ${added} filas nuevas, ${rows.length} en total`);
