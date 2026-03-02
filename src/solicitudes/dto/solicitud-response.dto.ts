import { EstatusSolicitud } from '../../entities/solicitud-facturacion.entity';

export class SolicitudResponseDto {
    id: string;
    estatus: EstatusSolicitud;
    imagen_url: string;
    datos_extraidios: any;
    cfdi_xml_url: string | null;
    cfdi_pdf_url: string | null;
    error_mensaje: string | null;
    fecha_creacion: Date;
    fecha_actualizacion: Date;
    usuario_id?: string;
    emisor_id?: string;
    receptor_id?: string;
}