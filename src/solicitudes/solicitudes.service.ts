import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { SolicitudFacturacion, EstatusSolicitud } from '../entities/solicitud-facturacion.entity';

@Injectable()
export class SolicitudesService {
    constructor(
        @InjectRepository(SolicitudFacturacion)
        private solicitudRepository: Repository<SolicitudFacturacion>,
    ) { }

    // En solicitudes.service.ts
    async create(createSolicitudDto: any): Promise<SolicitudFacturacion> {
        const solicitud = this.solicitudRepository.create({
            ...createSolicitudDto,
            estatus: EstatusSolicitud.PENDIENTE_OCR,
        });

        const saved = await this.solicitudRepository.save(solicitud);

        // TypeScript a veces piensa que saved puede ser un array
        // Esto asegura que devolvemos un solo objeto
        if (Array.isArray(saved)) {
            return saved[0];
        }

        return saved;
    }

    async findAll(filters?: any): Promise<SolicitudFacturacion[]> {
        const queryBuilder = this.solicitudRepository.createQueryBuilder('solicitud');

        if (filters?.estatus) {
            queryBuilder.andWhere('solicitud.estatus = :estatus', { estatus: filters.estatus });
        }

        if (filters?.usuario_id) {
            queryBuilder.andWhere('solicitud.usuario_id = :usuario_id', { usuario_id: filters.usuario_id });
        }

        return await queryBuilder
            .orderBy('solicitud.fecha_creacion', 'DESC')
            .getMany();
    }

    async findOne(id: string): Promise<SolicitudFacturacion> {
        const solicitud = await this.solicitudRepository.findOne({
            where: { id },
            relations: ['usuario', 'emisor', 'receptor'],
        });

        if (!solicitud) {
            throw new Error(`Solicitud con ID ${id} no encontrada`);
        }

        return solicitud;
    }

    async updateStatus(id: string, estatus: EstatusSolicitud, datosExtraidios?: any): Promise<void> {
        await this.solicitudRepository.update(id, {
            estatus,
            datos_extraidios: datosExtraidios,
        });
    }

    async update(id: string, updateSolicitudDto: any): Promise<SolicitudFacturacion> {
        await this.solicitudRepository.update(id, updateSolicitudDto);
        return await this.findOne(id);
    }

    async remove(id: string): Promise<void> {
        await this.solicitudRepository.delete(id);
    }
}