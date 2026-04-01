import { Injectable } from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';
import PDFDocument from 'pdfkit';
import * as QRCode from 'qrcode';

@Injectable()
export class PdfService {

  async generarPdfCfdi(data: any, solicitudId: string): Promise<string> {
    const dir = './uploads/cfdi/pdf';
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

    const filePath = path.join(dir, `${solicitudId}.pdf`);

    // ── Generar QR con URL al SAT ────────────────────────────────────────────
    const urlSat = this.buildSatUrl(data, solicitudId);
    const qrDataUrl = await QRCode.toDataURL(urlSat, { width: 120, margin: 1 });
    const qrBuffer = Buffer.from(qrDataUrl.split(',')[1], 'base64');

    // ── Crear documento PDF ──────────────────────────────────────────────────
    const doc = new PDFDocument({ margin: 40, size: 'A4' });
    doc.pipe(fs.createWriteStream(filePath));

    const W = doc.page.width;   // 595
    const pageMargin = 40;
    const contentW = W - pageMargin * 2;

    // ─── COLORES ──────────────────────────────────────────────────────────────
    const AZUL_SAT = '#003876';
    const GRIS_LIGHT = '#f4f6f9';
    const GRIS_DARK = '#555555';
    const ROJO = '#c0392b';
    const VERDE = '#27ae60';

    // ─── HEADER ───────────────────────────────────────────────────────────────
    doc.rect(0, 0, W, 70).fill(AZUL_SAT);
    doc.fillColor('white').fontSize(22).font('Helvetica-Bold')
      .text('COMPROBANTE FISCAL DIGITAL (CFDI)', pageMargin, 20, { align: 'center' });
    doc.fontSize(10).font('Helvetica')
      .text('Versión 4.0 — México', pageMargin, 46, { align: 'center' });

    let y = 85;

    // ─── ESTADO DEL CFDI ──────────────────────────────────────────────────────
    doc.rect(pageMargin, y, contentW, 24).fill(VERDE);
    doc.fillColor('white').fontSize(10).font('Helvetica-Bold')
      .text('✓  COMPROBANTE GENERADO — PENDIENTE DE TIMBRADO', pageMargin + 10, y + 7);
    y += 34;

    // ─── DATOS DEL EMISOR ─────────────────────────────────────────────────────
    y = this.drawSection(doc, 'EMISOR', y, pageMargin, contentW, AZUL_SAT, GRIS_LIGHT);

    doc.fillColor('#222').font('Helvetica-Bold').fontSize(11)
      .text(data.emisor?.nombre || 'No disponible', pageMargin + 10, y + 4);
    y += 18;
    doc.font('Helvetica').fontSize(9).fillColor(GRIS_DARK);
    doc.text(`RFC: ${data.emisor?.rfc || 'N/A'}`, pageMargin + 10, y);
    doc.text(`Régimen: ${data.emisor?.regimen_fiscal || 'N/A'}`, pageMargin + 180, y);
    y += 14;
    if (data.emisor?.codigo_postal) {
      doc.text(`Código Postal: ${data.emisor.codigo_postal}`, pageMargin + 10, y);
      y += 14;
    }
    if (data.emisor?.direccion) {
      doc.text(`Dirección: ${data.emisor.direccion}`, pageMargin + 10, y, { width: contentW - 20 });
      y += 14;
    }
    y += 6;

    // ─── DATOS DEL RECEPTOR ───────────────────────────────────────────────────
    // ─── DATOS DEL RECEPTOR ───────────────────────────────────────────────────
    y = this.drawSection(doc, 'RECEPTOR', y, pageMargin, contentW, AZUL_SAT, GRIS_LIGHT);

    // ✅ Mostrar nombre personal en grande
    doc.fillColor('#222').font('Helvetica-Bold').fontSize(11)
      .text(data.receptor?.nombre_personal || data.receptor?.nombre || 'No disponible', pageMargin + 10, y + 4);
    y += 18;

    // ✅ Mostrar razón social debajo si es diferente al nombre
    if (data.receptor?.razon_social && data.receptor.razon_social !== data.receptor?.nombre_personal) {
      doc.font('Helvetica').fontSize(9).fillColor(GRIS_DARK)
        .text(`Razón Social: ${data.receptor.razon_social}`, pageMargin + 10, y);
      y += 12;
    }

    doc.font('Helvetica').fontSize(9).fillColor(GRIS_DARK);
    doc.text(`RFC: ${data.receptor?.rfc || 'N/A'}`, pageMargin + 10, y);
    doc.text(`Uso CFDI: ${data.receptor?.uso_cfdi || 'G03'} — ${this.labelUsoCfdi(data.receptor?.uso_cfdi)}`, pageMargin + 180, y);
    y += 20;

    // ─── DATOS DEL COMPROBANTE ────────────────────────────────────────────────
    y = this.drawSection(doc, 'DATOS DEL COMPROBANTE', y, pageMargin, contentW, AZUL_SAT, GRIS_LIGHT);

    const col1 = pageMargin + 10;
    const col2 = pageMargin + contentW / 2;
    doc.font('Helvetica').fontSize(9).fillColor(GRIS_DARK);
    doc.text(`Fecha:`, col1, y + 4); doc.fillColor('#222').font('Helvetica-Bold').text(data.fecha || new Date().toLocaleDateString('es-MX'), col1 + 45, y + 4);
    doc.fillColor(GRIS_DARK).font('Helvetica').text(`Folio:`, col2, y + 4); doc.fillColor('#222').font('Helvetica-Bold').text(data.folio || '—', col2 + 35, y + 4);
    y += 14;
    doc.fillColor(GRIS_DARK).font('Helvetica').text(`Tipo:`, col1, y); doc.fillColor('#222').font('Helvetica-Bold').text('I — Ingreso', col1 + 35, y);
    doc.fillColor(GRIS_DARK).font('Helvetica').text(`Método pago:`, col2, y); doc.fillColor('#222').font('Helvetica-Bold').text(`${data.metodo_pago || 'EFECTIVO'} (${data.forma_pago || '01'})`, col2 + 78, y);
    y += 14;
    doc.fillColor(GRIS_DARK).font('Helvetica').text(`Moneda:`, col1, y); doc.fillColor('#222').font('Helvetica-Bold').text(data.moneda || 'MXN', col1 + 50, y);
    y += 20;

    // ─── CONCEPTOS ────────────────────────────────────────────────────────────
    y = this.drawSection(doc, 'CONCEPTOS', y, pageMargin, contentW, AZUL_SAT, GRIS_LIGHT);

    // Cabecera tabla
    doc.rect(pageMargin, y, contentW, 16).fill('#dce8f5');
    doc.fillColor(AZUL_SAT).font('Helvetica-Bold').fontSize(8);
    doc.text('DESCRIPCIÓN', pageMargin + 6, y + 4, { width: 220 });
    doc.text('CANT', pageMargin + 240, y + 4, { width: 40, align: 'right' });
    doc.text('P.UNIT', pageMargin + 290, y + 4, { width: 70, align: 'right' });
    doc.text('IMPORTE', pageMargin + 370, y + 4, { width: contentW - 376, align: 'right' });
    y += 16;

    const conceptos = data.conceptos || [];
    conceptos.forEach((c: any, i: number) => {
      if (i % 2 === 0) doc.rect(pageMargin, y, contentW, 14).fill(GRIS_LIGHT);
      doc.fillColor('#333').font('Helvetica').fontSize(8);
      doc.text(c.descripcion || '—', pageMargin + 6, y + 3, { width: 230 });
      doc.text(String(c.cantidad || 1), pageMargin + 240, y + 3, { width: 40, align: 'right' });
      doc.text(`$${(c.valor_unitario || 0).toFixed(2)}`, pageMargin + 290, y + 3, { width: 70, align: 'right' });
      doc.text(`$${(c.importe || 0).toFixed(2)}`, pageMargin + 370, y + 3, { width: contentW - 376, align: 'right' });
      y += 14;
    });
    y += 8;

    // ─── TOTALES ──────────────────────────────────────────────────────────────
    const totW = 200;
    const totX = pageMargin + contentW - totW;

    const drawTotal = (label: string, value: number, bold = false, color = '#333') => {
      doc.rect(totX, y, totW, 16).fill(bold ? AZUL_SAT : GRIS_LIGHT);
      doc.fillColor(bold ? 'white' : GRIS_DARK).font(bold ? 'Helvetica-Bold' : 'Helvetica').fontSize(bold ? 10 : 9);
      doc.text(label, totX + 8, y + 4, { width: 100 });
      doc.text(`$${value.toFixed(2)}`, totX + 110, y + 4, { width: 82, align: 'right' });
      y += 16;
    };

    drawTotal('Subtotal:', data.subtotal || 0);
    drawTotal('IVA (16%):', data.iva || 0);
    drawTotal('TOTAL:', data.total || 0, true);
    y += 12;

    // ─── QR + URL SAT ─────────────────────────────────────────────────────────
    y = this.drawSection(doc, 'VERIFICACIÓN EN EL SAT', y, pageMargin, contentW, AZUL_SAT, GRIS_LIGHT);

    doc.image(qrBuffer, pageMargin + 10, y + 4, { width: 80 });

    doc.fillColor(GRIS_DARK).font('Helvetica').fontSize(8)
      .text('Escanea el código QR o visita la URL para verificar\neste comprobante en el portal del SAT:', pageMargin + 100, y + 6, { width: contentW - 110 });

    doc.fillColor(AZUL_SAT).font('Helvetica-Bold').fontSize(8)
      .text(urlSat, pageMargin + 100, y + 36, { width: contentW - 110 });

    // Botón visual "Ir al SAT"
    const btnY = y + 60;
    doc.rect(pageMargin + 100, btnY, 140, 22).fill(ROJO);
    doc.fillColor('white').font('Helvetica-Bold').fontSize(10)
      .text('→  Solicitar Factura en el SAT', pageMargin + 108, btnY + 6, { width: 130 });

    y += 100;

    // ─── FOOTER ───────────────────────────────────────────────────────────────
    doc.rect(0, doc.page.height - 36, W, 36).fill(AZUL_SAT);
    doc.fillColor('white').font('Helvetica').fontSize(7)
      .text(
        'Este documento es una representación impresa de un CFDI. Para ser válido fiscalmente debe ser timbrado por un PAC autorizado por el SAT.',
        pageMargin, doc.page.height - 24, { align: 'center', width: contentW }
      );

    doc.end();

    console.log('✅ PDF generado:', filePath);
    return filePath;
  }

