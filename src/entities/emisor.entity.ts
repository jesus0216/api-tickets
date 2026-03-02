import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn, UpdateDateColumn, OneToMany } from 'typeorm';
import { SolicitudFacturacion } from './solicitud-facturacion.entity';

@Entity('emisores')
export class Emisor {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column()
    rfc: string;

    @Column()
    razon_social: string;

    @Column({ nullable: true })
    regimen_fiscal: string;

    @Column({ nullable: true })
    codigo_postal: string;

    @Column({ nullable: true })
    email: string;

    @OneToMany(() => SolicitudFacturacion, solicitud => solicitud.emisor)
    solicitudes: SolicitudFacturacion[];

    @CreateDateColumn()
    creado_en: Date;

    @UpdateDateColumn()
    actualizado_en: Date;
}