import { Controller, Post, Get, Param, UseGuards, Request, NotFoundException, UnauthorizedException, BadRequestException } from '@nestjs/common';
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
  async generarCfdi(
    @Param('solicitudId') solicitudId: string,
    @Request() req,
  ) {
    // 1. Obtener la solicitud
    const solicitud = await this.solicitudesService.findOne(solicitudId);
    
    if (!solicitud) {
      throw new NotFoundException('Solicitud no encontrada');
    }

    // 2. VERIFICAR que la solicitud pertenece al usuario del token
    if (solicitud.usuario?.id !== req.user.userId) {  // ← CORREGIDO
      throw new UnauthorizedException('Esta solicitud no te pertenece');
    }

    // 3. Verificar que tiene datos extraídos
    if (!solicitud.datos_extraidios) {
      throw new BadRequestException('La solicitud no tiene datos extraídos');
    }

    // 4. Obtener el usuario (RECEPTOR) - DEL TOKEN
    const usuario = await this.usuariosService.findById(req.user.userId);
    
    if (!usuario) {
      throw new NotFoundException('Usuario no encontrado');
    }

    // 5. Extraer datos del ticket (EMISOR)
    const datosTicket = solicitud.datos_extraidios;

    // 6. Preparar datos para CFDI
    const cfdiData = {
      emisor: {
        rfc: datosTicket?.rfc_emisor || 'XAXX010101000',
        nombre: datosTicket?.nombre_emisor || 'Proveedor',
        regimen_fiscal: datosTicket?.regimen_fiscal || '601',
      },
      receptor: {
        rfc: usuario.rfc || 'XAXX010101000',
        nombre: usuario.razon_social || usuario.nombre,
        uso_cfdi: datosTicket?.uso_cfdi || 'G03',
      },
      fecha: new Date().toISOString(),
      folio: datosTicket?.folio || 'N/A',
      forma_pago: '01',  // ← AGREGADO
      metodo_pago: 'PUE',  // ← AGREGADO
      tipo_comprobante: 'I',  // ← AGREGADO
      subtotal: datosTicket?.subtotal || datosTicket?.monto_total || 0,
      iva: datosTicket?.iva || 0,
      total: datosTicket?.monto_total || 0,
      conceptos: datosTicket?.conceptos ? datosTicket.conceptos.map(c => ({
        clave_prod_serv: '84111506',
        cantidad: 1,
        clave_unidad: 'ACT',
        unidad: 'Servicio',
        descripcion: c,
        valor_unitario: (datosTicket?.monto_total || 0) / datosTicket.conceptos.length,
        importe: (datosTicket?.monto_total || 0) / datosTicket.conceptos.length,
      })) : [{
        clave_prod_serv: '84111506',
        cantidad: 1,
        clave_unidad: 'ACT',
        unidad: 'Servicio',
        descripcion: datosTicket?.concepto || 'Gasto de viaje',
        valor_unitario: datosTicket?.monto_total || 0,
        importe: datosTicket?.monto_total || 0,
      }],
    };

    // 7. Generar XML
    const xml = this.cfdiService.generarXml(cfdiData);

    // 8. Guardar referencia
    const xmlUrl = `/cfdi/xml/${solicitudId}.xml`;
    await this.solicitudesService.update(solicitudId, {
      cfdi_xml_url: xmlUrl,
      estatus: 'cfdi_generado',
    });

    return {
      message: 'CFDI generado exitosamente',
      solicitudId,
      cfdiData,
      xml,
    };
  }

  @Get('preview/:solicitudId')
  async previewCfdi(
    @Param('solicitudId') solicitudId: string,
    @Request() req,
  ) {
    const solicitud = await this.solicitudesService.findOne(solicitudId);
    
    if (!solicitud) {
      throw new NotFoundException('Solicitud no encontrada');
    }

    if (solicitud.usuario?.id !== req.user.userId) {  // ← CORREGIDO
      throw new UnauthorizedException('Esta solicitud no te pertenece');
    }

    if (!solicitud.datos_extraidios) {
      throw new BadRequestException('La solicitud no tiene datos extraídos');
    }

    const usuario = await this.usuariosService.findById(req.user.userId);
    
    if (!usuario) {
      throw new NotFoundException('Usuario no encontrado');
    }

    return {
      solicitudId,
      datosExtraidos: solicitud.datos_extraidios,
      datosUsuario: {
        rfc: usuario.rfc,
        nombre: usuario.razon_social || usuario.nombre,
      },
    };
  }
}