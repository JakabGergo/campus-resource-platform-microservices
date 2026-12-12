import { Injectable, OnModuleInit } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { ResourceEntity } from "./resource.entity";

const initialResources: Partial<ResourceEntity>[] = [
  {
    id: "r1",
    name: "Avram Iancu 101",
    kind: "Classroom",
    building: "Main Building",
    capacity: 48,
    image:
      "https://images.unsplash.com/photo-1497366754035-f200968a6e72?auto=format&fit=crop&w=900&q=80",
    features: ["Projector", "Whiteboard", "Hybrid-ready"],
    status: "Available",
  },
  {
    id: "r2",
    name: "Computer Lab C2",
    kind: "Computer lab",
    building: "FSEGA Campus",
    capacity: 30,
    image:
      "https://images.unsplash.com/photo-1581092918056-0c4c3cd5e0e0?auto=format&fit=crop&w=900&q=80",
    features: ["30 workstations", "GPU enabled", "Dual displays"],
    status: "Available",
  },
  {
    id: "r3",
    name: "Horea Meeting Room",
    kind: "Meeting room",
    building: "Central Library",
    capacity: 10,
    image:
      "https://images.unsplash.com/photo-1497366811353-6870744d04b2?auto=format&fit=crop&w=900&q=80",
    features: ["Video conferencing", "Display", "Quiet zone"],
    status: "Available",
  },
  {
    id: "r4",
    name: "Multimedia Studio",
    kind: "Equipment",
    building: "Media Centre",
    capacity: 6,
    image:
      "https://images.unsplash.com/photo-1492619375914-88005aa9e8fb?auto=format&fit=crop&w=900&q=80",
    features: ["Camera kit", "Lighting", "Audio booth"],
    status: "Available",
  },
];

@Injectable()
export class ResourceService implements OnModuleInit {
  constructor(
    @InjectRepository(ResourceEntity)
    private readonly resources: Repository<ResourceEntity>,
  ) {}

  async onModuleInit() {
    if ((await this.resources.count()) > 0) return;
    await this.resources.save(
      initialResources.map((resource) => this.resources.create(resource)),
    );
  }

  list() {
    return this.resources.find({ order: { name: "ASC" } });
  }

  find(id: string) {
    return this.resources.findOneBy({ id });
  }
}
