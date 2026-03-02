import { Body, Controller, Post, Get, Param, UseGuards, Query } from '@nestjs/common';
import { SolicitudesService } from './solicitudes.service';
import { CreateSolicitudDto } from './dto/create-solicitud.dto';
import { FiltrarSolicitudesDto } from './dto/filtrar-solicitudes.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { EstatusSolicitud } from '../entities/solicitud-facturacion.entity'; // ← IMPORTA ESTO

@Controller('solicitudes')
@UseGuards(JwtAuthGuard)
export class SolicitudesController {
    constructor(private solicitudesService: SolicitudesService) { }

    // ✅ POST para crear solicitud (esto ya lo tienes bien)
    @Post()
    async create(@Body() createSolicitudDto: CreateSolicitudDto) {
        return this.solicitudesService.create(createSolicitudDto);
    }

    // ✅ NUEVO método para procesar OCR
    @Post(':id/procesar-ocr')
    async procesarOCR(@Param('id') id: string) {
        const datosSimulados = {
            monto_total: 1500.50,
            fecha: new Date().toISOString().split('T')[0],
            rfc_emisor: 'XAXX010101000',
            nombre_emisor: 'Hotel Ejemplo S.A. de C.V.',
            concepto: 'Hospedaje',
        };

        await this.solicitudesService.updateStatus(
            id,
            EstatusSolicitud.DATOS_EXTRAIDOS,
            datosSimulados
        );

        return {
            mensaje: 'Procesamiento OCR simulado exitosamente',
            solicitud_id: id,
            datos: datosSimulados,
        };
    }

    @Get()
    async findAll(@Query() filters: FiltrarSolicitudesDto) {
        return this.solicitudesService.findAll(filters);
    }

    @Get(':id')
    async findOne(@Param('id') id: string) {
        return this.solicitudesService.findOne(id);
    }
}