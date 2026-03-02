import { Controller, Post, Body, UseGuards, Param, Get, NotFoundException } from '@nestjs/common';
import { CfdiService } from './cfdi.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { SolicitudesService } from '../solicitudes/solicitudes.service';
import { UsuariosService } from '../usuarios/usuarios.service';

@Controller('cfdi')
@UseGuards(JwtAuthGuard)
export class CfdiController {
    constructor(
        private readonly cfdiService: CfdiService,
        private readonly solicitudesService: SolicitudesService,
        private readonly usuariosService: UsuariosService,
    ) {}

    @Post('generar/:solicitudId')
    async generarCfdi(@Param('solicitudId') solicitudId: string) {
        // 1. Obtener solicitud con datos extraídos
        const solicitud = await this.solicitudesService.findOne(solicitudId);
        
        if (!solicitud) {
            return { error: 'Solicitud no encontrada' };
        }

        if (solicitud.estatus !== 'datos_extraidios') {
            return { error: 'La solicitud no tiene datos OCR procesados' };
        }

        // 2. Obtener datos de la empresa (receptor)
        const usuario = await this.usuariosService.findById(solicitud.usuario?.id);
        
        if (!usuario) {
            return { error: 'Usuario no encontrado' };
        }

        const empresaData = {
            rfc: usuario.rfc || 'XAXX010101000',
            razon_social: usuario.razon_social || usuario.nombre,
        };

        // 3. Generar CFDI con datos extraídos
        const cfdiData = this.cfdiService.generarCfdiDesdeTicket(
            solicitud.datos_extraidios,
            empresaData
        );

        // 4. Generar XML
        const xml = this.cfdiService.generarXml(cfdiData);

        // 5. Guardar XML en la solicitud
        const xmlUrl = `/cfdi/xml/${solicitudId}.xml`;
        await this.solicitudesService.update(solicitudId, {
            cfdi_xml_url: xmlUrl,
            estatus: 'cfdi_generado'
        });

        return {
            message: 'CFDI generado exitosamente',
            solicitudId,
            cfdiData,
            xml
        };
    }

    @Get('preview/:solicitudId')
    async previewCfdi(@Param('solicitudId') solicitudId: string) {
        const solicitud = await this.solicitudesService.findOne(solicitudId);
        
        if (!solicitud || !solicitud.datos_extraidios) {
            return { error: 'No hay datos para generar CFDI' };
        }

        const usuario = await this.usuariosService.findById(solicitud.usuario?.id);
        
        const empresaData = {
            rfc: usuario?.rfc || 'XAXX010101000',
            razon_social: usuario?.razon_social || 'Empresa de Prueba',
        };

        return {
            solicitudId,
            extractedData: solicitud.datos_extraidios,
            cfdiPreview: this.cfdiService.generarCfdiDesdeTicket(
                solicitud.datos_extraidios,
                empresaData
            )
        };
    }
}