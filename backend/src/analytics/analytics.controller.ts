import { createHash } from 'crypto';
import { DAY, TEHRAN, summarize } from './summary';
import {
  BadRequestException,
  Controller,
  Post,
  Get,
  Body,
  Query,
  UseGuards,
  Req,
  HttpCode,
} from '@nestjs/common';
import type { Request } from 'express';
import { PrismaService } from '../prisma/prisma.service';
import { AuthGuard } from '../auth/auth.guard';
import { AuthService } from '../auth/auth.service';
import { RateLimitService } from '../common/rate-limit.service';
import { TrackPageViewDto } from './dto/track-page-view.dto';

const TRACK_RATE_LIMIT_MAX = 60;
const TRACK_RATE_LIMIT_WINDOW_MS = 60 * 1000;
const TRACK_MAX_URL_LENGTH = 500;
const BOT_USER_AGENT_RE =
  /bot|crawler|spider|slurp|bingpreview|facebookexternalhit|twitterbot|linkedinbot|telegrambot|whatsapp|discordbot|applebot|semrush|ahrefs|mj12bot|dotbot|bytespider|gptbot|claudebot|anthropic-ai|petalbot|yandex|baidu|duckduckbot|headlesschrome|phantomjs|lighthouse|pagespeed|curl\/|wget\/|python-requests|go-http-client|node-fetch/i;

