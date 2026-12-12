import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { movie } from "../../models/movie";
import './MovieDetailsDialog.css';
import { faStar, faStarHalf } from "@fortawesome/free-solid-svg-icons";
import React, { useEffect, useRef, useState } from "react";
import { rateMovie } from "../../services/services";
import { MovieDetails } from "../../models/MovieDetails";


function MovieDetailsDialog(
    { movieDetails, resetMovieDetails, getDirectedBy, getWithActor }: 
    { 
    movieDetails: null | MovieDetails, 
    resetMovieDetails: () => void,
    getDirectedBy: (director: string | undefined) => void,
    getWithActor: (actor: string | undefined) => void
    }){

    const [ checked, setChecked ] = useState<number>(0);

    useEffect(()=>{
        setChecked(movieDetails?.userRating? (movieDetails.userRating*2) : 0);
    },[])

    const numHalfStars = 20;

    function Rate(){
        const selectedValue = Number(checked)/2;
        
        if(((selectedValue % 0.5) !== 0) || selectedValue > 20 || selectedValue < 1){
            resetMovieDetails();
            console.log('Invalid value');
            return;
        }

        rateMovie(movieDetails? movieDetails?.id: '', selectedValue)?.then(data=>{
            if(data){
                console.log("Rating added");
                resetMovieDetails();
            }else{
                console.log("Error");
            }
        });
    }

    return(
        <>
            <div className="cancel-button" onClick={resetMovieDetails}></div>
            <div className="details-div">
                <div className="img-rating-div">
                    <img className="movie-details-img" src={movieDetails?.imgSource} alt={movieDetails?.title}/>
                    <span className="imdbr">IMDb rating: <b>{movieDetails?.rating+"/10"}</b></span>
                </div>
                <div className="title-desc-cast-div">
                    <h1 className="details-title">{movieDetails?.title}</h1>
                    <h2 className="details-year">{movieDetails?.year}</h2>
                    <h2 className="details-genre">{movieDetails?.genre}</h2>
                    <p className="details-desc">{movieDetails?.description}</p>
                    <div className="director-div">
                        <span>Directed by: </span>
                        <div className="name-div" onClick={()=>getDirectedBy(movieDetails?.director)}>{movieDetails?.director}</div>
                    </div>
                    <div className="actors-div">
                        <span>Actors: </span>
                        {movieDetails?.actors.map((actorName, index) => 
                            <div className="name-div" key={index} onClick={()=>getWithActor(actorName)}>{actorName}</div>
                            )}
                    </div>
                </div>
            </div>
            <div className="user-rating-div">
                <h2>Your rating: </h2>
                <fieldset className="rate">
                    {[...Array(numHalfStars)].map((el, index) => 
                    <React.Fragment key={index}> 
                        <input type="radio" id={"rating"+index} name="rating" value={20-index} checked={checked == (20-index)} onChange={(e) => {setChecked(Number(e.currentTarget.value))}}/>
                        <label className={(index%2==0)? '' : 'half'} htmlFor={"rating"+index}></label> 
                    </React.Fragment>)}
                </fieldset>
            </div>
            <button className="rate-movie-btn" onClick={Rate}>Rate movie</button>

        </>
    );
}

export default MovieDetailsDialog;