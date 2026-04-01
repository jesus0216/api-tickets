export interface TicketPattern {
    name: string;
    patterns: {
        nombre_emisor?: RegExp[];
        rfc_emisor?: RegExp[];
        fecha?: RegExp[];
        folio?: RegExp[];
        total?: RegExp[];
        subtotal?: RegExp[];
        iva?: RegExp[];
        propina?: RegExp[];
        metodo_pago?: RegExp[];
        concepto?: RegExp[];
        regimen_fiscal?: RegExp[];
        codigo_postal?: RegExp[];
        uso_cfdi?: RegExp[];
    };
}

export const ticketPatterns: TicketPattern[] = [
    {
        name: 'CAPUFE',
        patterns: {
            nombre_emisor: [
                /Plaza de Cobro.*/i,
                /CAPUFE/i,
            ],
            fecha: [
                /(\d{2})\/(\d{2})\/(\d{4})\s+(\d{2}):(\d{2}):(\d{2})/,
            ],
            folio: [
                /FOLIO:\s*(\d+)/i,
            ],
            total: [
                /CLASE:.*?\s+(\d+\.?\d*)/i,
            ],
            rfc_emisor: [
                /CAP[0-9]{10}/i,
            ]
        }
    },
    {
        name: 'Restaurante',
        patterns: {
            nombre_emisor: [
                /RESTAURANTE\s+([A-ZÑÁÉÍÓÚ\s]+)/i,
                /([A-ZÑÁÉÍÓÚ\s]+)\s+SA DE CV/i,
            ],
            rfc_emisor: [
                /RFC[:\s]*([A-ZÑ&]{3,4}[0-9]{2}[0-1][0-9][0-3][0-9][A-Z0-9]{2}[0-9A-Z])/i,
            ],
            fecha: [
                /Fecha de Ticket:\s*(\d{2})\/(\w{3})\/(\d{2,4})/i,
                /(\d{2})\/(\d{2})\/(\d{4})/,
            ],
            total: [
                /Total\s*\$?\s*([0-9,]+\.?[0-9]{0,2})/i,
            ],
            propina: [
                /PROPINA\s*\$?\s*([0-9,]+\.?[0-9]{0,2})/i,
            ],
            concepto: [
                /.*/,
            ]
        }
    },
    {
        name: 'Hotel',
        patterns: {
            nombre_emisor: [
                /HOTEL\s+([A-ZÑÁÉÍÓÚ\s]+)/i,
                /([A-ZÑÁÉÍÓÚ\s]+)\s+HOTEL/i,
            ],
            rfc_emisor: [
                /RFC[:\s]*([A-ZÑ&]{3,4}[0-9]{2}[0-1][0-9][0-3][0-9][A-Z0-9]{2}[0-9A-Z])/i,
            ],
            fecha: [
                /(\d{2})\/(\d{2})\/(\d{4})/,
                /Fecha:\s*(\d{2})\/(\d{2})\/(\d{4})/i,
            ],
            total: [
                /Total\s*\$?\s*([0-9,]+\.?[0-9]{0,2})/i,
                /TOTAL A PAGAR\s*\$?\s*([0-9,]+\.?[0-9]{0,2})/i,
            ],
            metodo_pago: [
                /(EFECTIVO|TARJETA|CREDITO|DEBITO)/i,
            ],
            uso_cfdi: [
                /D07/i,  // Código para hospedaje
            ]
        }
    },
    {
        name: 'Genérico',
        patterns: {
            nombre_emisor: [
                /^([A-ZÑÁÉÍÓÚ\s]{5,50})$/m,
            ],
            rfc_emisor: [
                /\b([A-ZÑ&]{3,4}[0-9]{2}[0-1][0-9][0-3][0-9][A-Z0-9]{2}[0-9A-Z])\b/,
            ],
            fecha: [
                /(\d{2})[\/\-](\d{2})[\/\-](\d{4})/,
            ],
            total: [
                /TOTAL\s*[:.]?\s*\$?\s*([0-9,]+\.?[0-9]{0,2})/i,
                /\$?\s*([0-9,]+\.?[0-9]{0,2})\s*$/m,
            ],
            folio: [
                /FOLIO[:\s]*([A-Z0-9-]+)/i,
                /#\s*(\d{5,})/,
            ],
            metodo_pago: [
                /(EFECTIVO|TARJETA|TRANSFERENCIA|CREDITO|DEBITO)/i,
            ],
            codigo_postal: [
                /\b(\d{5})\b/,
            ],
            regimen_fiscal: [
                /601|603|605|606|607|608|610|611|612|614|615|616|620|621|622|623|624|625|626/i,
            ]
        }
    }
];