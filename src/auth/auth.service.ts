import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { UsuariosService } from '../usuarios/usuarios.service';

@Injectable()
export class AuthService {
    constructor(
        private usuariosService: UsuariosService,
        private jwtService: JwtService,
    ) { }

    async validateUser(email: string, password: string): Promise<any> {
        const usuario = await this.usuariosService.findByEmail(email);

        if (usuario && await bcrypt.compare(password, usuario.password_hash)) {
            const { password_hash, ...result } = usuario;
            return result;
        }

        return null;
    }

    async login(usuario: any) {
        const payload = {
            email: usuario.email,
            sub: usuario.id,
            nombre: usuario.nombre
        };

        return {
            access_token: this.jwtService.sign(payload),
            usuario: {
                id: usuario.id,
                email: usuario.email,
                nombre: usuario.nombre,
            },
        };
    }

    async register(createUsuarioDto: any) {
        const hashedPassword = await bcrypt.hash(createUsuarioDto.password, 10);

        const usuario = await this.usuariosService.create({
            ...createUsuarioDto,
            password_hash: hashedPassword,
        });

        return this.login(usuario);
    }
}