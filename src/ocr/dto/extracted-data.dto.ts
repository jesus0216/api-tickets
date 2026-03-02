export class ExtractedDataDto {
    // Datos del emisor
    nombre_emisor?: string;
    rfc_emisor?: string;
    domicilio_emisor?: string;
    
    // Datos del ticket
    fecha?: string;
    hora?: string;
    folio?: string;
    serie?: string;
    
    // Conceptos
    concepto?: string;
    lineas?: string[];
    productos?: Array<{
        descripcion: string;
        cantidad?: number;
        precio_unitario?: number;
        importe?: number;
    }>;
    
    // Montos
    monto_total?: number;
    subtotal?: number;
    iva?: number;
    propina?: number;
    descuento?: number;
    total?: number;
    
    // Pago
    metodo_pago?: string;
    forma_pago?: string;
    cambio?: number;
    
    // Metadatos
    raw_text?: string;
    confianza_ocr?: number;
}