import { Routes } from '@angular/router';
import { Signup } from './signup/signup';
import { Signin } from './signin/signin';
import { Intro } from './intro/intro';
import { Teacher } from './teacher/teacher';
import { Student } from './student/student';
import { Live } from './live/live';

export const routes: Routes = [
    { path: '', component: Intro },

    { path: 'signup', component: Signup },
    { path: 'signin', component: Signin },
    { path: 'teacher', component: Teacher },
    { path: 'student', component: Student },
    { path: 'live', component: Live },
    { path: '**', redirectTo: '' }

];

