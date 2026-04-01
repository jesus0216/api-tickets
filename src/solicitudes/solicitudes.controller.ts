import { Controller, Post, Get, Param, UseGuards, Body, Request, Query, UnauthorizedException } from '@nestjs/common';
import { SolicitudesService } from './solicitudes.service';
import { CreateSolicitudDto } from './dto/create-solicitud.dto';
import { FiltrarSolicitudesDto } from './dto/filtrar-solicitudes.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller('solicitudes')
@UseGuards(JwtAuthGuard)
export class SolicitudesController {
    constructor(private readonly solicitudesService: SolicitudesService) { }


    @Post()
    @UseGuards(JwtAuthGuard)
async create(
  @Body() createSolicitudDto: CreateSolicitudDto,
  @Request() req,
) {
  // 👇 LOG PARA VERIFICAR
  console.log('🟢 Token userId:', req.user.userId);
  
  if (!req.user.userId) {
    throw new Error('No se pudo obtener el usuario del token');
  }

  return this.solicitudesService.create({
    ...createSolicitudDto,
    usuario_id: req.user.userId,  // ← ¡ESTA LÍNEA ES CRÍTICA!
  });
}

    @Get()
    async findAll(
        @Query() filters: FiltrarSolicitudesDto,
        @Request() req,
    ) {
        // Filtrar por usuario automáticamente
        return this.solicitudesService.findAll({
            ...filters,
            usuario_id: req.user.userId,
        });
    }

    @Get(':id')
    async findOne(
        @Param('id') id: string,
        @Request() req,
    ) {
        const solicitud = await this.solicitudesService.findOne(id);

        // Verificar que pertenece al usuario
        if (solicitud.usuario?.id !== req.user.userId) {  // ← CORREGIDO
            throw new UnauthorizedException('Esta solicitud no te pertenece');
        }

        return solicitud;
    }

    @Get(':id/autofill')
async getAutofill(
  @Param('id') id: string,
  @Request() req,
) {
  const solicitud = await this.solicitudesService.findOne(id);

  if (solicitud.usuario?.id !== req.user.userId) {
    throw new UnauthorizedException();
  }

  const data = solicitud.datos_extraidios;

  return {
    emisor: data?.emisor,
    receptor: data?.receptor,
    ticket: data?.ticket,
  };
}
}