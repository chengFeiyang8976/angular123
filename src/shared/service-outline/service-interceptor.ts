import { HttpInterceptor, HttpRequest, HttpHandler } from '@angular/common/http';
import { catchError } from 'rxjs/operators';

export class CatchErrorInjector implements HttpInterceptor {
  intercept(req: HttpRequest<any>, next: HttpHandler) {
    return next.handle(req).pipe(
      catchError((err, err$) => {
        if (err.status === 401) {
          // console.log( '重试次数');
          return err$;
        } else {
          throw err;
        }
      }),
    );
  }
}