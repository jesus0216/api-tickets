import { Injectable } from '@nestjs/common';
import * as xmlbuilder from 'xmlbuilder';
import { CfdiDto } from './dto/cfdi.dto';
import axios from 'axios';

@Injectable()
export class CfdiService {
    
    // 1. Generar XML del CFDI
    generarXml(cfdiData: CfdiDto): string {
        const xml = xmlbuilder.create('cfdi:Comprobante', {
            version: '1.0',
            encoding: 'UTF-8',
        })
        .att('xmlns:cfdi', 'http://www.sat.gob.mx/cfd/4')
        .att('xmlns:xsi', 'http://www.w3.org/2001/XMLSchema-instance')
        .att('xsi:schemaLocation', 'http://www.sat.gob.mx/cfd/4 http://www.sat.gob.mx/sitio_internet/cfd/4/cfdv40.xsd')
        .att('Version', '4.0')
        .att('Fecha', cfdiData.fecha)
        .att('Folio', cfdiData.folio || '')
        .att('Serie', cfdiData.serie || '')
        .att('FormaPago', cfdiData.forma_pago)
        .att('MetodoPago', cfdiData.metodo_pago)
        .att('TipoDeComprobante', cfdiData.tipo_comprobante)
        .att('SubTotal', cfdiData.subtotal.toFixed(2))
        .att('Total', cfdiData.total.toFixed(2));

        // Agregar emisor
        const emisor = xml.ele('cfdi:Emisor', {
            Rfc: cfdiData.emisor.rfc,
            Nombre: cfdiData.emisor.nombre,
            RegimenFiscal: cfdiData.emisor.regimen_fiscal
        });

        // Agregar receptor
        const receptor = xml.ele('cfdi:Receptor', {
            Rfc: cfdiData.receptor.rfc,
            Nombre: cfdiData.receptor.nombre,
            UsoCFDI: cfdiData.receptor.uso_cfdi
        });

        // Agregar conceptos
        const conceptos = xml.ele('cfdi:Conceptos');
        
        cfdiData.conceptos.forEach(concepto => {
            conceptos.ele('cfdi:Concepto', {
                ClaveProdServ: concepto.clave_prod_serv,
                Cantidad: concepto.cantidad,
                ClaveUnidad: concepto.clave_unidad,
                Unidad: concepto.unidad || '',
                Descripcion: concepto.descripcion,
                ValorUnitario: concepto.valor_unitario.toFixed(2),
                Importe: concepto.importe.toFixed(2)
            });
        });

        // Agregar impuestos
        if (cfdiData.iva > 0) {
            const impuestos = xml.ele('cfdi:Impuestos', {
                TotalImpuestosTrasladados: cfdiData.iva.toFixed(2)
            });
            
            const traslados = impuestos.ele('cfdi:Traslados');
            traslados.ele('cfdi:Traslado', {
                Base: cfdiData.subtotal.toFixed(2),
                Impuesto: '002',
                TipoFactor: 'Tasa',
                TasaOCuota: '0.160000',
                Importe: cfdiData.iva.toFixed(2)
            });
        }

        return xml.end({ pretty: true });
    }

    // 2. Timbrar CFDI con PAC
    async timbrarCfdi(xml: string, pacConfig: any): Promise<any> {
        try {
            // Aquí iría la integración con el PAC (Facturama, SW, etc.)
            // Ejemplo con Facturama:
            const response = await axios.post('https://apisandbox.facturama.mx/cfdi', 
                xml, {
                headers: {
                    'Content-Type': 'application/xml',
                    'Authorization': `Basic ${Buffer.from(`${pacConfig.user}:${pacConfig.password}`).toString('base64')}`
                }
            });
            
            return response.data;
        } catch (error) {
            console.error('Error al timbrar CFDI:', error);
            throw new Error('Error al timbrar CFDI');
        }
    }

    // 3. Generar CFDI a partir de datos extraídos de OCR
    generarCfdiDesdeTicket(extractedData: any, empresaData: any): CfdiDto {
        // Mapear datos extraídos a CFDI
        return {
            emisor: {
                rfc: extractedData.rfc_emisor || 'XAXX010101000',
                nombre: extractedData.nombre_emisor || 'Proveedor',
                regimen_fiscal: '601' // General de Ley
            },
            receptor: {
                rfc: empresaData.rfc,
                nombre: empresaData.razon_social,
                uso_cfdi: 'G03' // Gastos en general
            },
            fecha: new Date().toISOString().split('.')[0],
            folio: extractedData.folio,
            forma_pago: '01', // Efectivo
            metodo_pago: 'PUE', // Pago en una sola exhibición
            tipo_comprobante: 'I', // Ingreso
            subtotal: extractedData.subtotal || extractedData.monto_total || 0,
            iva: extractedData.iva || 0,
            total: extractedData.monto_total || 0,
            conceptos: [{
                clave_prod_serv: '84111506', // Servicios de hospedaje
                cantidad: 1,
                clave_unidad: 'ACT',
                unidad: 'Servicio',
                descripcion: extractedData.concepto || 'Gasto de viaje',
                valor_unitario: extractedData.subtotal || extractedData.monto_total || 0,
                importe: extractedData.subtotal || extractedData.monto_total || 0
            }]
        };
    }
}