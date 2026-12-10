import { movie } from "../models/movie";

export function registerUser(username: string | undefined, email: string | undefined, password: string | undefined):Promise<Response>{
    
    return fetch(`${process.env.REACT_APP_SERVER_URL}/register`, {
        method: 'POST',
        credentials: 'include',
        headers: {
            'Accept': 'application/json',
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            username,
            email,
            password
        })
    });
        
}

export function loginUser( email: string | undefined, password: string | undefined):Promise<Response>{

    return fetch(`${process.env.REACT_APP_SERVER_URL}/login`, {
        method: 'POST',
        credentials: 'include',
        headers: {
            'Accept': 'application/json',
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            email,
            password
        })
    });
        
}

export function addMovies(movieObj: movie[]){

    return fetch(`${process.env.REACT_APP_SERVER_URL}/addMovies`, {
        headers: {
            'Accept': 'application/json',
            'Content-Type': 'application/json'
        },
        method: 'POST',
        credentials: 'include',
        body:  JSON.stringify(movieObj)
    });
}

export function searchMovies(input: string){

    return fetch(`${process.env.REACT_APP_SERVER_URL}/getMoviesBySearch/${input}`, {
        method: 'GET',
        credentials: 'include'
    }).then(async res=>{
        if(res.ok){
            return res.json();
        }
    });
}

export function getMovieDetails(id: string){
    return fetch(`${process.env.REACT_APP_SERVER_URL}/getMovieDetails/${id}`, {
        method: 'GET',
        credentials: 'include'
    }).then(res => {
        if(res.ok){
            return res.json();
        }
    })
}

export function rateMovie(id: string, rating: number){
    if(id !== ''){
        return fetch(`${process.env.REACT_APP_SERVER_URL}/rateMovie`, {
            headers: {
                'Accept': 'application/json',
                'Content-Type': 'application/json'
            },
            method: 'PUT',
            credentials: "include",
            body: JSON.stringify({
                movieId: id,
                rating
            })
            }).then(res=>{
            if(res.ok){
                return res.json();
            }
        })
    }
}

export function getMoviesByDirector(director: string){
    if(director != ''){
        return fetch(`${process.env.REACT_APP_SERVER_URL}/getMoviesByDirector/${director}`, {
            method: 'GET',
            credentials: "include"
        }).then(res=>{
            if(res.ok){
                return res.json();
            }
        });
    }else{
        return null;
    }
}

export function getMoviesWithActor(actor: string){
    if(actor != ''){
        return fetch(`${process.env.REACT_APP_SERVER_URL}/getMoviesWithActor/${actor}`, {
            method: 'GET',
            credentials: "include"
        }).then(res=>{
            if(res.ok){
                return res.json();
            }
        });
    }else{
        return null;
    }
}

export function getMovies(){
    return fetch(`${process.env.REACT_APP_SERVER_URL}/getMovies`, {
        method: 'GET',
        credentials: 'include'
    }).then(res=>{
        if(res.ok){
            return res.json();
        }
    })
}

export function getRecommendedMovies(){
    return fetch(`${process.env.REACT_APP_SERVER_URL}/getRecommendedMovies`, {
        method: 'GET',
        credentials: 'include'
    }).then(res=>{
        if(res.ok){
            return res.json();
        }
    })
}