import { Column, Entity, PrimaryColumn } from "typeorm";

@Entity({ name: "resources" })
export class ResourceEntity {
  @PrimaryColumn()
  id!: string;

  @Column()
  name!: string;

  @Column()
  kind!: string;

  @Column()
  building!: string;

  @Column({ type: "integer" })
  capacity!: number;

  @Column({ type: "text" })
  image!: string;

  @Column({ type: "text", array: true, default: () => "'{}'" })
  features!: string[];

  @Column({ default: "Available" })
  status!: string;
}
