import { Module } from '@nestjs/common';
import { MulterModule } from '@nestjs/platform-express';
import { ConfigModule } from '@nestjs/config';
import { OcrController } from './ocr.controller';
import { OcrService } from './ocr.service';
import { ImageProcessorService } from './image-processor.service';
import { UniversalExtractorService } from './universal-extractor.service';
import { GroqExtractorService } from './groq-extractor.service';
import { TicketDetectorService } from './ticket-detector.service'; // ✅ AGREGAR
import { SolicitudesModule } from '../solicitudes/solicitudes.module';
import { UsuariosModule } from '../usuarios/usuarios.module';
import { CfdiService } from '../cfdi/cfdi.service';               // ✅ AGREGAR
import { PdfService } from '../pdf/pdf.service';
import { diskStorage } from 'multer';
import { extname, join } from 'path';
import { existsSync, mkdirSync } from 'fs';

const uploadDir = join(process.cwd(), 'uploads/temp');
if (!existsSync(uploadDir)) {
    mkdirSync(uploadDir, { recursive: true });
}

@Module({
    imports: [
        MulterModule.register({
            storage: diskStorage({
                destination: uploadDir,
                filename: (req, file, cb) => {
                    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
                    const ext = extname(file.originalname);
                    cb(null, `${file.fieldname}-${uniqueSuffix}${ext}`);
                },
            }),
            limits: { fileSize: 20 * 1024 * 1024 },
        }),
        SolicitudesModule,
        UsuariosModule,
        ConfigModule,
    ],
    controllers: [OcrController],
    providers: [
        OcrService,
        ImageProcessorService,
        UniversalExtractorService,
        GroqExtractorService,
        TicketDetectorService, // ✅ AGREGAR
        CfdiService,           // ✅ AGREGAR
        PdfService,
    ],
    exports: [OcrService],
})
export class OcrModule {}