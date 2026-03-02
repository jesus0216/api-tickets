import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { Usuario } from './usuario.entity';

@Entity('receptores')
export class Receptor {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @ManyToOne(() => Usuario, usuario => usuario.id)
    @JoinColumn({ name: 'usuario_id' })
    usuario: Usuario;

    @Column()
    rfc: string;

    @Column()
    razon_social: string;

    @Column({ nullable: true })
    regimen_fiscal: string;

    @Column({ nullable: true })
    codigo_postal: string;

    @Column({ nullable: true })
    uso_cfdi: string;

    @Column({ default: true })
    activo: boolean;

    @CreateDateColumn()
    creado_en: Date;
}