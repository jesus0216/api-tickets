import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ServeStaticModule } from '@nestjs/serve-static'; // ← AGREGAR
import { join } from 'path';                              // ← AGREGAR
import { AppController } from './app.controller';
import { AppService } from './app.service';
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

    // ── Servir archivos estáticos ──────────────────
    ServeStaticModule.forRoot({
      rootPath: join(process.cwd(), 'public'),  // carpeta donde va el HTML
      serveRoot: '/',                            // accesible desde la raíz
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
        entities: [__dirname + '/entities/*.entity{.ts,.js}'],
        synchronize: configService.get('DB_SYNCHRONIZE') === 'true',
        ssl: { rejectUnauthorized: false },
        logging: true,
      }),
      inject: [ConfigService],
    }),

    AuthModule,
    SolicitudesModule,
    UsuariosModule,
    OcrModule,
    CfdiModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}