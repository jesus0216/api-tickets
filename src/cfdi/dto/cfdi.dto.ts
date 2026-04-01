export class CfdiDto {
    // Datos del emisor (quien vende)
    emisor: {
        rfc: string;
        nombre: string;
        regimen_fiscal: string;
    };
    
    // Datos del receptor (la empresa)
    receptor: {
        rfc: string;
        nombre: string;
        uso_cfdi: string;
        nombre_personal?: string; // Para mostrar en PDF
        razon_social?: string;    // Para mostrar en PDF
    };
    
    // Datos del comprobante
    fecha: string;
    serie?: string;
    folio?: string;
    forma_pago: string;
    metodo_pago: string;
    tipo_comprobante: string;
    
    // Montos
    subtotal: number;
    iva: number;
    total: number;
    
    // Conceptos
    conceptos: Array<{
        clave_prod_serv: string;
        cantidad: number;
        clave_unidad: string;
        unidad?: string;
        descripcion: string;
        valor_unitario: number;
        importe: number;
    }>;
}