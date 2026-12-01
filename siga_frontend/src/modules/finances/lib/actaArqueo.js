// Acta de Arqueo y Cierre de Turno de Caja.
// Antes el botón «Cierre de Turno y Arqueo Conforme» solo mostraba un mensaje de éxito y no
// producía nada. Ahora genera el acta del día (cobros del turno por método de pago, con el
// detalle de cada comprobante) y la abre para imprimir o guardar en PDF.
import { imprimirActa } from '../../evaluation/lib/actaOficial';

const METODOS = [
  ['efectivo', 'Efectivo'],
  ['banco_nacion', 'Banco de la Nación'],
  ['yape_plin', 'Yape / Plin'],
  ['tarjeta_pos', 'Tarjeta POS'],
];

const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const soles = (n) => `S/ ${(Number(n) || 0).toFixed(2)}`;

const mismaFecha = (fechaHora, dia) => {
  const d = new Date(fechaHora);
  return !Number.isNaN(d.getTime())
    && d.getFullYear() === dia.getFullYear() && d.getMonth() === dia.getMonth() && d.getDate() === dia.getDate();
};

/** Cobros del día indicado (por defecto hoy), sin los anulados. */
export function cobrosDelDia(transactions, dia = new Date()) {
  return (transactions || []).filter(t => mismaFecha(t.fechaHora, dia) && !/anulad/i.test(t.estado || ''));
}

export function resumenPorMetodo(cobros) {
  const r = { efectivo: 0, banco_nacion: 0, yape_plin: 0, tarjeta_pos: 0, otros: 0, total: 0 };
  cobros.forEach(t => {
    const m = parseFloat(t.monto) || 0;
    if (r[t.metodoPagoId] !== undefined && t.metodoPagoId !== 'total') r[t.metodoPagoId] += m; else r.otros += m;
    r.total += m;
  });
  return r;
}

export function imprimirActaArqueo({ transactions, responsable, correo, institucion = 'IESTP Suiza' }) {
  const hoy = new Date();
  const cobros = cobrosDelDia(transactions, hoy);
  const r = resumenPorMetodo(cobros);
  const fecha = hoy.toLocaleDateString('es-PE', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' });
  const hora = hoy.toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' });

  const filasMetodo = METODOS.map(([id, nombre]) => `<tr><td>${nombre}</td><td class="num">${soles(r[id])}</td></tr>`).join('')
    + (r.otros ? `<tr><td>Otros métodos</td><td class="num">${soles(r.otros)}</td></tr>` : '');

  const filasCobros = cobros.length
    ? cobros.map((t, i) => {
      const alumno = t.estudianteNombre || [t.nombres, t.apellidos].filter(Boolean).join(' ');
      const h = new Date(t.fechaHora).toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' });
      const metodo = (METODOS.find(([id]) => id === t.metodoPagoId) || [null, t.metodoPagoId || '-'])[1];
      return `<tr><td>${i + 1}</td><td>${esc(h)}</td><td>${esc(t.codigoRecibo || '-')}</td><td>${esc(alumno)}<br><small>DNI ${esc(t.dni || '-')}</small></td><td>${esc(t.conceptoNombre || '-')}</td><td>${esc(metodo)}</td><td class="num">${soles(t.monto)}</td></tr>`;
    }).join('')
    : '<tr><td colspan="7" class="vacio">No se registraron cobros en este turno.</td></tr>';

  const html = `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Acta de Arqueo ${esc(hoy.toISOString().slice(0, 10))}</title>
<style>
  @page { size: A4; margin: 16mm; }
  body { font-family: Arial, Helvetica, sans-serif; color: #111; font-size: 11px; }
  h1 { font-size: 16px; text-align: center; margin: 0 0 2px; text-transform: uppercase; }
  h2 { font-size: 12px; margin: 16px 0 6px; text-transform: uppercase; border-bottom: 1px solid #333; padding-bottom: 2px; }
  .sub { text-align: center; color: #444; margin-bottom: 12px; }
  table { width: 100%; border-collapse: collapse; }
  th, td { border: 1px solid #999; padding: 4px 6px; vertical-align: top; }
  th { background: #eee; text-align: left; }
  .num { text-align: right; white-space: nowrap; }
  .total td { font-weight: bold; background: #f3f3f3; }
  .datos td { border: none; padding: 2px 0; }
  .vacio { text-align: center; color: #666; padding: 10px; }
  .firmas { display: flex; justify-content: space-around; margin-top: 60px; }
  .firma { width: 40%; text-align: center; border-top: 1px solid #111; padding-top: 4px; }
  small { color: #555; }
</style></head><body>
  <h1>${esc(institucion)}</h1>
  <div class="sub">Acta de Arqueo y Cierre de Turno de Caja</div>
  <table class="datos">
    <tr><td><b>Fecha:</b> ${esc(fecha)}</td><td><b>Hora de cierre:</b> ${esc(hora)}</td></tr>
    <tr><td><b>Responsable de turno:</b> ${esc(responsable || '-')}</td><td><b>Cuenta:</b> ${esc(correo || '-')}</td></tr>
    <tr><td><b>Comprobantes emitidos:</b> ${cobros.length}</td><td><b>Total recaudado:</b> ${soles(r.total)}</td></tr>
  </table>
  <h2>Resumen por método de pago</h2>
  <table><thead><tr><th>Método</th><th class="num">Importe</th></tr></thead>
    <tbody>${filasMetodo}<tr class="total"><td>Total del turno</td><td class="num">${soles(r.total)}</td></tr></tbody></table>
  <h2>Detalle de comprobantes</h2>
  <table><thead><tr><th>#</th><th>Hora</th><th>Comprobante</th><th>Estudiante</th><th>Concepto</th><th>Método</th><th class="num">Monto</th></tr></thead>
    <tbody>${filasCobros}</tbody></table>
  <p>Se deja constancia de que el efectivo y los comprobantes del turno fueron contados y conciliados con el registro del sistema.</p>
  <div class="firmas"><div class="firma">Responsable de Caja<br><small>${esc(responsable || '')}</small></div><div class="firma">V.° B.° Jefatura / Administración</div></div>
</body></html>`;

  imprimirActa(html);
  return { cobros: cobros.length, total: r.total };
}
