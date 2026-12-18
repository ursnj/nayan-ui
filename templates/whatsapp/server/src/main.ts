import 'reflect-metadata';
import {
  Body,
  Controller,
  Get,
  Header,
  Headers,
  HttpCode,
  HttpException,
  Ip,
  Module,
  Post,
  Res,
  ForbiddenException,
  ServiceUnavailableException,
  UnauthorizedException
} from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Auth, httpToken, sessionCookie, sessionDuration } from './auth';
import { Chat } from './chat';
import { allowedOrigin, port } from './config';
import { Database } from './database';
import { ChatGateway } from './gateway';
import { RateLimit, record } from './validation';
import { Social, imageDirectory } from './social';

const cookie = {
  httpOnly: true,
  sameSite: 'strict' as const,
  path: '/',
  secure: process.env.CHAT_COOKIE_SECURE === 'true' || process.env.NODE_ENV === 'production'
};
interface CookieResponse {
  cookie(name: string, value: string, settings: typeof cookie & { maxAge: number }): void;
  clearCookie(name: string, settings: typeof cookie): void;
}

@Controller()
class Api {
  private readonly attempts = new RateLimit();
  constructor(
    private readonly auth: Auth,
    private readonly database: Database,
    private readonly gateway: ChatGateway,
    private readonly social: Social
  ) {}

  @Get('health')
  async health() {
    try {
      await this.database.pool.query('SELECT 1');
      return { ok: true };
    } catch {
      throw new ServiceUnavailableException();
    }
  }

  @Post('auth/register')
  @Header('Cache-Control', 'no-store')
  register(
    @Ip() ip: string,
    @Body() payload: unknown,
    @Headers('origin') origin: string | undefined,
    @Res({ passthrough: true }) response: CookieResponse
  ) {
    if (!this.attempts.allow('register:' + ip, 15)) throw new HttpException('Try again shortly.', 429);
    return this.startSession(origin, payload, response, () => this.auth.register(payload));
  }

  @Post('auth/login')
  @HttpCode(200)
  @Header('Cache-Control', 'no-store')
  login(
    @Ip() ip: string,
    @Body() payload: unknown,
    @Headers('origin') origin: string | undefined,
    @Res({ passthrough: true }) response: CookieResponse
  ) {
    if (!this.attempts.allow('login:' + ip, 30)) throw new HttpException('Try again shortly.', 429);
    return this.startSession(origin, payload, response, () => this.auth.login(payload));
  }

  private async startSession(origin: string | undefined, payload: unknown, response: CookieResponse, open: () => ReturnType<Auth['login']>) {
    const browser = record(payload).session === 'cookie';
    if (browser && (!origin || !allowedOrigin(origin))) throw new ForbiddenException();
    const { user, token } = await open();
    if (!browser) return { user, token };
    response.cookie(sessionCookie, token, { ...cookie, maxAge: sessionDuration });
    return { user };
  }

  @Get('auth/session')
  @Header('Cache-Control', 'no-store')
  async session(@Headers('authorization') authorization?: string, @Headers('cookie') cookies?: string) {
    const session = await this.auth.authenticate(httpToken(authorization, cookies));
    if (!session) throw new UnauthorizedException();
    return { user: await this.auth.profile(session.id) };
  }

  @Post('auth/logout')
  @HttpCode(204)
  async logout(
    @Headers('authorization') header: string | undefined,
    @Headers('cookie') cookies: string | undefined,
    @Headers('origin') origin: string | undefined,
    @Res({ passthrough: true }) response: CookieResponse
  ) {
    if (!httpToken(header) && cookies && (!origin || !allowedOrigin(origin))) throw new ForbiddenException();
    const token = httpToken(header, cookies);
    if (!token) throw new UnauthorizedException();
    response.clearCookie(sessionCookie, cookie);
    const key = await this.auth.revoke(token);
    if (key) this.gateway.disconnectSession(key);
  }

  @Post('images')
  @Header('Cache-Control', 'no-store')
  async upload(
    @Body() payload: unknown,
    @Headers('authorization') authorization: string | undefined,
    @Headers('cookie') cookies: string | undefined,
    @Headers('origin') origin: string | undefined
  ) {
    if (!httpToken(authorization) && (!origin || !allowedOrigin(origin))) throw new ForbiddenException();
    const session = await this.auth.authenticate(httpToken(authorization, cookies));
    if (!session) throw new UnauthorizedException();
    if (!this.attempts.allow('image:' + session.id, 12)) throw new HttpException('Try again shortly.', 429);
    return this.social.upload(session.id, payload);
  }
}

@Module({ controllers: [Api], providers: [Auth, Chat, ChatGateway, Database, Social] })
class AppModule {}

async function start() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, { bodyParser: false });
  app.useBodyParser('json', {
    limit: '6mb',
    type: (request) =>
      request.method === 'POST' &&
      request.url?.split('?')[0] === '/images' &&
      request.headers['content-type']?.startsWith('application/json') === true
  });
  app.useBodyParser('json', { limit: '12kb' });
  app.enableCors({
    origin: (origin: string | undefined, next: (error: Error | null, allowed: boolean) => void) => next(null, allowedOrigin(origin)),
    credentials: true
  });
  app.useStaticAssets(imageDirectory, {
    prefix: '/images/',
    index: false,
    dotfiles: 'deny',
    setHeaders: (response) => {
      response.setHeader('X-Content-Type-Options', 'nosniff');
      response.setHeader('Cache-Control', 'public, max-age=86400');
    }
  });
  app.disable('x-powered-by');
  app.enableShutdownHooks();
  await app.listen(port, process.env.CHAT_HOST ?? '127.0.0.1');
}

void start();
