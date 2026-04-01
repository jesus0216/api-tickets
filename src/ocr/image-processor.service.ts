import { Injectable } from '@nestjs/common';
import sharp from 'sharp';
import * as fs from 'fs';
import * as path from 'path';

@Injectable()
export class ImageProcessorService {
  
  async preprocessImage(imagePath: string): Promise<string> {
    try {
      console.log(`🔧 Preprocesando imagen: ${imagePath}`);
      
      const ext = path.extname(imagePath);
      const outputPath = imagePath.replace(ext, `_processed${ext}`);
      
      // Cargar imagen
      let image = sharp(imagePath);
      
      // Obtener metadatos
      const metadata = await image.metadata();
      
      // Aplicar mejoras progresivas
      image = image
        .grayscale()                          // Escala de grises
        .normalize()                           // Normalizar contraste
        .sharpen()                              // Enfocar
        .median(1);                             // Reducir ruido
      
      // Si la imagen es muy grande, redimensionar
      if (metadata.width && metadata.width > 2000) {
        image = image.resize({ width: 1500 });
      }
      
      // Si la imagen es muy clara/oscura, ajustar
      image = image
        .gamma(1.2)                             // Ajuste de gamma
        .threshold(128);                         // Binarización
      
      // Guardar imagen procesada
      await image.toFile(outputPath);
      
      console.log(`✅ Imagen preprocesada guardada en: ${outputPath}`);
      return outputPath;
      
    } catch (error) {
      console.error('❌ Error en preprocesamiento:', error);
      return imagePath; // Devolver original si falla
    }
  }
  
  async cleanupProcessedImages(imagePath: string): Promise<void> {
    const ext = path.extname(imagePath);
    const processedPath = imagePath.replace(ext, `_processed${ext}`);
    
    try {
      if (fs.existsSync(processedPath)) {
        fs.unlinkSync(processedPath);
        console.log(`🧹 Archivo temporal eliminado: ${processedPath}`);
      }
    } catch (error) {
      console.error('Error al limpiar archivos temporales:', error);
    }
  }
}