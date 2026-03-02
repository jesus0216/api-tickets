import { Injectable } from '@nestjs/common';
import { createWorker } from 'tesseract.js';
import * as fs from 'fs';
import { ExtractedDataDto } from './dto/extracted-data.dto';
import { ticketPatterns } from './patterns.config';

type OcrResult =
    | { success: true; text: string }
    | { success: false; error: string };

@Injectable()
export class OcrService {

    async processImage(imagePath: string): Promise<OcrResult> {
        try {
            console.log(`🔍 Procesando imagen: ${imagePath}`);
            
            if (!fs.existsSync(imagePath)) {
                return { success: false, error: 'Archivo no encontrado' };
            }

            const worker = await createWorker('spa');
            const workerAny = worker as any;

            await workerAny.setParameters({
                tessedit_char_whitelist: '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyzáéíóúñÑ.,$/-:()@ ',
                tessedit_pageseg_mode: '6',
            });

            const { data } = await worker.recognize(imagePath);
            await worker.terminate();

            console.log('📝 Texto extraído:');
            console.log('-------------------');
            console.log(data.text);
            console.log('-------------------');

            return {
                success: true,
                text: data.text,
            };

        } catch (error: unknown) {
            console.error('❌ Error en OCR:', error);
            return {
                success: false,
                error: error instanceof Error ? error.message : 'Error desconocido en OCR',
            };
        }
    }

    detectTicketType(text: string): string {
        const upperText = text.toUpperCase();
        
        if (upperText.includes('CAPUFE') || upperText.includes('PLAZA DE COBRO')) {
            return 'CAPUFE';
        } else if (upperText.includes('RESTAURANTE') || upperText.includes('MESERO')) {
            return 'Restaurante';
        } else if (upperText.includes('WALMART') || upperText.includes('SORIANA')) {
            return 'Supermercado';
        } else {
            return 'Genérico';
        }
    }

    parseReceiptData(text: string): ExtractedDataDto {
        const extractedData: ExtractedDataDto = {};
        const lines = text.split('\n').map(line => line.trim()).filter(line => line.length > 0);
        const fullText = text.toUpperCase();

        console.log('🔎 Iniciando parseo avanzado...');

        // 1. Detectar tipo de ticket
        const ticketType = this.detectTicketType(text);
        console.log(`📋 Tipo de ticket detectado: ${ticketType}`);

        // 2. Obtener patrones para este tipo
        const patternSet = ticketPatterns.find(p => p.name === ticketType) || 
                           ticketPatterns.find(p => p.name === 'Genérico');

        // 3. Aplicar patrones específicos
        if (patternSet) {
            const { patterns } = patternSet;

            // Nombre del emisor
            if (patterns.nombre_emisor) {
                for (const pattern of patterns.nombre_emisor) {
                    const match = text.match(pattern);
                    if (match && match[0]) {
                        extractedData.nombre_emisor = match[0].trim();
                        break;
                    }
                }
            }

            // RFC
            if (patterns.rfc) {
                for (const pattern of patterns.rfc) {
                    const match = text.match(pattern);
                    if (match && match[1]) {
                        extractedData.rfc_emisor = match[1].toUpperCase();
                        break;
                    }
                }
            }

            // Fecha
            if (patterns.fecha) {
                for (const pattern of patterns.fecha) {
                    const match = text.match(pattern);
                    if (match) {
                        if (match[1] && match[2] && match[3]) {
                            extractedData.fecha = `${match[1]}/${match[2]}/${match[3]}`;
                        }
                        break;
                    }
                }
            }

            // Total
            if (patterns.total) {
                for (const pattern of patterns.total) {
                    const match = text.match(pattern);
                    if (match && match[1]) {
                        const monto = parseFloat(match[1].replace(',', ''));
                        if (!isNaN(monto)) {
                            extractedData.monto_total = monto;
                            extractedData.total = monto;
                        }
                        break;
                    }
                }
            }

            // Folio
            if (patterns.folio) {
                for (const pattern of patterns.folio) {
                    const match = text.match(pattern);
                    if (match && match[1]) {
                        extractedData.folio = match[1];
                        break;
                    }
                }
            }

            // Propina
            if (patterns.propina) {
                for (const pattern of patterns.propina) {
                    const match = text.match(pattern);
                    if (match && match[1]) {
                        extractedData.propina = parseFloat(match[1].replace(',', ''));
                        break;
                    }
                }
            }

            // Subtotal
            if (patterns.subtotal) {
                for (const pattern of patterns.subtotal) {
                    const match = text.match(pattern);
                    if (match && match[1]) {
                        extractedData.subtotal = parseFloat(match[1].replace(',', ''));
                        break;
                    }
                }
            }

            // IVA
            if (patterns.iva) {
                for (const pattern of patterns.iva) {
                    const match = text.match(pattern);
                    if (match && match[1]) {
                        extractedData.iva = parseFloat(match[1].replace(',', ''));
                        break;
                    }
                }
            }

            // Método de pago
            if (patterns.metodo_pago) {
                for (const pattern of patterns.metodo_pago) {
                    const match = text.match(pattern);
                    if (match && match[1]) {
                        extractedData.metodo_pago = match[1];
                        break;
                    }
                }
            }
        }

        // 4. Fallback a métodos genéricos si algo no se encontró
        if (!extractedData.nombre_emisor && lines.length > 0) {
            extractedData.nombre_emisor = lines[0];
        }

        if (!extractedData.fecha) {
            const dateMatch = text.match(/(\d{2})[\/\-](\d{2})[\/\-](\d{4})/);
            if (dateMatch) {
                extractedData.fecha = `${dateMatch[1]}/${dateMatch[2]}/${dateMatch[3]}`;
            }
        }

        // Detectar método de pago por palabras clave
        if (!extractedData.metodo_pago) {
            if (fullText.includes('TARJETA') || fullText.includes('CREDITO') || fullText.includes('DEBITO')) {
                extractedData.metodo_pago = 'TARJETA';
            } else if (fullText.includes('EFECTIVO') || fullText.includes('CASH')) {
                extractedData.metodo_pago = 'EFECTIVO';
            } else if (fullText.includes('TRANSFERENCIA')) {
                extractedData.metodo_pago = 'TRANSFERENCIA';
            }
        }

        console.log(`✅ Datos extraídos (${ticketType}):`, extractedData);
        return extractedData;
    }
}