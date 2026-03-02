import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn, UpdateDateColumn } from 'typeorm';
import { ManyToOne, JoinColumn } from 'typeorm';
import { Usuario } from './usuario.entity';
import { Emisor } from './emisor.entity';
import { Receptor } from './receptor.entity';

export enum EstatusSolicitud {
    PENDIENTE_OCR = 'pendiente_ocr',
    PROCESANDO_OCR = 'procesando_ocr',
    DATOS_EXTRAIDOS = 'datos_extraidios',
    ERROR_OCR = 'error_ocr',
    PENDIENTE_FISCAL = 'pendiente_fiscal',
    PROCESANDO_FISCAL = 'procesando_fiscal',
    CFDI_GENERADO = 'cfdi_generado',
    ERROR_FISCAL = 'error_fiscal',
}

@Entity('solicitudes_facturacion')  // Cambiamos nombre de tabla
export class SolicitudFacturacion {

    @ManyToOne(() => Usuario, usuario => usuario.solicitudes, { nullable: true })
@JoinColumn({ name: 'usuario_id' })
usuario: Usuario;

@ManyToOne(() => Emisor, emisor => emisor.solicitudes, { nullable: true })
@JoinColumn({ name: 'emisor_id' })
emisor: Emisor;

@ManyToOne(() => Receptor, receptor => receptor.id, { nullable: true })
@JoinColumn({ name: 'receptor_id' })
receptor: Receptor;
    
    
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column({
        type: 'enum',
        enum: EstatusSolicitud,
        default: EstatusSolicitud.PENDIENTE_OCR,
    })
    estatus: EstatusSolicitud;

    @Column({ nullable: true })
    imagen_url: string;

    @Column({ type: 'jsonb', nullable: true })
    datos_extraidios: any;

    @Column({ nullable: true })
    cfdi_xml_url: string;

    @Column({ nullable: true })
    cfdi_pdf_url: string;

    @Column({ type: 'text', nullable: true })
    error_mensaje: string;

    @CreateDateColumn()
    fecha_creacion: Date;

    @UpdateDateColumn()
    fecha_actualizacion: Date;

    
}