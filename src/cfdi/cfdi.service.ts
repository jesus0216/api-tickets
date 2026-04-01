import { Injectable } from '@nestjs/common';
import * as xmlbuilder from 'xmlbuilder';
import { CfdiDto } from './dto/cfdi.dto';

@Injectable()
export class CfdiService {

  generarXml(cfdiData: CfdiDto): string {
    const xml = xmlbuilder.create('cfdi:Comprobante', { version: '1.0', encoding: 'UTF-8' })
      .att('xmlns:cfdi', 'http://www.sat.gob.mx/cfd/4')
      .att('xmlns:xsi', 'http://www.w3.org/2001/XMLSchema-instance')
      .att('xsi:schemaLocation', 'http://www.sat.gob.mx/cfd/4 http://www.sat.gob.mx/sitio_internet/cfd/4/cfdv40.xsd')
      .att('Version', '4.0')
      .att('Fecha', cfdiData.fecha)
      .att('Folio', cfdiData.folio || '')
      .att('Serie', cfdiData.serie || '')
      .att('FormaPago', cfdiData.forma_pago || '01')
      .att('MetodoPago', cfdiData.metodo_pago || 'PUE')
      .att('TipoDeComprobante', cfdiData.tipo_comprobante || 'I')
      .att('SubTotal', (cfdiData.subtotal || 0).toFixed(2))

      .att('Total', (cfdiData.total || 0).toFixed(2));

    xml.ele('cfdi:Emisor', {
      Rfc: cfdiData.emisor.rfc,
      Nombre: cfdiData.emisor.nombre,
      RegimenFiscal: cfdiData.emisor.regimen_fiscal || '601',
    });

    xml.ele('cfdi:Receptor', {
      Rfc: cfdiData.receptor.rfc,
      Nombre: cfdiData.receptor.nombre,
      UsoCFDI: cfdiData.receptor.uso_cfdi || 'G03',
    });

    const conceptos = xml.ele('cfdi:Conceptos');
    (cfdiData.conceptos || []).forEach(c => {
      conceptos.ele('cfdi:Concepto', {
        ClaveProdServ: c.clave_prod_serv || '01010101',
        Cantidad: c.cantidad || 1,
        ClaveUnidad: c.clave_unidad || 'ACT',
        Unidad: c.unidad || 'Servicio',
        Descripcion: c.descripcion,
        ValorUnitario: (c.valor_unitario || 0).toFixed(2),
        Importe: (c.importe || 0).toFixed(2),
      });
    });

    if ((cfdiData.iva || 0) > 0) {
      const impuestos = xml.ele('cfdi:Impuestos', {
        TotalImpuestosTrasladados: (cfdiData.iva || 0).toFixed(2),
      });
      impuestos.ele('cfdi:Traslados').ele('cfdi:Traslado', {
        Base: (cfdiData.subtotal || 0).toFixed(2),
        Impuesto: '002',
        TipoFactor: 'Tasa',
        TasaOCuota: '0.160000',
        Importe: (cfdiData.iva || 0).toFixed(2),
      });
    }

    return xml.end({ pretty: true });
  }

  generarCfdiDesdeTicket(extractedData: any, receptor: any): CfdiDto {
    const subtotal = extractedData.subtotal ?? extractedData.monto_total ?? 0;
    const iva = extractedData.iva ?? 0;
    const total = extractedData.total ?? extractedData.monto_total ?? subtotal;

    // Mapear forma de pago desde el texto
    const formaPago = this.mapFormaPago(extractedData.metodo_pago, extractedData.forma_pago);

    // Construir conceptos desde productos extraídos
    const conceptos = this.buildCconceptos(extractedData, subtotal);

    return {
      emisor: {
        rfc: extractedData.rfc_emisor || 'XAXX010101000',
        nombre: extractedData.nombre_emisor || 'Proveedor',
        regimen_fiscal: extractedData.regimen_fiscal || '601',
      },
      receptor: {
        rfc: receptor.rfc,
        nombre: receptor.razon_social || receptor.nombre || 'Nombre del Receptor',
        nombre_personal: receptor.nombre,       // ✅ para mostrar en PDF
        razon_social: receptor.razon_social, // ✅ para mostrar en PDF
        uso_cfdi: extractedData.uso_cfdi || 'G03',
      },
      fecha: new Date().toISOString().split('.')[0],
      folio: extractedData.folio || null,
      serie: undefined,
      forma_pago: formaPago,
      metodo_pago: 'PUE',
      tipo_comprobante: 'I',
      subtotal,
      iva,
      total,
      conceptos,
    };
  }

  private mapFormaPago(metodo?: string, formaCodigo?: string): string {
    if (formaCodigo && /^\d{2}$/.test(formaCodigo)) return formaCodigo;
    const m = (metodo || '').toUpperCase();
    if (m.includes('TARJETA') || m.includes('CREDITO')) return '04';
    if (m.includes('DEBITO')) return '28';
    if (m.includes('TRANSFERENCIA')) return '03';
    return '01'; // Efectivo por defecto
  }

  private buildCconceptos(data: any, subtotal: number): any[] {
    // Si hay productos extraídos, usarlos
    if (Array.isArray(data.productos) && data.productos.length > 0) {
      return data.productos.map((p: any) => ({
        clave_prod_serv: p.clave_prod_serv || '01010101',
        cantidad: p.cantidad || 1,
        clave_unidad: p.clave_unidad || 'ACT',
        unidad: 'Pieza',
        descripcion: p.descripcion || 'Producto',
        valor_unitario: p.precio_unitario || p.importe || subtotal,
        importe: p.importe || subtotal,
      }));
    }

    // Fallback: un concepto general
    const descripcion = data.concepto
      || data.tipo_ticket_detectado
      || 'Gasto general';

    return [{
      clave_prod_serv: '01010101',
      cantidad: 1,
      clave_unidad: 'ACT',
      unidad: 'Servicio',
      descripcion,
      valor_unitario: subtotal,
      importe: subtotal,
    }];
  }
}