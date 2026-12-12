import { Controller, Get, NotFoundException, Param } from "@nestjs/common";
import { ResourceService } from "./resource.service";

@Controller("resources")
export class ResourceController {
  constructor(private readonly resources: ResourceService) {}

  @Get()
  list() {
    return this.resources.list();
  }

  @Get(":id")
  async find(@Param("id") id: string) {
    const resource = await this.resources.find(id);
    if (!resource) throw new NotFoundException("Resource not found.");
    return resource;
  }
}
