import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

export const userAuthGuard: CanActivateFn = (route, state) => {
  const router = inject(Router);
  const role = localStorage.getItem("role");
  if(role === 'user') {
    return true;
  }

  router.navigate(['/login']);
  return false
};
