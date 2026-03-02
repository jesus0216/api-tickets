import { IsString, IsEmail, IsOptional, Length, MinLength } from 'class-validator';

export class CreateEmisorDto {
    @IsString()
    @Length(12, 13, { message: 'El RFC debe tener 12 o 13 caracteres' })
    rfc: string;

    @IsString()
    @MinLength(3, { message: 'La razón social debe tener al menos 3 caracteres' })
    razon_social: string;

    @IsOptional()
    @IsString()
    regimen_fiscal?: string;

    @IsOptional()
    @IsString()
    @Length(5, 5, { message: 'El código postal debe tener 5 dígitos' })
    codigo_postal?: string;

    @IsOptional()
    @IsEmail()
    email?: string;
}