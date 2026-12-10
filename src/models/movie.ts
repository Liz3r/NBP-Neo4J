export interface movie{
    id: string,
    title: string,
    year: string,
    genre: string,
    rating: string,
    imgSource: string,
    description: string,

    director: string,
    actors: Array<string>
};

export const movieTemplate: movie = {
    id: '',
    title: '',
    year: '',
    genre: '',
    rating: '',
    imgSource: '',
    description: '',

    director: '',
    actors: []
};