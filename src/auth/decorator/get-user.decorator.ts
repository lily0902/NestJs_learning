import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import type { Request } from 'express';

interface RequestWithUser extends Request {
  user?: {
    sub: number;
    email: string;
    iat: number;
    exp: number;
  };
}

export const GetUser = createParamDecorator(
  (data: string | undefined, ctx: ExecutionContext): any => {
    const request = ctx.switchToHttp().getRequest<RequestWithUser>();
    //console.log(request);
    if (data) {
      return request.user?.[data];
    }
    return request.user;
  },
);
