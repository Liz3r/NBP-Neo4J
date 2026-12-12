export const toMovie = function(record){
    const rec = record.get('m');
    return {
        id: rec.elementId,
        ...rec.properties
    }
}

export const toMovieDetails = function(record){
    const movie = record.get('movie');
    const rating = record.get('rating');
    const actors = record.get('actorsList');
    const director = record.get('director');

    const movieDetails = {
        id: movie.elementId,
        ...movie.properties,
        director: director.properties.name,
        actors: actors.map((actor) => actor.properties.name),
        userRating: rating? rating : 0
    }

    return movieDetails
}