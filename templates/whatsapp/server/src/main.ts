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
  ServiceUnavailableException,
  UnauthorizedException
} from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Auth } from './auth';
import { Chat } from './chat';
import { allowedOrigin, port } from './config';
import { Database } from './database';
import { ChatGateway } from './gateway';
import { RateLimit } from './validation';

@Controller()
class Api {
  private readonly attempts = new RateLimit();
  constructor(
    private readonly auth: Auth,
    private readonly database: Database,
    private readonly gateway: ChatGateway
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
  register(@Ip() ip: string, @Body() payload: unknown) {
    if (!this.attempts.allow('register:' + ip, 15)) throw new HttpException('Try again shortly.', 429);
    return this.auth.register(payload);
  }

  @Post('auth/login')
  @HttpCode(200)
  @Header('Cache-Control', 'no-store')
  login(@Ip() ip: string, @Body() payload: unknown) {
    if (!this.attempts.allow('login:' + ip, 30)) throw new HttpException('Try again shortly.', 429);
    return this.auth.login(payload);
  }

  @Post('auth/logout')
  @HttpCode(204)
  async logout(@Headers('authorization') header?: string) {
    const token = /^Bearer ([A-Za-z0-9_-]+)$/.exec(header ?? '')?.[1];
    if (!token) throw new UnauthorizedException();
    const key = await this.auth.revoke(token);
    if (key) this.gateway.disconnectSession(key);
  }
}

@Module({ controllers: [Api], providers: [Auth, Chat, ChatGateway, Database] })
class AppModule {}

async function start() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, { bodyParser: false });
  app.useBodyParser('json', { limit: '12kb' });
  app.enableCors({
    origin: (origin: string | undefined, next: (error: Error | null, allowed: boolean) => void) => next(null, allowedOrigin(origin))
  });
  app.disable('x-powered-by');
  app.enableShutdownHooks();
  await app.listen(port, process.env.CHAT_HOST ?? '127.0.0.1');
}

void start();
