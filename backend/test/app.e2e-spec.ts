import { Test } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';

describe('Portfolio API smoke tests', () => {
  let app: INestApplication;
  const findMany = jest.fn().mockResolvedValue([]);
  const testimonials = jest.fn().mockResolvedValue([]);

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PrismaService)
      .useValue({ articles: { findMany }, testimonial: { findMany: testimonials } })
      .compile();
    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api');
    await app.init();
  });

  afterAll(async () => app.close());

  it('serves the public article list with a language filter', async () => {
    await request(app.getHttpServer()).get('/api/articles?lang=fa').expect(200, []);
    expect(findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { published: true, language: 'fa' } }),
    );
  });

  it('requires authentication for visitor reports', async () => {
    await request(app.getHttpServer()).get('/api/analytics/reports').expect(401);
  });

  it('only queries approved testimonials without email for the public site', async () => {
    await request(app.getHttpServer()).get('/api/testimonials').expect(200, []);
    expect(testimonials).toHaveBeenCalledWith(
      expect.objectContaining({ where: { status: 'APPROVED' }, omit: { email: true } }),
    );
  });
});
