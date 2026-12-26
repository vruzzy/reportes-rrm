// Recibos de pago semanales (formato "Recibo de pago por asimilados a salario") listos para imprimir.
// Se arman como una hoja HTML aparte y se mandan a imprimir; dos recibos por hoja carta.

const MESES = ['ENERO', 'FEBRERO', 'MARZO', 'ABRIL', 'MAYO', 'JUNIO', 'JULIO', 'AGOSTO', 'SEPTIEMBRE', 'OCTUBRE', 'NOVIEMBRE', 'DICIEMBRE']

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
const fechaRecibo = (f) => { const [a, m, d] = f.split('-').map(Number); return `${d} de ${MESES[m - 1]} ${a}` }
const masDias = (f, n) => { const d = new Date(f + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10) }
const cifra = (n) => (Math.abs(n) < 0.005 ? '-' : Number(n).toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 }))
const r2 = (n) => Math.round((Number(n) || 0) * 100) / 100

/** Montos del recibo a partir de una fila de la nómina. */
export function montosRecibo(f) {
  const ajustes = f.ajustes || []
  const bonos = r2(ajustes.filter(a => a.monto > 0).reduce((s, a) => s + a.monto, 0))
  const descuentos = r2(-ajustes.filter(a => a.monto < 0).reduce((s, a) => s + a.monto, 0))
  const sueldo = r2((f.base || 0) + (f.festivo?.monto || 0) + (f.septimo || 0) + (f.monto_extra || 0))
  const percepciones = r2(sueldo + bonos)
  return { sueldo, bonos, descuentos, percepciones, neto: r2(percepciones - descuentos) }
}

function recibo(f, no, lunes, patron) {
  const m = montosRecibo(f)
  const perc = [['SUELDO', m.sueldo], ['VACACIONES', 0], ['PRIMA VACACIONAL', 0], ['SUBSIDIO AL EMPLEO', 0]]
  if (m.bonos) perc.push(['BONOS', m.bonos])
  const ded = [['ISR Retenido por Asimilados', 0]]
  if (m.descuentos) ded.push(['DESCUENTOS', m.descuentos])
  const filas = Math.max(perc.length, ded.length)
  let cuerpo = ''
  for (let i = 0; i < filas; i++) {
    const p = perc[i], d = ded[i]
    cuerpo += `<tr><td class="c">${p ? esc(p[0]) : ''}</td><td class="n">${p ? cifra(p[1]) : ''}</td><td></td><td class="c">${d ? esc(d[0]) : ''}</td><td class="n">${d ? cifra(d[1]) : ''}</td></tr>`
  }
  return `
<section class="recibo">
  <table class="cab">
    <tr><td class="patron" rowspan="3"><b>${esc(patron.nombre)}</b><br>${esc(patron.rfc)}</td>
      <td class="periodo" colspan="2"><b>PERIODO DE PAGO</b></td></tr>
    <tr><td class="pl">DEL</td><td class="pf">${fechaRecibo(lunes)}</td></tr>
    <tr><td class="pl">AL</td><td class="pf">${fechaRecibo(masDias(lunes, 6))}</td></tr>
    <tr><td></td><td class="forma">FORMA DE PAGO</td><td class="forma"><b>SEMANAL</b></td></tr>
  </table>
  <h1>RECIBO DE PAGO POR ASIMILADOS A SALARIO</h1>
  <table class="emp">
    <tr><th class="no">NO</th><th>NOMBRE</th></tr>
    <tr><td class="no">${no}</td><td><b>${esc(String(f.nombre || '').toUpperCase())}</b></td></tr>
  </table>
  <p class="puesto"><b>PUESTO:</b> ${esc(String(f.puesto || '').toUpperCase())}</p>
  <table class="montos">
    <colgroup><col style="width:30%"><col style="width:17%"><col style="width:6%"><col style="width:30%"><col style="width:17%"></colgroup>
    <tr class="tit"><th colspan="2">P E R C E P C I O N E S</th><th></th><th colspan="2">D E D U C C I O N E S</th></tr>
    ${cuerpo}
    <tr class="tot"><td class="c">TOTAL PERCEPCIONES</td><td class="n">${cifra(m.percepciones)}</td><td></td><td class="c">TOTAL DEDUCCIONES</td><td class="n">${cifra(m.descuentos)}</td></tr>
    <tr class="neto"><td colspan="3"></td><td class="c"><b>NETO RECIBIDO</b></td><td class="n"><b>${cifra(m.neto)}</b></td></tr>
  </table>
  <div class="pie">
    <p>RECIBÍ DE CONFORMIDAD LAS PRESTACIONES CORRESPONDIENTES AL PERIODO Y QUE LIQUIDA TOTALMENTE MI SALARIO ORDINARIO, EXTRAORDINARIO, 7o DÍA Y DEMÁS PRESTACIONES, ENTENDIENDO QUE LAS DEDUCCIONES TANTO LEGALES COMO DE CARÁCTER PRIVADO SE HAN APLICADO A CUBRIR LOS ADEUDOS RESPECTIVOS.</p>
    <div class="firma"><span></span>FIRMA</div>
  </div>
</section>`
}

