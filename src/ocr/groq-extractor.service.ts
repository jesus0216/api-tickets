import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Groq from 'groq-sdk';
import * as fs from 'fs';
import * as path from 'path';
import { ExtractedDataDto } from './dto/extracted-data.dto';

// RFCs actualizados 2026 de tiendas mexicanas comunes (Razones Sociales oficiales)
const RFC_CONOCIDOS: Record<string, string> = {
  'WALMART': 'NWM9709244W4', // Nueva Wal Mart de México
  'WAL-MART': 'NWM9709244W4',
  'WALMEX': 'NWM9709244W4',
  'BODEGA AURRERA': 'NWM9709244W4',
  "SAM'S CLUB": 'NWM9709244W4',
  'SAMS CLUB': 'NWM9709244W4',
  'OXXO': 'CCO8605231N4', // Cadena Comercial OXXO
  'COSTCO': 'CME910715UB9', // Costco de México
  'SORIANA': 'TSO991022PB6', // Tiendas Soriana
  'CHEDRAUI': 'TCH850701RM1', // Tiendas Chedraui
  'LIVERPOOL': 'DLI931201MI9', // Distribuidora Liverpool
  'OFFICE DEPOT': 'ODM9504288R2',
  'MCDONALDS': 'ADP1212046M1', // Arcos Dorados Paisanos
  "MCDONALD'S": 'ADP1212046M1',
  'STARBUCKS': 'CSI020226MV4', // Café Sirena (Alsea)
  'BURGER KING': 'CSI020226MV4', // Mayoría operados por Alsea
  'KFC': 'PRB100802H20', // Premium Restaurant Brands
  'PIZZA HUT': 'PRB100802H20',
  'CINEPOLIS': 'CME981208VE4',
  'HOME DEPOT': 'HDM001017AS1',
  'ELEKTRA': 'GEL891116UK5',
  'ZARA': 'IME910715A97', // ITX México
  'H&M': 'HMA1111049U6', // H&M Hennes & Mauritz
  'PEMEX': 'PME380607P35', // Petróleos Mexicanos
};

@Injectable()
export class GroqExtractorService {
  private groq: Groq;

  constructor(private configService: ConfigService) {
    const apiKey = this.configService.get('GROQ_API_KEY');
    this.groq = new Groq({ apiKey });
  }

  private imageToBase64(imagePath: string): string {
    return fs.readFileSync(imagePath).toString('base64');
  }

