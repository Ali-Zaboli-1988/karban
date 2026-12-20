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

@Module({ controllers: [CategoriesController, CitiesController] })
export class CatalogModule {}