  // ─── HELPERS ────────────────────────────────────────────────────────────────

  private drawSection(
    doc: any, title: string, y: number,
    x: number, w: number, color: string, bg: string
  ): number {
    doc.rect(x, y, w, 18).fill(color);
    doc.fillColor('white').font('Helvetica-Bold').fontSize(9)
      .text(title, x + 8, y + 5);
    return y + 24;
  }

  // En pdf.service.ts — reemplaza solo el método buildSatUrl:

  private buildSatUrl(data: any, solicitudId: string): string {
    // ⚠️ Cambia esta URL por donde despliegues tu facturacion.html
    const baseUrl = process.env.FACTURACION_WEB_URL || 'http://localhost:3001/facturacion.html';

    const params = new URLSearchParams();

    // Emisor (del ticket)
    if (data.emisor?.rfc) params.set('rfc_emisor', data.emisor.rfc);
    if (data.emisor?.nombre) params.set('nombre_emisor', data.emisor.nombre);
    if (data.emisor?.regimen_fiscal) params.set('regimen_fiscal', data.emisor.regimen_fiscal);
    if (data.emisor?.codigo_postal) params.set('codigo_postal', data.emisor.codigo_postal);
    if (data.emisor?.direccion) params.set('direccion', data.emisor.direccion);

    // Comprobante
    if (data.folio) params.set('folio', data.folio);
    if (data.fecha) params.set('fecha', data.fecha);
    if (data.subtotal) params.set('subtotal', String(data.subtotal));
    if (data.iva) params.set('iva', String(data.iva));
    if (data.total) params.set('total', String(data.total));
    if (data.metodo_pago) params.set('metodo_pago', data.metodo_pago);
    if (data.forma_pago) params.set('forma_pago', data.forma_pago);
    if (data.moneda) params.set('moneda', data.moneda);
    if (data.uso_cfdi || data.receptor?.uso_cfdi)
      params.set('uso_cfdi', data.uso_cfdi || data.receptor.uso_cfdi);
    if (data.concepto) params.set('concepto', data.concepto);

    // Receptor pre-llenado
    if (data.receptor?.rfc) params.set('rfc_receptor', data.receptor.rfc);
    if (data.receptor?.nombre) params.set('nombre_receptor', data.receptor.nombre);

    // Metadata
    params.set('solicitud_id', solicitudId);
    params.set('tipo_ticket', data.tipo_ticket_detectado || 'Genérico');

    return `${baseUrl}?${params.toString()}`;
  }

  private labelUsoCfdi(codigo?: string): string {
    const map: Record<string, string> = {
      'G01': 'Adquisición de mercancias',
      'G02': 'Devoluciones o descuentos',
      'G03': 'Gastos en general',
      'I01': 'Construcciones',
      'D01': 'Honorarios médicos',
      'D07': 'Primas por seguros de gastos médicos',
      'I08': 'Otra maquinaria y equipo',
      'P01': 'Por definir',
    };
    return map[codigo || ''] || 'Gastos en general';
  }
}