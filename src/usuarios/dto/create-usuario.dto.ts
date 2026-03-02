import { IsEmail, IsString, MinLength, IsOptional, IsBoolean } from 'class-validator';

export class CreateUsuarioDto {
    @IsEmail({}, { message: 'El email debe ser válido' })
    email: string;

    @IsString({ message: 'El nombre debe ser texto' })
    @MinLength(3, { message: 'El nombre debe tener al menos 3 caracteres' })
    nombre: string;

    @IsString({ message: 'La contraseña debe ser texto' })
    @MinLength(6, { message: 'La contraseña debe tener al menos 6 caracteres' })
    password_hash: string;

    @IsOptional()
    @IsString()
    rfc?: string;

    @IsOptional()
    @IsString()
    razon_social?: string;

    @IsOptional()
    @IsBoolean()
    activo?: boolean;
}