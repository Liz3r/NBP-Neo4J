export interface MovieDetails{
    id: string,
    title: string,
    year: number,
    genre: string,
    rating: string,
    imgSource: string,
    description: string,

    userRating: number,
    director: string,
    actors: Array<string>
};

export const MovieDetailsTemplate: MovieDetails = {
    id: '',
    title: '',
    year: 1,
    genre: '',
    rating: '',
    imgSource: '',
    description: '',

    userRating: 1,
    director: '',
    actors: []
};