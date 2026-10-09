export interface Artist {
    _id?: string,
    name: string,
    artForm?: string,
    email: string,
    contact_no: number,
    gender?: string,
    profile?: string,
    createdOn?: string
}

export interface Events {
    _id?: string,
    title: string,
    description: string,
    image: string,
    dataAndTime: string,
    postedDate?: any,
    updatedDate?: any,
    artist_name?: string
}
