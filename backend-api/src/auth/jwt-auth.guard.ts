import { Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  canActivate(context: any) {
    console.log('[JwtAuthGuard] Checking JWT authorization');
    const request = context.switchToHttp().getRequest();
    console.log('[JwtAuthGuard] Authorization header:', request.headers.authorization?.substring(0, 50));
    return super.canActivate(context);
  }

  handleRequest(err: any, user: any, info: any) {
    console.log('[JwtAuthGuard] handleRequest - err:', err, 'user:', user, 'info:', info);
    if (err || !user) {
      console.error('[JwtAuthGuard] Auth failed:', err?.message || info?.message);
      throw err || new Error('Unauthorized');
    }
    return user;
  }
}


