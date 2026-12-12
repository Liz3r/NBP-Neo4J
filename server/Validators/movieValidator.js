export function isValidMovieData(data){

    if(data === null || typeof data !== 'object' || Array.isArray(data))
        return false;

    const requiredFields = [
            'title',
            'year',
            'genre',
            'rating',
            'imgSource',
            'description',
            'director',
            'actors'
        ];

    const isValid = requiredFields.every(key =>
        data[key] !== undefined &&
        data[key] !== null &&
        data[key] !== ''
    );

    if(!Array.isArray(data.actors)) 
        return false;

    if(data.actors.length === 0) 
        return false;

    return isValid;
}