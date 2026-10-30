import { patchState, signalStore, withMethods, withState } from "@ngrx/signals";
import { inject } from "@angular/core";
import { firstValueFrom } from "rxjs";
import { HttpErrorResponse } from "@angular/common/http";
import { User } from "../models/user";
import { UserService } from "../services/user.service";
import { AuthService } from "../services/auth.service";
import { Artist } from "../models/artist";

export interface UserState {
    users: User[],
    artistsList: Artist[] | any,
    userDetails: User | null,
    loading: boolean
}

export interface ResponseState {
    data: any,
    error: string | null
}

const initialUserState: UserState = {
    users: [],
    artistsList: [],
    userDetails: null,
    loading: false
}

export const UserStore = signalStore(
    { providedIn: 'root' },
    withState<UserState>(initialUserState),

    withMethods((store, userService = inject(UserService), authService = inject(AuthService)) => {
        return {
            reset: (): void => {
                patchState(store, initialUserState)
            },

            setUserDetails: (details: User | null) => {
                patchState(store, { userDetails: details });
            },

            loginRequest: async (data: {email: string, password: string}): Promise<ResponseState> => {
                patchState(store, { loading: true });
                authService.startLoading();
                try {
                    const res = await firstValueFrom(
                        authService.postLoginDetails(3, data)
                    )
                    patchState(store, { loading: false })
                    authService.stopLoading();
                    return {
                        data: res,
                        error: null
                    }
                } catch(err) {
                    patchState(store, { loading: false });
                    authService.stopLoading();
                    return {
                        data: null,
                        error: getErrorMsg(err)
                    }
                }
            },

            loadUsers: async (): Promise<ResponseState> => {
                patchState(store, { loading: true });
                authService.startLoading();
                try {
                    const users = await firstValueFrom(
                        userService.getUserList()
                    ) 
                    patchState(store, {
                        users,
                        loading: false
                    })
                    authService.stopLoading();
                    return {
                        data: users,
                        error: null
                    }
                } catch(err) {
                    patchState(store, { loading: false });
                    authService.stopLoading();
                    return {
                        data: null,
                        error: getErrorMsg(err)
                    }
                }
            },

            addUser: async (user: User): Promise<ResponseState> => {
                patchState(store, { loading: true });
                authService.startLoading();
                try {
                    const saved = await firstValueFrom(
                        userService.createNewUser(user)
                    );
                    patchState(store, { userDetails: initialUserState.userDetails, loading: false });
                    authService.stopLoading();
                    return {
                        data: saved._id ? saved : null,
                        error: null
                    }
                } catch (err) {
                    patchState(store, { loading: false });
                    authService.stopLoading();
                    return {
                        data: null,
                        error: getErrorMsg(err)
                    }
                }
            },

            updateUser: async (id: string, user: User): Promise<ResponseState> => {
                patchState(store, { loading: true });
                authService.startLoading();
                try {
                    const saved = await firstValueFrom(
                        userService.updateUserDetails(id, user)
                    );
                    patchState(store, { userDetails: initialUserState.userDetails, loading: false });
                    authService.stopLoading();
                    return {
                        data: saved._id ? saved : null,
                        error: null
                    }
                } catch (err) {
                    patchState(store, { loading: false });
                    authService.stopLoading();
                    return {
                        data: null,
                        error: getErrorMsg(err)
                    }
                }
            },
            getUserById: async (id: string): Promise<ResponseState> => {
                patchState(store, { loading: true });
                authService.startLoading();
                try {
                    const user = await firstValueFrom(
                        userService.getUserById(id)
                    ) 
                    patchState(store, { userDetails: user, loading: false })
                    authService.stopLoading();
                    return {
                        data: user,
                        error: null
                    }
                } catch(err) {
                    patchState(store, { loading: false });
                    authService.stopLoading();
                    return {
                        data: null,
                        error: getErrorMsg(err)
                    }
                }
            },
            getAllArtistsList: async (): Promise<ResponseState> => {
                patchState(store, { loading: true });
                authService.startLoading();
                try {
                    const artists = await firstValueFrom(
                        userService.getAllArtistsList()
                    )
                    patchState(store, { artistsList: (authService.isLoggedIn() && authService.loginType() === "user" ? artists : initialUserState.artistsList), loading: false })
                    authService.stopLoading();
                    return {
                        data: artists,
                        error: null
                    }
                } catch(err) {
                    patchState(store, { loading: false });
                    authService.stopLoading();
                    return {
                        data: null,
                        error: getErrorMsg(err)
                    }
                }
            },
            deleteUserAndData: async (id: string): Promise<ResponseState> => {
                try {
                    const user = await firstValueFrom(
                        userService.deleteUser(id)
                    ) 
                    patchState(store, { userDetails: initialUserState.userDetails })
                    return {
                        data: user,
                        error: null
                    }
                } catch(err) {
                    patchState(store, { loading: false });
                    return {
                        data: null,
                        error: getErrorMsg(err)
                    }
                }
            },
        }
    })
)

const getErrorMsg = (err: any) => {
    return err instanceof HttpErrorResponse ? err?.error : 'Something went wrong';
}