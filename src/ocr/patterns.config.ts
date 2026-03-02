export interface TicketPattern {
    name: string;
    patterns: {
        nombre_emisor?: RegExp[];
        rfc?: RegExp[];
        fecha?: RegExp[];
        total?: RegExp[];
        folio?: RegExp[];
        subtotal?: RegExp[];
        iva?: RegExp[];
        propina?: RegExp[];
        metodo_pago?: RegExp[];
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
            rfc: [
                /RFC[:\s]*([A-ZÑ&]{3,4}[0-9]{2}[0-1][0-9][0-3][0-9][A-Z0-9]{2}[0-9A-Z])/i,
                /R\.?F\.?C\.?[:\s]*([A-ZÑ&]{3,4}[0-9]{2}[0-1][0-9][0-3][0-9][A-Z0-9]{2}[0-9A-Z])/i,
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
            ]
        }
    },
    {
        name: 'Supermercado',
        patterns: {
            nombre_emisor: [
                /(WALMART|SORIANA|CHEDRAUI|COMERCIAL MEXICANA)/i,
            ],
            total: [
                /TOTAL\s*\$?\s*([0-9,]+\.?[0-9]{0,2})/i,
            ]
        }
    },
    {
        name: 'Genérico',
        patterns: {
            nombre_emisor: [
                /^([A-ZÑÁÉÍÓÚ\s]{5,50})$/m,
            ],
            rfc: [
                /\b([A-ZÑ&]{3,4}[0-9]{2}[0-1][0-9][0-3][0-9][A-Z0-9]{2}[0-9A-Z])\b/,
            ],
            fecha: [
                /(\d{2})[\/\-](\d{2})[\/\-](\d{4})/,
                /(\d{4})[\/\-](\d{2})[\/\-](\d{2})/,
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
            ]
        }
    }
];