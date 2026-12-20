import { Controller, Get, Injectable, Module, Query } from '@nestjs/common';
import { MeiliSearch } from 'meilisearch';
import { PrismaService } from '../prisma/prisma.service';
import { normalizeFa } from '../common/normalize-fa';

const MEILI_URL = process.env.MEILI_URL || 'http://localhost:7700';
const MEILI_KEY = process.env.MEILI_KEY || 'dev-master-key';

@Injectable()
export class SearchService {
  private client = new MeiliSearch({ host: MEILI_URL, apiKey: MEILI_KEY });

  async searchJobs(q: string, filters: Record<string, any> = {}, take = 20) {
    const index = this.client.index('jobs');
    const filterParts: string[] = ['status = PUBLISHED'];
    if (filters.city) filterParts.push(`citySlug = "${filters.city}"`);
    if (filters.category) filterParts.push(`categorySlug = "${filters.category}"`);
    if (filters.workType) filterParts.push(`workType = "${filters.workType}"`);
    if (filters.remote) filterParts.push(`remoteType = "${filters.remote}"`);

    return index.search(normalizeFa(q), {
      limit: Math.min(take, 50),
      filter: filterParts.join(' AND '),
      sort: ['isFeatured:desc', 'publishedAt:desc'],
    });
  }
}

@Controller('search')
class SearchController {
  constructor(private readonly search: SearchService) {}

  @Get('jobs')
  jobs(@Query('q') q = '', @Query('city') city?: string, @Query('category') category?: string, @Query('take') take = '20') {
    return this.search.searchJobs(q, { city, category }, Number(take) || 20);
  }
}

@Module({
  controllers: [SearchController],
  providers: [SearchService],
  exports: [SearchService],
})
export class SearchModule {}