import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { SolicitudFacturacion } from './entities/solicitud-facturacion.entity';
import { Usuario } from './entities/usuario.entity';
import { Emisor } from './entities/emisor.entity';
import { Receptor } from './entities/receptor.entity';
import { AuthModule } from './auth/auth.module';
import { SolicitudesModule } from './solicitudes/solicitudes.module';
import { UsuariosModule } from './usuarios/usuarios.module';
import { OcrModule } from './ocr/ocr.module';
import { CfdiModule } from './cfdi/cfdi.module';  

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),
    
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: (configService: ConfigService) => ({
        type: 'postgres',
        host: configService.get('DB_HOST'),
        port: configService.get<number>('DB_PORT'),
        username: configService.get('DB_USERNAME'),
        password: configService.get('DB_PASSWORD'),
        database: configService.get('DB_DATABASE'),
        entities: [
          SolicitudFacturacion,
          Usuario,
          Emisor,
          Receptor
        ],
        synchronize: configService.get('DB_SYNCHRONIZE') === 'true',
        logging: true,
      }),
      inject: [ConfigService],
    }),

    AuthModule,
    SolicitudesModule,
    UsuariosModule,
    OcrModule, 
    CfdiModule,  // ← AGREGAR AQUÍ
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}