/** Hoja completa con los recibos de `filas` (cada una con su número `no`). */
export function htmlRecibos(filas, lunes, patron = {}) {
  const hojas = []
  for (let i = 0; i < filas.length; i += 2) {
    hojas.push(`<div class="hoja">${filas.slice(i, i + 2).map(f => recibo(f, f.no, lunes, patron)).join('<div class="corte"></div>')}</div>`)
  }
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Recibos ${lunes}</title>
<style>
  @page { size: letter; margin: 10mm 12mm; }
  * { box-sizing: border-box; }
  body { margin: 0; font-family: Arial, Helvetica, sans-serif; font-size: 10.5px; color: #000; background: #fff; }
  .hoja { break-after: page; page-break-after: always; }
  .hoja:last-child { break-after: auto; page-break-after: auto; }
  .recibo { height: 124mm; padding: 2mm 1mm; break-inside: avoid; display: flex; flex-direction: column; }
  .corte { border-top: 1px dashed #888; margin: 3mm 0; }
  table { border-collapse: collapse; width: 100%; }
  td, th { padding: 1.5px 4px; vertical-align: top; }
  .cab .patron { width: 62%; font-size: 11px; line-height: 1.5; vertical-align: bottom; }
  .cab .periodo { border: 1px solid #000; border-bottom: 0; text-align: center; }
  .cab .pl { border-left: 1px solid #000; border-top: 1px solid #000; border-bottom: 1px solid #000; width: 10%; }
  .cab .pf { border: 1px solid #000; white-space: nowrap; }
  .cab .forma { padding-top: 4px; white-space: nowrap; }
  h1 { font-size: 11px; text-align: center; text-decoration: underline; margin: 4mm 0 2mm; }
  .emp th { text-align: left; text-decoration: underline; }
  .emp .no { width: 8%; }
  .puesto { margin: 2mm 0 1mm 4px; }
  .montos .tit th { letter-spacing: .3em; font-weight: bold; padding: 4px; text-align: center; }
  .montos .c { text-transform: uppercase; }
  .montos .n { text-align: right; white-space: nowrap; }
  .montos tr.tot td { border-top: 2px solid #000; padding-top: 4px; font-weight: bold; }
  .montos tr.neto td { padding-top: 4px; }
  .pie { display: flex; gap: 8mm; align-items: flex-end; margin-top: auto; }
  .pie p { flex: 1; margin: 0; font-size: 9.5px; line-height: 1.55; }
  .firma { width: 34%; text-align: center; font-size: 10px; }
  .firma span { display: block; border-top: 1px solid #000; margin-bottom: 2px; }
</style></head><body>${hojas.join('')}</body></html>`
}

/** Manda a imprimir una hoja HTML sin abrir otra ventana. */
export function imprimirHtml(html) {
  const marco = document.createElement('iframe')
  marco.setAttribute('aria-hidden', 'true')
  marco.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden'
  document.body.appendChild(marco)
  const doc = marco.contentDocument
  doc.open(); doc.write(html); doc.close()
  setTimeout(() => {
    try { marco.contentWindow.focus(); marco.contentWindow.print() } finally { setTimeout(() => marco.remove(), 60000) }
  }, 300)
}
