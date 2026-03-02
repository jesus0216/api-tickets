import { PartialType } from '@nestjs/mapped-types';
import { CreateSolicitudDto } from './create-solicitud.dto';
import { IsEnum, IsOptional, IsUrl, IsString } from 'class-validator';
import { EstatusSolicitud } from '../../entities/solicitud-facturacion.entity';

export class UpdateSolicitudDto extends PartialType(CreateSolicitudDto) {
    @IsOptional()
    @IsEnum(EstatusSolicitud, { message: 'El estatus no es válido' })
    estatus?: EstatusSolicitud;

    @IsOptional()
    datos_extraidios?: any;

    @IsOptional()
    @IsUrl()
    cfdi_xml_url?: string;

    @IsOptional()
    @IsUrl()
    cfdi_pdf_url?: string;

    @IsOptional()
    @IsString()
    error_mensaje?: string;
}