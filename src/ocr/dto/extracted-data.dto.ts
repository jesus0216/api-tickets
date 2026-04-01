import { TipoTicket } from '../ticket-detector.service';

export class ExtractedDataDto {
  // ============================================
  // DATOS DEL EMISOR (quien vende)
  // ============================================
  nombre_emisor?: string;
  rfc_emisor?: string;
  regimen_fiscal?: string;
  codigo_postal?: string;
  direccion?: string;
  email?: string;
  
  // ============================================
  // DATOS DEL TICKET / FACTURA
  // ============================================
  fecha?: string;
  hora?: string;
  folio?: string;
  serie?: string;
  tipo_comprobante?: string;
  
  // ============================================
  // CONCEPTOS / PRODUCTOS
  // ============================================
  concepto?: string;
  lineas?: string[];
  productos?: Array<{
    descripcion: string;
    cantidad?: number;
    precio_unitario?: number;
    importe?: number;
    clave_unidad?: string;
    clave_prod_serv?: string;
  }>;
  
  // ============================================
  // MONTOS
  // ============================================
  monto_total?: number;
  subtotal?: number;
  iva?: number;
  propina?: number;
  descuento?: number;
  total?: number;
  
  // ============================================
  // DATOS DE PAGO
  // ============================================
  metodo_pago?: string;
  forma_pago?: string;
  moneda?: string;
  tipo_cambio?: number;
  
  // ============================================
  // USO DE CFDI
  // ============================================
  uso_cfdi?: string;
  
  // ============================================
  // METADATOS
  // ============================================
  raw_text?: string;
  confianza_ocr?: number;
  tipo_ticket_detectado?: string;
  tipo_ticket?: TipoTicket; // ✅ FIX: propiedad agregada
}