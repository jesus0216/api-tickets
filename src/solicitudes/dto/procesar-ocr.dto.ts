import { IsOptional, IsNumber, IsString, IsDateString } from 'class-validator';

export class DatosOcrDto {
    @IsOptional()
    @IsNumber()
    monto_total?: number;

    @IsOptional()
    @IsDateString()
    fecha?: string;

    @IsOptional()
    @IsString()
    rfc_emisor?: string;

    @IsOptional()
    @IsString()
    nombre_emisor?: string;

    @IsOptional()
    @IsString()
    concepto?: string;

    @IsOptional()
    @IsString()
    metodo_pago?: string;

    @IsOptional()
    @IsString()
    forma_pago?: string;

    [key: string]: any;
}

export class ProcesarOcrDto {
    @IsOptional()
    datos_extraidos?: DatosOcrDto;
}