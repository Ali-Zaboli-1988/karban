import { Controller, Get, Module } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Controller('categories')
class CategoriesController {
  constructor(private readonly prisma: PrismaService) {}
  @Get()
  async list() { return { data: await this.prisma.jobCategory.findMany({ orderBy: { nameFa: 'asc' } }) }; }
}

@Controller('cities')
class CitiesController {
  constructor(private readonly prisma: PrismaService) {}
  @Get()
  async list() { return { data: await this.prisma.city.findMany({ orderBy: { nameFa: 'asc' } }) }; }
}

@Controller('skills')
class SkillsController {
  constructor(private readonly prisma: PrismaService) {}
  @Get()
  async list() {
    const data = await this.prisma.skill.findMany({ where: { isApproved: true }, select: { id: true, nameFa: true, categoryId: true }, orderBy: { nameFa: 'asc' } });
    return { data };
  }
}

@Module({ controllers: [CategoriesController, CitiesController, SkillsController] })
export class CatalogModule {}
