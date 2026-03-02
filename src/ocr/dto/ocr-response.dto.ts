export class OcrResponseDto {
    success: boolean;
    text?: string;
    extractedData?: {
        monto_total?: number;
        fecha?: string;
        rfc_emisor?: string;
        nombre_emisor?: string;
        concepto?: string;
        metodo_pago?: string;
    };
    error?: string;
    solicitudId?: string;
}