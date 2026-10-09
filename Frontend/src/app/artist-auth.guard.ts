import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

export const artistAuthGuard: CanActivateFn = (route, state) => {
  const router = inject(Router);
  const role = localStorage.getItem("role");
  if(role === 'artist') {
    return true;
  }

  router.navigate(['/login']);
  return false
};
