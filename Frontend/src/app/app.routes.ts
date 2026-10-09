import { Routes } from '@angular/router';
import { HomeComponent } from './home/home.component';
import { SignupFormComponent } from './forms/signup-form/signup-form.component';
import { LoginFormComponent } from './forms/login-form/login-form.component';
import { ArtistDashboardComponent } from './artist/artist-dashboard/artist-dashboard.component';
import { artistAuthGuard } from './artist-auth.guard';
import { UserDashboardComponent } from './user/user-dashboard/user-dashboard.component';
import { userAuthGuard } from './user-auth.guard';

export const routes: Routes = [
    {
        path: '',
        component: HomeComponent
    },
    {
        path: 'signup',
        component: SignupFormComponent
    },
    {
        path: 'login',
        component: LoginFormComponent
    },
    {
        path: 'dashboard/artist',
        component: ArtistDashboardComponent,
        canActivate: [artistAuthGuard]
    },
    {
        path: 'dashboard/user',
        component: UserDashboardComponent,
        canActivate: [userAuthGuard]
    }
];
