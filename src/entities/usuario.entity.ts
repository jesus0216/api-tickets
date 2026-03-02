import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn, UpdateDateColumn, OneToMany } from 'typeorm';
import { SolicitudFacturacion } from './solicitud-facturacion.entity';

@Entity('usuarios')
export class Usuario {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column({ unique: true })
    email: string;

    @Column()
    nombre: string;

    @Column()
    password_hash: string;

    @Column({ nullable: true })
    rfc: string;

    @Column({ nullable: true })
    razon_social: string;

    @Column({ default: true })
    activo: boolean;

    @OneToMany(() => SolicitudFacturacion, solicitud => solicitud.usuario)
    solicitudes: SolicitudFacturacion[];

    @CreateDateColumn()
    creado_en: Date;

    @UpdateDateColumn()
    actualizado_en: Date;
}