import { 
  Controller, Post, UseInterceptors, UploadedFile, 
  UseGuards, Body, BadRequestException, Param, Request
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { OcrService } from './ocr.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { diskStorage } from 'multer';
import { extname } from 'path';
import { SolicitudesService } from '../solicitudes/solicitudes.service';
import { UsuariosService } from '../usuarios/usuarios.service';
import { EstatusSolicitud } from '../entities/solicitud-facturacion.entity';
import { CfdiService } from '../cfdi/cfdi.service';
import { PdfService } from '../pdf/pdf.service';
import * as fs from 'fs';

@Controller('ocr')
@UseGuards(JwtAuthGuard)
export class OcrController {
  constructor(
    private readonly ocrService: OcrService,
    private readonly solicitudesService: SolicitudesService,
    private readonly usuariosService: UsuariosService,
    private readonly cfdiService: CfdiService,
    private readonly pdfService: PdfService,
  ) {}

  @Post('upload/:solicitudId')
  @UseInterceptors(FileInterceptor('file', {
    storage: diskStorage({
      destination: './uploads/temp',
      filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
        const ext = extname(file.originalname);
        cb(null, `${file.fieldname}-${uniqueSuffix}${ext}`);
      },
    }),
  }))
  async uploadAndProcess(
    @UploadedFile() file: Express.Multer.File,
    @Param('solicitudId') solicitudId: string,
    @Request() req,
  ) {
    if (!file) {
      throw new BadRequestException('No se subió ningún archivo');
    }

    const imageUrl = `http://localhost:3001/uploads/temp/${file.filename}`;

    const solicitud = await this.solicitudesService.findOne(solicitudId);

    if (solicitud.usuario?.id !== req.user.userId) {
      throw new BadRequestException('No autorizado');
    }

    await this.solicitudesService.update(solicitudId, {
      imagen_url: imageUrl,
    });

    const result = await this.ocrService.extractFromImage(file.path);

    if (!result.success) {
      throw new BadRequestException(result.error);
    }

    // ✅ FIX: null-check antes de usar usuario
    const usuario = await this.usuariosService.findById(req.user.userId);

    if (!usuario) {
      throw new BadRequestException('Usuario no encontrado');
    }

    const extractedData = {
      ...result.extractedData,
      receptor: {
        id: usuario.id,           // ✅ ya no es posiblemente null
        rfc: usuario.rfc,
        nombre: usuario.nombre,
        // nombre: usuario.razon_social || usuario.nombre,
        razon_social: usuario.razon_social,
        email: usuario.email,
      },
      
      metadata: {
        metodo_extraccion: result.metodo,
        fecha_procesamiento: new Date().toISOString(),
      }
    };

    // 🧾 GENERAR CFDI
    // ✅ FIX: se elimina extractedData.ticket que no existía en el tipo
    const cfdiData = this.cfdiService.generarCfdiDesdeTicket(
      extractedData,
      usuario,
    );

    const xml = this.cfdiService.generarXml(cfdiData);

    const xmlDir = './uploads/cfdi/xml';
    if (!fs.existsSync(xmlDir)) {
      fs.mkdirSync(xmlDir, { recursive: true });
    }

    const xmlPath = `${xmlDir}/${solicitudId}.xml`;
    fs.writeFileSync(xmlPath, xml);

    // 📄 GENERAR PDF
    const pdfPath = await this.pdfService.generarPdfCfdi(cfdiData, solicitudId);

    await this.solicitudesService.update(solicitudId, {
      cfdi_xml_url: xmlPath,
      cfdi_pdf_url: pdfPath,
    });

    await this.solicitudesService.updateStatus(
      solicitudId,
      EstatusSolicitud.CFDI_GENERADO,
      extractedData,
    );

    return {
      message: '✅ CFDI y PDF generados',
      xmlPath,
      pdfPath,
      extractedData,
    };
  }
}