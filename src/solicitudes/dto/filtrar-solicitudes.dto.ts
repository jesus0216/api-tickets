import { IsEnum, IsOptional, IsUUID, IsDateString } from 'class-validator';
import { EstatusSolicitud } from '../../entities/solicitud-facturacion.entity';

export class FiltrarSolicitudesDto {
    @IsOptional()
    @IsEnum(EstatusSolicitud, { message: 'El estatus no es válido' })
    estatus?: EstatusSolicitud;

    @IsOptional()
    @IsUUID('4', { message: 'El ID de usuario debe ser un UUID válido' })
    usuario_id?: string;

    @IsOptional()
    @IsDateString()
    fecha_desde?: string;

    @IsOptional()
    @IsDateString()
    fecha_hasta?: string;

    @IsOptional()
    limit?: number;

    @IsOptional()
    offset?: number;
}