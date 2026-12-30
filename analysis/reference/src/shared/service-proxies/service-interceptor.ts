import { HttpInterceptor, HttpRequest, HttpHandler } from '@angular/common/http';
// import { AbpHttpInterceptor } from '@abp/abpHttpInterceptor';
import { catchError } from 'rxjs/operators';

export class CatchErrorInjector implements HttpInterceptor {
  intercept(req: HttpRequest<any>, next: HttpHandler) {
    let count = 0;
    return next.handle(req).pipe(
      catchError((err, err$) => {
        const tip = err.status === 200 ? err.body.error.reason : '系统繁忙，请稍后再试';
        if (err.status === 400) {
          return err$;
        }
      }),
    );
  }
}
