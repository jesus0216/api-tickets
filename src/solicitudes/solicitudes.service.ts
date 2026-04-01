import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { SolicitudFacturacion, EstatusSolicitud, } from '../entities/solicitud-facturacion.entity';
import { CreateSolicitudDto } from './dto/create-solicitud.dto';

@Injectable()
export class SolicitudesService {

  constructor(
    @InjectRepository(SolicitudFacturacion)
    private solicitudRepository: Repository<SolicitudFacturacion>,
  ) {}

  async create(createSolicitudDto: CreateSolicitudDto): Promise<SolicitudFacturacion> {

  if (!createSolicitudDto.usuario_id) {
    throw new Error('El usuario_id es obligatorio');
  }

  console.log('📝 Creando solicitud para usuario:', createSolicitudDto.usuario_id);

  const solicitud = this.solicitudRepository.create({
  imagen_url: createSolicitudDto.imagen_url,
  estatus: EstatusSolicitud.PENDIENTE_OCR,

  usuario: { id: createSolicitudDto.usuario_id },

  emisor: createSolicitudDto.emisor_id
    ? { id: createSolicitudDto.emisor_id }
    : undefined, // 👈 NUNCA null

  receptor: createSolicitudDto.receptor_id
    ? { id: createSolicitudDto.receptor_id }
    : undefined, // 👈 NUNCA null
});
  return await this.solicitudRepository.save(solicitud);
}

  async findAll(filters?: any): Promise<SolicitudFacturacion[]> {

    const queryBuilder = this.solicitudRepository.createQueryBuilder('solicitud');

    if (filters?.estatus) {
      queryBuilder.andWhere('solicitud.estatus = :estatus', { estatus: filters.estatus });
    }

    if (filters?.usuario_id) {
      queryBuilder.andWhere('solicitud.usuario_id = :usuario_id', {
        usuario_id: filters.usuario_id,
      });
    }

    return await queryBuilder
      .orderBy('solicitud.fecha_creacion', 'DESC')
      .getMany();
  }

  async findOne(id: string): Promise<SolicitudFacturacion> {

    const solicitud = await this.solicitudRepository.findOne({
      where: { id },
      relations: ['usuario'],
    });

    if (!solicitud) {
      throw new Error(`Solicitud con ID ${id} no encontrada`);
    }

    return solicitud;
  }

  async update(id: string, updateData: any): Promise<SolicitudFacturacion> {

    await this.solicitudRepository.update(id, updateData);
    return this.findOne(id);
  }

  async updateStatus(
    id: string,
    estatus: EstatusSolicitud,
    datosExtraidios?: any,
  ): Promise<void> {

    await this.solicitudRepository.update(id, {
      estatus,
      datos_extraidios: datosExtraidios,
    });
  }

  async remove(id: string): Promise<void> {
    await this.solicitudRepository.delete(id);
  }
}