@Controller('analytics')
export class AnalyticsController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly authService: AuthService,
    private readonly rateLimit: RateLimitService,
  ) {}

  @Post('track')
  @HttpCode(200)
  track(@Body() body: TrackPageViewDto, @Req() req: Request) {
    if (this.isAdminRequest(req) || this.isBotRequest(req)) {
      return { success: true, ignored: true };
    }
    const rawUrl = body?.url;
    if (
      typeof rawUrl !== 'string' ||
      rawUrl.length === 0 ||
      rawUrl.length > TRACK_MAX_URL_LENGTH ||
      !rawUrl.startsWith('/')
    ) {
      throw new BadRequestException('url must be a valid path starting with / (max 500 characters).');
    }
    const ip = this.resolveClientIp(req);
    if (
      !this.rateLimit.isAllowed(`analytics-track:${ip}`, TRACK_RATE_LIMIT_MAX, TRACK_RATE_LIMIT_WINDOW_MS)
    ) {
      return { success: true, throttled: true };
    }
    return this.prisma.pageView.create({
      select: { id: true, url: true },
      data: {
        url: this.normalizeUrl(rawUrl),
        ...(ip !== 'unknown' ? { ipHash: this.hashIp(ip) } : {}),
        ...(body.source?.trim()
          ? {
              source: body.source.trim().toLowerCase(),
              medium: body.medium?.trim(),
              campaign: body.campaign?.trim(),
            }
          : {}),
        ...(body.visitorId ? { visitorId: body.visitorId } : {}),
      },
    });
  }

  private isBotRequest(req: Request): boolean {
    const ua = req.headers['user-agent'];
    return typeof ua === 'string' && BOT_USER_AGENT_RE.test(ua);
  }

  private resolveClientIp(req: Request): string {
    const cfIp = req.headers['cf-connecting-ip'];
    const forwarded = req.headers['x-forwarded-for'];
    const candidate =
      (Array.isArray(cfIp) ? cfIp[0] : cfIp) ||
      (typeof forwarded === 'string' ? forwarded.split(',')[0]?.trim() : undefined) ||
      (req as any).ip ||
      (req as any).socket?.remoteAddress;
    return typeof candidate === 'string' && candidate.trim() ? candidate.trim() : 'unknown';
  }

  private hashIp(ip: string): string {
    const salt = process.env.ANALYTICS_IP_SALT || process.env.JWT_SECRET || 'almas-analytics-salt';
    return createHash('sha256').update(`${salt}:${ip}`).digest('hex').slice(0, 16);
  }

  private isAdminRequest(req: Request): boolean {
    try {
      const cookieHeader = req.headers.cookie;
      if (cookieHeader && /(?:^|;\s*)is_admin=1(?=$|;)/.test(cookieHeader)) {
        return true;
      }
      const authHeader = req.headers.authorization;
      if (authHeader) {
        const [type, token] = authHeader.split(' ');
        if (type === 'Bearer' && token && this.authService.verifyToken(token)) {
          return true;
        }
      }
    } catch {
      // fallback
    }
    return false;
  }

  @Get('stats')
  @UseGuards(AuthGuard)
  async stats() {
    const total = await this.prisma.pageView.count();
    const { topPages, daily } = await this.reports();

    return {
      total: Number(total),
      topPages,
      daily,
    };
  }

  @Get('reports')
  @UseGuards(AuthGuard)
  async reports(@Query('days') days?: string, @Query('from') from?: string, @Query('to') to?: string) {
    const range = this.resolveDailyRange(days, from, to);
    const start = range.start.getTime() - TEHRAN;
    const end = range.end.getTime() - TEHRAN + DAY;
    const duration = end - start;
    const createdAt = { gte: new Date(start), lt: new Date(end) };
    const [views, articles, projects, messages, pending] = await Promise.all([
      this.prisma.pageView.findMany({
        where: { createdAt: { gte: new Date(start - duration), lt: createdAt.lt } },
        select: { url: true, visitorId: true, ipHash: true, createdAt: true, source: true, medium: true, campaign: true },
        orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
      }),
      this.prisma.articles.findMany({
        where: { published: true },
        select: {
          slug: true,
          title: true,
          language: true,
          publishedAt: true,
          _count: { select: { likes: { where: { createdAt } } } },
        },
      }),
      this.prisma.projects.findMany({
        where: { published: true },
        select: { id: true, title: true, titleFa: true },
      }),
      this.prisma.contactMessage.count(),
      this.prisma.testimonial.count({ where: { status: 'PENDING' } }),
    ]);
    const content = new Map<string, { title: string; language?: string; titleFa?: string | null }>();
    for (const a of articles) content.set('/blog/' + a.slug, { title: a.title, language: a.language });
    for (const p of projects) content.set('/projects/' + p.id, { title: p.title, titleFa: p.titleFa });
    const current = summarize(
      views.filter((v) => +v.createdAt >= start),
      start,
      duration / DAY,
      content,
    );
    const previous = summarize(
      views.filter((v) => +v.createdAt < start),
      start - duration,
      duration / DAY,
      content,
    );
    const items = articles
      .map(({ _count, ...a }) => ({
        ...a,
        likeCount: _count.likes,
        views: current.pages.get('/blog/' + a.slug) ?? 0,
        previous: previous.pages.get('/blog/' + a.slug) ?? 0,
      }))
      .sort((a, b) => b.views - a.views);
    return {
      totals: {
        ...current.totals,
        articles: articles.length,
        projects: projects.length,
        likes: items.reduce((sum, item) => sum + item.likeCount, 0),
        messages,
        pending,
      },
      previous: previous.totals,
      previousDaily: previous.daily,
      daily: current.daily,
      topPages: current.topPages,
      recent: current.recent,
      traffic: { ...current.traffic, previousAi: previous.traffic.ai, previousTotal: previous.traffic.total },
      articles: {
        topViewed: items,
        topLiked: [...items].sort((a, b) => b.likeCount - a.likeCount).slice(0, 10),
      },
      projects: {
        topViewed: projects
          .map((p) => ({ ...p, views: current.pages.get('/projects/' + p.id) ?? 0 }))
          .sort((a, b) => b.views - a.views),
      },
      journeys: current.journeys
        .slice(0, 100)
        .map((steps, i) => ({
          count: steps.length,
          steps: steps.slice(-100),
          ...(current.journeyIpMeta[i] ?? {}),
        })),
    };
  }

  private normalizeUrl(url: string): string {
    return url.split(/[?#]/)[0].replace(/\/+$/, '') || '/';
  }

  /** Supports `days` or an explicit inclusive `from` / `to` date range (maximum 365 days). */
  private resolveDailyRange(days?: string, from?: string, to?: string): { start: Date; end: Date } {
    if (from || to) {
      if (!from || !to) {
        throw new BadRequestException('Both from and to query parameters are required together.');
      }
      const start = this.parseReportDate(from, 'from');
      const end = this.parseReportDate(to, 'to');
      if (start > end) {
        throw new BadRequestException('from must not be after to.');
      }
      const duration = Math.floor((end.getTime() - start.getTime()) / 86_400_000) + 1;
      if (duration > 365) {
        throw new BadRequestException('The report range cannot exceed 365 days.');
      }
      return { start, end };
    }

    const requestedDays = days === undefined ? 30 : Number(days);
    if (!Number.isInteger(requestedDays) || requestedDays < 1 || requestedDays > 365) {
      throw new BadRequestException('days must be an integer between 1 and 365.');
    }
    const end = new Date(Date.now() + TEHRAN);
    end.setUTCHours(0, 0, 0, 0);
    const start = new Date(end);
    start.setUTCDate(start.getUTCDate() - requestedDays + 1);
    return { start, end };
  }

  private parseReportDate(value: string, name: string): Date {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      throw new BadRequestException(`${name} must use YYYY-MM-DD format.`);
    }
    const date = new Date(`${value}T00:00:00.000Z`);
    if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
      throw new BadRequestException(`${name} must be a valid date.`);
    }
    return date;
  }
}
