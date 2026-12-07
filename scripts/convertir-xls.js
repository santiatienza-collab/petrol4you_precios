// Convierte el Excel de precios del Geoportal (preciosEESS_es.xls) al formato JSON del servicio REST del Ministerio.
// Uso: node convertir-xls.js entrada.xls salida/   -> salida/precios.json.gz y salida/meta.json
// El Excel no trae el identificador oficial (IDEESS): se toma de scripts/ids.json (cruce por coordenadas y dirección con datos reales del servicio);
// si una estación no está ahí se genera uno propio con prefijo "X".
const X = require('xlsx'), fs = require('fs'), zlib = require('zlib');
const [, , input, outDir] = process.argv;
const wb = X.readFile(input);
const r = X.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, raw: false, defval: '' });
const fecha = r[0][1];
const hi = r.findIndex(x => x[0] === 'Provincia');
if (hi < 0) { console.error('Cabecera no encontrada'); process.exit(1); }
const h = r[hi].map(s => String(s).trim());
const ix = n => { const i = h.indexOf(n); if (i < 0) { console.error('Falta columna ' + n); process.exit(1); } return i; };
const c = {
  prov: ix('Provincia'), mun: ix('Municipio'), loc: ix('Localidad'), cp: ix('Código postal'), dir: ix('Dirección'),
  lon: ix('Longitud'), lat: ix('Latitud'), g95: ix('Precio gasolina 95 E5'), g95p: ix('Precio gasolina 95 E5 Premium'),
  g98: ix('Precio gasolina 98 E5'), da: ix('Precio gasóleo A'), dp: ix('Precio gasóleo Premium'),
  glp: ix('Precio gases licuados del petróleo'), rot: ix('Rótulo'), hor: ix('Horario'),
};
let ids = {};
try { ids = JSON.parse(fs.readFileSync(__dirname + "/ids.json", "utf8")); } catch (e) { console.error("Sin ids.json: se usarán identificadores propios"); }
const seen = new Set(), list = [];
for (const row of r.slice(hi + 1)) {
  if (!row[c.lat]) continue;
  const base = ids[row[c.lat] + '|' + row[c.lon] + '|' + row[c.dir]] || ('X' + row[c.lat] + '|' + row[c.lon] + '|' + row[c.rot]);
  let k = base, n = 1; while (seen.has(k)) k = base + '#' + (++n); seen.add(k);
  list.push({
    IDEESS: k, 'Rótulo': row[c.rot], 'Dirección': row[c.dir], Localidad: row[c.loc], Municipio: row[c.mun], Provincia: row[c.prov],
    'C.P.': row[c.cp], Horario: row[c.hor], Latitud: row[c.lat], 'Longitud (WGS84)': row[c.lon],
    'Precio Gasoleo A': row[c.da], 'Precio Gasoleo Premium': row[c.dp], 'Precio Gasolina 95 E5': row[c.g95],
    'Precio Gasolina 95 E5 Premium': row[c.g95p], 'Precio Gasolina 98 E5': row[c.g98], 'Precio Gases licuados del petróleo': row[c.glp],
  });
}
if (list.length < 5000) { console.error('Solo ' + list.length + ' estaciones'); process.exit(1); }
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(outDir + '/precios.json.gz', zlib.gzipSync(JSON.stringify({ Fecha: fecha + ':00', ListaEESSPrecio: list, ResultadoConsulta: 'OK' }), { level: 9 }));
fs.writeFileSync(outDir + '/meta.json', JSON.stringify({ actualizado: new Date().toISOString(), fechaMinisterio: fecha, estaciones: list.length, origen: 'xls-geoportal' }) + '\n');
console.log('Estaciones: ' + list.length);
