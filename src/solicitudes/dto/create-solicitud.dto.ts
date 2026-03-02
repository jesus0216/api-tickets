import { IsUrl, IsOptional, IsUUID, IsString, IsNumber, IsDateString } from 'class-validator';

export class CreateSolicitudDto {
    @IsUrl({}, { message: 'La URL de la imagen debe ser válida' })
    imagen_url: string;

    @IsOptional()
    @IsUUID('4', { message: 'El ID de usuario debe ser un UUID válido' })
    usuario_id?: string;

    @IsOptional()
    @IsUUID('4', { message: 'El ID de emisor debe ser un UUID válido' })
    emisor_id?: string;

    @IsOptional()
    @IsUUID('4', { message: 'El ID de receptor debe ser un UUID válido' })
    receptor_id?: string;

    @IsOptional()
    metadata?: any;
}