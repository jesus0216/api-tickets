import { Module } from '@nestjs/common';
import { CfdiService } from './cfdi.service';
import { CfdiController } from './cfdi.controller';
import { SolicitudesModule } from '../solicitudes/solicitudes.module';
import { UsuariosModule } from '../usuarios/usuarios.module';

@Module({
    imports: [SolicitudesModule, UsuariosModule],
    controllers: [CfdiController],
    providers: [CfdiService],
    exports: [CfdiService],
})
export class CfdiModule {}