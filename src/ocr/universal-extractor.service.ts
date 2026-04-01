import { Injectable } from '@nestjs/common';
import { ExtractedDataDto } from './dto/extracted-data.dto';

@Injectable()
export class UniversalExtractorService {

  extractFromText(text: string): ExtractedDataDto {
    const extractedData: ExtractedDataDto = {};
    const lines = text.split('\n').map(l => l.trim()).filter(l => l.length > 0);
    const fullText = text.toUpperCase();

    console.log('🔍 Extractor universal procesando texto...');

    // ── RFC ──────────────────────────────────────────────────────────────────
    let rfcEncontrado: string | null = null;

    const rfcPatterns = [
      // Con guiones: SHE-190630-V37, WAL-970924-4W4
      /R\.?F\.?C\.?\s*:?\s*([A-ZÑ&]{3,4}[-\s]?\d{2}[0-1]\d[0-3]\d[-\s]?[A-Z0-9]{2,3})/i,
      // Sin guiones con etiqueta
      /R\.?F\.?C\.?\s*:?\s*([A-ZÑ&]{3,4}\d{6}[A-Z0-9]{3})/i,
      // Solo el código con guiones (sin etiqueta)
      /\b([A-ZÑ&]{3,4})-(\d{6})-([A-Z0-9]{2,3})\b/,
      // Formato compacto sin guiones
      /\b([A-ZÑ&]{3,4}\d{6}[A-Z0-9]{3})\b/,
    ];

    for (const pattern of rfcPatterns) {
      const match = text.match(pattern);
      if (match) {
        // Puede tener grupos separados (patrón con guiones) o uno solo
        let rfc: string;
        if (match[2] && match[3]) {
          // Patrón con 3 grupos de captura (con guiones)
          rfc = (match[1] + match[2] + match[3]).toUpperCase().replace(/[-\s]/g, '');
        } else {
          rfc = match[1].toUpperCase().replace(/[-\s]/g, '');
        }

        // Validar longitud
        if (rfc.length >= 11 && rfc.length <= 13) {
          rfcEncontrado = rfc;
          console.log('✓ RFC encontrado:', rfcEncontrado, '← patrón:', pattern);
          break;
        }
      }
    }

    // RFC conocidos de tiendas comunes
    const rfcsConocidos: Record<string, string> = {
      'WALMART': 'WAL9709244W4',
      'WAL-MART': 'WAL9709244W4',
      'WALMEX': 'WAL9709244W4',
      'OXXO': 'CAO8507248K2',
      'SAMS': 'SCC8702271LA',
      "SAM'S": 'SCC8702271LA',
      'COSTCO': 'CWM8210119P2',
      'SORIANA': 'ORG9209164N4',
      'CHEDRAUI': 'CHE850301NN3',
      'LIVERPOOL': 'LIV390711TP4',
      'OFFICE DEPOT': 'ODM950428832',
      'BODEGA AURRERA': 'BAU971015PH2',
    };

    if (!rfcEncontrado) {
      for (const [nombre, rfc] of Object.entries(rfcsConocidos)) {
        if (fullText.includes(nombre)) {
          rfcEncontrado = rfc;
          console.log(`✓ RFC por tienda conocida (${nombre}):`, rfc);
          break;
        }
      }
    }

    if (rfcEncontrado) extractedData.rfc_emisor = rfcEncontrado;

    // ── NOMBRE EMISOR ─────────────────────────────────────────────────────────
    const businessIndicators = ['SA DE CV', 'S.A. DE C.V.', 'S.A.', 'SRL', 'S DE RL', 'S.C.', 'SAPI'];

    for (let i = 0; i < Math.min(10, lines.length); i++) {
      if (businessIndicators.some(ind => lines[i].toUpperCase().includes(ind))) {
        extractedData.nombre_emisor = lines[i];
        break;
      }
    }

    // Fallback: primera línea con texto
    if (!extractedData.nombre_emisor && lines.length > 0) {
      const first = lines[0];
      if (first.length > 5 && first.length < 100 && !/^\d+$/.test(first)) {
        extractedData.nombre_emisor = first;
      }
    }

    // ── FECHA ─────────────────────────────────────────────────────────────────
    const datePatterns = [
      /(\d{2})[\/\-\.](\d{2})[\/\-\.](\d{4})/,
      /(\d{4})[\/\-\.](\d{2})[\/\-\.](\d{2})/,
      /(\d{2})[\/\-\.](\d{2})[\/\-\.](\d{2})/,
      /FECHA[:\s]*(\d{2})[\/\-](\d{2})[\/\-](\d{4})/i,
    ];

    for (const p of datePatterns) {
      const m = text.match(p);
      if (m?.[1] && m?.[2] && m?.[3]) {
        extractedData.fecha = `${m[1]}/${m[2]}/${m[3]}`;
        break;
      }
    }

    // ── HORA ──────────────────────────────────────────────────────────────────
    const horaMatch = text.match(/(\d{1,2}:\d{2}(:\d{2})?(\s?(AM|PM))?)/i);
    if (horaMatch) extractedData.hora = horaMatch[1];

    // ── FOLIO ─────────────────────────────────────────────────────────────────
    const folioPatterns = [
      /FOLIO[:\s#]*([A-Z0-9\-]+)/i,
      /TICKET[:\s#]*([A-Z0-9\-]+)/i,
      /FACTURA[:\s#]*([A-Z0-9\-]+)/i,
      /RECIBO[:\s#]*([A-Z0-9\-]+)/i,
      /#\s*(\d{4,})/,
      /NO\.?\s*(\d{5,})/i,
    ];

    for (const p of folioPatterns) {
      const m = text.match(p);
      if (m?.[1]) { extractedData.folio = m[1].trim(); break; }
    }

    // ── TOTAL / SUBTOTAL / IVA ────────────────────────────────────────────────
    const montoRegex = (keywords: string) =>
      new RegExp(`(?:${keywords})[:\\s$]*([0-9,]+\\.?[0-9]{0,2})`, 'i');

    const totalM = fullText.match(montoRegex('TOTAL|IMPORTE TOTAL|MONTO TOTAL|GRAN TOTAL'));
    if (totalM?.[1]) {
      const v = parseFloat(totalM[1].replace(',', ''));
      if (!isNaN(v)) { extractedData.total = v; extractedData.monto_total = v; }
    }

    const subM = fullText.match(montoRegex('SUBTOTAL|SUB-TOTAL|SUB TOTAL|IMPORTE'));
    if (subM?.[1]) {
      const v = parseFloat(subM[1].replace(',', ''));
      if (!isNaN(v)) extractedData.subtotal = v;
    }

    const ivaM = fullText.match(/I\.?V\.?A\.?[:\s$]*([0-9,]+\.?[0-9]{0,2})/i);
    if (ivaM?.[1]) {
      const v = parseFloat(ivaM[1].replace(',', ''));
      if (!isNaN(v)) extractedData.iva = v;
    }

    // Si no hay subtotal, calcularlo del total e IVA
    if (!extractedData.subtotal && extractedData.total && extractedData.iva) {
      extractedData.subtotal = parseFloat((extractedData.total - extractedData.iva).toFixed(2));
    }

    // Si no hay IVA, estimarlo (16%)
    if (!extractedData.iva && extractedData.total) {
      extractedData.iva = parseFloat((extractedData.total * 0.16 / 1.16).toFixed(2));
      extractedData.subtotal = parseFloat((extractedData.total - extractedData.iva).toFixed(2));
    }

    // ── CÓDIGO POSTAL ─────────────────────────────────────────────────────────
    const cpM = text.match(/(?:C\.?P\.?|CODIGO POSTAL)[:\s]*(\d{5})/i) || text.match(/\b(\d{5})\b/);
    if (cpM?.[1]) extractedData.codigo_postal = cpM[1];

    // ── MÉTODO DE PAGO ────────────────────────────────────────────────────────
    if (/TARJETA|CREDITO|DÉBITO|DEBITO|VISA|MASTERCARD|AMEX|AMERICAN EXPRESS/i.test(text)) {
      extractedData.metodo_pago = 'TARJETA';
      extractedData.forma_pago = /CREDITO|CREDIT/i.test(text) ? '04' : '28';
    } else if (/TRANSFERENCIA|SPEI|BANCO/i.test(text)) {
      extractedData.metodo_pago = 'TRANSFERENCIA';
      extractedData.forma_pago = '03';
    } else {
      extractedData.metodo_pago = 'EFECTIVO';
      extractedData.forma_pago = '01';
    }

    // ── CONCEPTOS ─────────────────────────────────────────────────────────────
    const conceptLines: string[] = [];
    let inProductSection = false;

    for (const line of lines) {
      const upper = line.toUpperCase();
      if (/CANT|DESC|ARTÍCULO|PRODUCTO|CONCEPTO/.test(upper) && /IMPORTE|PRECIO|MONTO/.test(upper)) {
        inProductSection = true; continue;
      }
      if (/^(TOTAL|SUBTOTAL|IVA|DESCUENTO|PROPINA|SUMA)/.test(upper)) {
        inProductSection = false;
      }
      if (inProductSection && line.length > 3 && line.length < 120 && !/^\d+$/.test(line)) {
        conceptLines.push(line);
      }
    }

    if (conceptLines.length > 0) {
      extractedData.lineas = conceptLines;
      extractedData.concepto = conceptLines.slice(0, 5).join(' | ');
    }

    // ── USO CFDI ──────────────────────────────────────────────────────────────
    if (/HOTEL|HOSPEDAJE|MOTEL/i.test(text)) {
      extractedData.uso_cfdi = 'D07'; extractedData.tipo_ticket_detectado = 'Hotel';
    } else if (/GASOLINA|GASOLINERA|COMBUSTIBLE|GAS/i.test(text)) {
      extractedData.uso_cfdi = 'I08'; extractedData.tipo_ticket_detectado = 'Gasolinera';
    } else if (/RESTAURANT|RESTAURANTE|COMIDA|ALIMENTO|TAQUERÍA/i.test(text)) {
      extractedData.uso_cfdi = 'G03'; extractedData.tipo_ticket_detectado = 'Restaurante';
    } else if (/TAXI|UBER|DIDI|CABIFY|TRANSPORTE/i.test(text)) {
      extractedData.uso_cfdi = 'G03'; extractedData.tipo_ticket_detectado = 'Transporte';
    } else if (/FARMACIA|MEDICAMENTO|MEDICINA/i.test(text)) {
      extractedData.uso_cfdi = 'D01'; extractedData.tipo_ticket_detectado = 'Farmacia';
    } else {
      extractedData.uso_cfdi = 'G03'; extractedData.tipo_ticket_detectado = 'Genérico';
    }

    extractedData.moneda = 'MXN';

    console.log('✅ Extracción universal completada:', {
      rfc: extractedData.rfc_emisor,
      nombre: extractedData.nombre_emisor,
      total: extractedData.total,
      fecha: extractedData.fecha,
    });

    return extractedData;
  }
}