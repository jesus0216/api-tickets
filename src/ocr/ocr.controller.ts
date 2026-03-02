import { 
    Controller, Post, UseInterceptors, UploadedFile, 
    UseGuards, Body, BadRequestException, Param 
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { OcrService } from './ocr.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { diskStorage } from 'multer';
import { extname } from 'path';
import { SolicitudesService } from '../solicitudes/solicitudes.service';
import { EstatusSolicitud } from '../entities/solicitud-facturacion.entity';

@Controller('ocr')
@UseGuards(JwtAuthGuard)
export class OcrController {
    constructor(
        private readonly ocrService: OcrService,
        private readonly solicitudesService: SolicitudesService,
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
        limits: {
            fileSize: 5 * 1024 * 1024,
        },
        fileFilter: (req, file, cb) => {
            if (!file.originalname.match(/\.(jpg|jpeg|png|gif|bmp|tiff)$/)) {
                return cb(new BadRequestException('Solo imágenes (JPG, PNG, GIF, BMP, TIFF)'), false);
            }
            cb(null, true);
        },
    }))
    async uploadAndProcess(
        @UploadedFile() file: Express.Multer.File,
        @Param('solicitudId') solicitudId: string,
    ) {
        if (!file) {
            throw new BadRequestException('No se subió ningún archivo');
        }

        // 1. Guardar URL de la imagen
        const imageUrl = `http://localhost:3001/uploads/temp/${file.filename}`;
        await this.solicitudesService.update(solicitudId, { imagen_url: imageUrl });

        // 2. Procesar OCR
        const result = await this.ocrService.processImage(file.path);

        if (result.success) {
            // 3. Extraer datos (usando el método que acabas de implementar)
            const extractedData = this.ocrService.parseReceiptData(result.text);
            
            // 4. Actualizar solicitud
            await this.solicitudesService.updateStatus(
                solicitudId,
                EstatusSolicitud.DATOS_EXTRAIDOS,
                extractedData
            );

            return {
                message: 'OCR procesado exitosamente',
                solicitudId,
                extractedData,
                imageUrl,
            };
        } else {
            await this.solicitudesService.updateStatus(
                solicitudId,
                EstatusSolicitud.ERROR_OCR,
                { error: result.error }
            );

            throw new BadRequestException(`Error en OCR: ${result.error}`);
        }
    }

    @Post('test-parse')
    async testParse(@Body('text') text: string) {
        if (!text) {
            throw new BadRequestException('Texto requerido');
        }
        const extractedData = this.ocrService.parseReceiptData(text);
        return { extractedData };
    }
}