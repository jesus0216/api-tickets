import { Injectable } from '@nestjs/common';
import { createWorker } from 'tesseract.js';
import { ExtractedDataDto } from './dto/extracted-data.dto';
import { ImageProcessorService } from './image-processor.service';
import { UniversalExtractorService } from './universal-extractor.service';
import { GroqExtractorService } from './groq-extractor.service';
import { ConfigService } from '@nestjs/config';
import { TicketDetectorService, TipoTicket } from './ticket-detector.service';

@Injectable()
export class OcrService {

  constructor(
    private readonly imageProcessor: ImageProcessorService,
    private readonly universalExtractor: UniversalExtractorService,
    private readonly groqExtractor: GroqExtractorService,
    private readonly configService: ConfigService,
    private readonly ticketDetector: TicketDetectorService,
  ) {}

  async extractFromImage(imagePath: string): Promise<{
    success: boolean;
    extractedData?: ExtractedDataDto;
    rawText?: string;
    metodo?: string;
    tipo_ticket?: TipoTicket;
    error?: string;
  }> {

    try {
      const processedPath = await this.imageProcessor.preprocessImage(imagePath);

      // 🧠 1. OCR RÁPIDO SOLO PARA DETECCIÓN
      const worker = await createWorker('spa');
      const { data } = await worker.recognize(processedPath);
      await worker.terminate();

      const rawText = data.text;

      // 🧠 2. DETECTAR TIPO DE TICKET
      const tipoTicket = this.ticketDetector.detect(rawText);
      console.log('🧠 Tipo de ticket detectado:', tipoTicket);

      // 🤖 3. INTENTAR GROQ (con contexto)
      try {
        const groqResult = await this.groqExtractor.extractFromImage(processedPath, tipoTicket);

        if (groqResult) {
          await this.imageProcessor.cleanupProcessedImages(imagePath);

          return {
            success: true,
            extractedData: {
              ...groqResult,
              tipo_ticket: tipoTicket,  // ✅ FIX: ahora existe en ExtractedDataDto
            } as ExtractedDataDto,       // ✅ FIX: cast explícito
            metodo: 'GROQ',
            tipo_ticket: tipoTicket,
          };
        }

      } catch (e) {
        console.log('⚠️ GROQ falló:', e.message);
      }

      // 🔁 4. FALLBACK
      const extractedData = this.universalExtractor.extractFromText(rawText);

      await this.imageProcessor.cleanupProcessedImages(imagePath);

      return {
        success: true,
        extractedData: {
          ...extractedData,
          tipo_ticket: tipoTicket,  // ✅ FIX: ahora existe en ExtractedDataDto
        } as ExtractedDataDto,       // ✅ FIX: cast explícito
        rawText,
        metodo: 'OCR-FALLBACK',
        tipo_ticket: tipoTicket,
      };

    } catch (error) {
      return {
        success: false,
        error: error.message,
      };
    }
  }
}