  async extractFromImage(imagePath: string, tipoTicket: string): Promise<ExtractedDataDto | null> {
    try {
      console.log('🤖 Enviando imagen a Groq Vision...');

      const base64Image = this.imageToBase64(imagePath);
      const ext = path.extname(imagePath).toLowerCase();
      const mimeType = ext === '.png' ? 'image/png' : ext === '.gif' ? 'image/gif' : 'image/jpeg';

      const prompt = `
Eres un experto en fiscalidad mexicana y OCR avanzado. Tu misión es extraer datos fiscales precisos para facturación CFDI 4.0.

TIPO DE TICKET: ${tipoTicket}
════════════════════════════════════════
INSTRUCCIÓN CRÍTICA SOBRE EL RFC:
════════════════════════════════════════
El RFC es el campo MÁS IMPORTANTE. Búscalo en TODO el ticket.

 IMPORTANTE — FORMATOS CON GUIONES:
Los tickets mexicanos frecuentemente muestran el RFC con guiones o espacios:
  - "R.F.C SHE-190630-V37"   → devuelve "SHE190630V37"
  - "RFC: WAL-970924-4W4"    → devuelve "WAL9709244W4"  
  - "R.F.C. XAXX-010101-000" → devuelve "XAXX010101000"
  - "RFC NWM9709244W4"        → devuelve "NWM9709244W4"

REGLA: Extrae el RFC y QUITA todos los guiones y espacios antes de devolverlo.

Formato PERSONAS MORALES: 3 letras + 6 dígitos fecha + 3 alfanuméricos = 12 chars
Formato PERSONAS FÍSICAS:  4 letras + 6 dígitos fecha + 3 alfanuméricos = 13 chars

Puede aparecer después de: "RFC", "R.F.C", "R.F.C.", "RFC:", "R.F.C:"
Si aparece en el ticket, SIEMPRE extráelo sin guiones.
════════════════════════════════════════

════════════════════════════════════════
REGLAS DE ORO PARA EL RFC (EMISOR):
════════════════════════════════════════
1. EL RFC ES PRIORIDAD ABSOLUTA. Búscalo cerca del nombre de la empresa o al final del ticket.
2. ESTRUCTURA REQUERIDA:
   - PERSONAS MORALES (Empresas): 12 caracteres (ej: NWM9709244W4).
   - PERSONAS FÍSICAS: 13 caracteres (ej: GODE561231GR8).
3. LIMPIEZA: Elimina espacios o guiones. Si el OCR confunde una 'O' con un '0' o una 'I' con un '1' en la sección de fecha/homoclave, corrígelo según la lógica de RFC.
4. REFERENCIAS REALES (Si detectas estos comercios, usa estos RFCs validados):
   - Walmart/Sam's/Aurrera: NWM9709244W4
   - OXXO: CCO8605231N4
   - Starbucks/Burger King/Vips: CSI020226MV4
   - Costco: CME910715UB9
   - McDonald's: ADP1212046M1

Analiza la imagen y devuelve ÚNICAMENTE este JSON:

{
  "nombre_emisor": "Razón social oficial (ej: NUEVA WAL MART DE MEXICO S DE RL DE CV)",
  "rfc_emisor": "RFC de 12 o 13 caracteres O null",
  "regimen_fiscal": "Código de 3 dígitos (ej: 601, 626) O null",
  "codigo_postal": "CP de 5 dígitos del emisor O null",
  "direccion": "Dirección completa O null",
  "fecha": "DD/MM/AAAA",
  "hora": "HH:MM",
  "folio": "Folio de venta o número de ticket",
  "subtotal": 0.00,
  "iva": 0.00,
  "total": 0.00,
  "propina": 0.00,
  "descuento": 0.00,
  "metodo_pago": "EFECTIVO, TARJETA o TRANSFERENCIA",
  "forma_pago": "Código SAT: 01, 04, 28, 03",
  "moneda": "MXN",
  "uso_cfdi": "G03",
  "concepto": "Descripción breve del gasto",
  "productos": [],
  "tipo_ticket_detectado": "${tipoTicket}"
}

IMPORTANTE: Devuelve solo el JSON puro. Si un dato no es legible, pon null. No inventes montos.`;

      const completion = await this.groq.chat.completions.create({
        model: this.configService.get('GROQ_MODEL') || 'meta-llama/llama-4-scout-17b-16e-instruct',
        messages: [
          {
            role: 'user',
            content: [
              { type: 'text', text: prompt },
              {
                type: 'image_url',
                image_url: { url: `data:${mimeType};base64,${base64Image}` },
              },
            ],
          },
        ],
        temperature: 0.1,
        max_completion_tokens: 2000,
        response_format: { type: 'json_object' },
      });

      const content = completion.choices[0]?.message?.content || '{}';
      console.log('✅ Respuesta de Groq recibida');
      console.log('📋 RFC extraído por Groq:', JSON.parse(content)?.rfc_emisor);

      try {
        const parsed = JSON.parse(content);
        const mapped = this.mapToExtractedDataDto(parsed);

        // Si Groq no encontró el RFC, intentar con tabla de conocidos
        if (!mapped.rfc_emisor && mapped.nombre_emisor) {
          mapped.rfc_emisor = this.rfcPorNombre(mapped.nombre_emisor) || undefined;
          if (mapped.rfc_emisor) {
            console.log('✓ RFC completado por tabla de conocidos:', mapped.rfc_emisor);
          }
        }

        return mapped;
      } catch (e) {
        const jsonMatch = content.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          return this.mapToExtractedDataDto(JSON.parse(jsonMatch[0]));
        }
        return null;
      }
    } catch (error) {
      console.error('❌ Error en Groq extractor:', error);
      return null;
    }
  }

  private mapToExtractedDataDto(parsed: any): ExtractedDataDto {
    const emisor = parsed.emisor || {};
    const ticket = parsed.ticket || {};

    return {
      nombre_emisor: parsed.nombre_emisor || emisor.nombre || undefined,
      rfc_emisor: this.limpiarRfc(parsed.rfc_emisor || emisor.rfc) || undefined,
      regimen_fiscal: parsed.regimen_fiscal || emisor.regimen_fiscal || undefined,
      codigo_postal: parsed.codigo_postal || emisor.codigo_postal || undefined,
      direccion: parsed.direccion || emisor.direccion || undefined,
      fecha: parsed.fecha || ticket.fecha || undefined,
      hora: parsed.hora || ticket.hora || undefined,
      folio: parsed.folio || ticket.folio || undefined,
      subtotal: this.toNumber(parsed.subtotal ?? ticket.subtotal) ?? undefined,
      iva: this.toNumber(parsed.iva ?? ticket.iva) ?? undefined,
      total: this.toNumber(parsed.total ?? ticket.total) ?? undefined,
      monto_total: this.toNumber(parsed.total ?? ticket.total) ?? undefined,
      propina: this.toNumber(parsed.propina ?? ticket.propina) ?? undefined,
      descuento: this.toNumber(parsed.descuento ?? ticket.descuento) ?? undefined,
      metodo_pago: parsed.metodo_pago || ticket.metodo_pago || undefined,
      forma_pago: parsed.forma_pago || ticket.forma_pago || undefined,
      moneda: parsed.moneda || 'MXN',
      uso_cfdi: parsed.uso_cfdi || 'G03',
      concepto: parsed.concepto || ticket.conceptos?.join(' - ') || undefined,
      tipo_ticket_detectado: parsed.tipo_ticket_detectado || undefined,
      productos: Array.isArray(parsed.productos)
        ? parsed.productos
        : Array.isArray(ticket.conceptos)
          ? ticket.conceptos.map((c: string) => ({ descripcion: c, cantidad: 1, precio_unitario: 0, importe: 0 }))
          : [],
    };
  }

  // Limpia y valida que sea un RFC mexicano válido
  // ✅ REEMPLAZAR el método limpiarRfc completo:
  private limpiarRfc(rfc: any): string | null {
    if (!rfc || rfc === 'null' || rfc === 'undefined') return null;

    // Eliminar guiones, espacios y puntos (formato como SHE-190630-V37)
    const clean = String(rfc)
      .toUpperCase()
      .replace(/[\s\-\.]/g, '')  // ← quitar guiones, espacios, puntos
      .replace(/[^A-ZÑ&0-9]/g, ''); // ← solo alfanuméricos válidos

    console.log(`🔍 RFC limpiado: "${rfc}" → "${clean}" (${clean.length} chars)`);

    // RFC persona moral: 12 chars | persona física: 13 chars
    if (clean.length >= 12 && clean.length <= 13) return clean;

    // Algunos RFCs tienen 11 chars por OCR imperfecto, aceptar también
    if (clean.length === 11) {
      console.log('⚠️ RFC con 11 chars, posible error OCR:', clean);
      return clean;
    }

    console.log('❌ RFC inválido por longitud:', clean.length, clean);
    return null;
  }

  // Busca RFC por nombre en tabla de conocidos
  private rfcPorNombre(nombre: string): string | null {
    const upper = nombre.toUpperCase();
    for (const [key, rfc] of Object.entries(RFC_CONOCIDOS)) {
      if (upper.includes(key)) return rfc;
    }
    return null;
  }

  private toNumber(val: any): number | null {
    if (val === null || val === undefined || val === 'null') return null;
    const n = parseFloat(String(val).replace(/,/g, ''));
    return isNaN(n) ? null : n;
  }
}