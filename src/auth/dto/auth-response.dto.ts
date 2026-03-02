export class AuthResponseDto {
    access_token: string;
    usuario: {
        id: string;
        email: string;
        nombre: string;
        rfc?: string;
        razon_social?: string;
    };
}