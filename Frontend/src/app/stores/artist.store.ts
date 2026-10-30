import { patchState, signalStore, withMethods, withState } from "@ngrx/signals";
import { Artist } from "../models/artist";
import { inject } from "@angular/core";
import { ArtistService } from "../services/artist.service";
import { firstValueFrom, Observable } from "rxjs";
import { HttpErrorResponse } from "@angular/common/http";
import { AuthService } from "../services/auth.service";

export interface ArtistState {
    artists: Artist[],
    artistDetails: Artist | null,
    loading: boolean
}

export interface ResponseState {
    data: any,
    error: any
}

const initialArtistState: ArtistState = {
  artists: [],
  artistDetails: null,
  loading: false
};

export const ArtistStore = signalStore(
    { providedIn: 'root' },
    withState<ArtistState>(initialArtistState),

    withMethods((store, artistService = inject(ArtistService), authService = inject(AuthService)) => {
        return {
            reset: (): void => {
                patchState(store, initialArtistState)
            },

            loginRequest: async (data: {email: string, password: string}): Promise<ResponseState> => {
                patchState(store, { loading: true });
                authService.startLoading();
                try {
                    const res = await firstValueFrom(
                        authService.postLoginDetails(1, data)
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

            loadArtists: async (): Promise<ResponseState> => {
                patchState(store, { loading: true });
                authService.startLoading();
                try {
                    const artists = await firstValueFrom(
                        artistService.getArtistList()
                    ) 
                    patchState(store, {
                        artists,
                        loading: false
                    })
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

            getArtistById: async (id: string): Promise<ResponseState> => {
                patchState(store, { loading: true });
                authService.startLoading();
                try {
                    const artist = await firstValueFrom(
                        artistService.getArtistById(id)
                    ) 
                    patchState(store, { artistDetails: artist, loading: false })
                    authService.stopLoading();
                    return {
                        data: artist,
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

            addArtist: async (artist: Artist): Promise<ResponseState> => {
                patchState(store, { loading: true });
                authService.startLoading();
                try {
                    const saved = await firstValueFrom(
                        artistService.createNewArtist(artist)
                    );
                    patchState(store, { artistDetails: initialArtistState.artistDetails, loading: false });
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

            updateArtist: async (id: string, artist: Artist): Promise<ResponseState> => {
                patchState(store, { loading: true });
                authService.startLoading();
                try {
                    const saved = await firstValueFrom(
                        artistService.updatArtistDetails(id, artist)
                    );
                    patchState(store, { artistDetails: initialArtistState.artistDetails, loading: false });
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

            uploadImage: async (imageFile: any, type: string): Promise<any> => {
                patchState(store, { loading: true });
                authService.startLoading();
                try {
                    const saved = await firstValueFrom(
                        artistService.uploadImage(imageFile, type)
                    );
                    patchState(store, { loading: false });
                    authService.stopLoading();
                    return saved
                } catch (err) {
                    patchState(store, { loading: false });
                    authService.stopLoading();
                    return getErrorMsg(err);
                }
            },
            deleteArtistAndData: async (id: string): Promise<ResponseState> => {
                try {
                    const user = await firstValueFrom(
                        artistService.deleteArtistAndData(id)
                    ) 
                    patchState(store, { artistDetails: initialArtistState.artistDetails})
                    return {
                        data: user,
                        error: null
                    }
                } catch(err) {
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

