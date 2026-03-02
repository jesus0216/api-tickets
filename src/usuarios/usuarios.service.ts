import { Injectable, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Usuario } from '../entities/usuario.entity';

@Injectable()
export class UsuariosService {
    constructor(
        @InjectRepository(Usuario)
        private usuariosRepository: Repository<Usuario>,
    ) { }

    async findByEmail(email: string): Promise<Usuario | null> {
        return await this.usuariosRepository.findOne({ where: { email } });
    }

    async create(createUsuarioDto: any): Promise<Usuario> {
        // Verificar si el email ya existe
        const existingUser = await this.findByEmail(createUsuarioDto.email);
        if (existingUser) {
            throw new ConflictException('El email ya está registrado');
        }

        const usuario = this.usuariosRepository.create(createUsuarioDto);

        // MISMA LÓGICA QUE EN SOLICITUDES.SERVICE.TS
        const saved = await this.usuariosRepository.save(usuario);

        // TypeScript a veces piensa que saved puede ser un array
        // Esto asegura que devolvemos un solo objeto
        if (Array.isArray(saved)) {
            return saved[0];
        }

        return saved;
    }

    async findById(id: string): Promise<Usuario | null> {
        return await this.usuariosRepository.findOne({ where: { id } });
    }
}