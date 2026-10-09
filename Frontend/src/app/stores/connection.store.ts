import { patchState, signalStore, withMethods, withState } from "@ngrx/signals"
import { UserArtistConnectionService } from "../services/user-artist-connection.service"
import { inject } from "@angular/core"
import { AuthService } from "../services/auth.service"
import { firstValueFrom } from "rxjs"
import { HttpErrorResponse } from "@angular/common/http"
import { User } from "../models/user"
import { Events } from "../models/artist"

export interface ConnectionState {
    artists_ids: any[],
    events: Events[],
    loading: boolean
}

export interface ResponseState {
    data: any,
    error: any
}

const initialConnectionState: ConnectionState = {
    artists_ids: [],
    events: [],
    loading: false
};

export const ConnectionStore = signalStore(
    { providedIn: 'root' },
    withState<ConnectionState>(initialConnectionState),

    withMethods((store, connectionService = inject(UserArtistConnectionService), authService = inject(AuthService)) => {
        return {
            reset: (): void => {
                patchState(store, initialConnectionState)
            },

            loadConnectedArtists: async (userId: any): Promise<ResponseState> => {
                patchState(store, { loading: true });
                authService.startLoading();
                try {
                    const artists_ids:any = await firstValueFrom(
                        connectionService.getMyConnectedArtists(userId)
                    ) 
                    patchState(store, {
                        artists_ids,
                        loading: false
                    })
                    authService.stopLoading();
                    return {
                        data: artists_ids,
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
            makeConnectionToArtists: async (user: User, ids: any[]): Promise<ResponseState> => {
                patchState(store, { loading: true });
                authService.startLoading();
                try {
                    const res = await firstValueFrom(
                        connectionService.makeConnectionToArtists(user, ids)
                    ) 
                    patchState(store, {
                        loading: false
                    })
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
            getSelectedEvents: async (userId: any): Promise<ResponseState> => {
                patchState(store, { loading: true });
                authService.startLoading();
                try {
                    const events: Events[] = await firstValueFrom(
                        connectionService.getEventsFromSelectedArtists(userId)
                    ) 
                    patchState(store, {
                        events,
                        loading: false
                    })
                    authService.stopLoading();
                    return {
                        data: events,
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
        }
    })
)

function getErrorMsg(err: any) {
    return err instanceof HttpErrorResponse ? err?.error : 'Something went wrong';
}