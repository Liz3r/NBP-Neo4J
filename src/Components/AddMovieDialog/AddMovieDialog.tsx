import { useRef, useState } from 'react';
import './addMovieDialog.css';
import { movieJSONPlaceholder } from "./movieJsonPlaceholder";
import { movie, movieTemplate } from '../../models/movie';
import { addMovies as addMoviesService } from '../../services/services';

function AddMovieDialog({resetAddMoviesDialog}: {resetAddMoviesDialog: () => void}){

    const [ jsonErrorMsg, setJsonErrorMsg ] = useState('');
    const textRef = useRef<HTMLTextAreaElement>(null);

    function addMovies(value: string){

        let moviesList: Array<movie>;

        try{
            moviesList = JSON.parse(value);
        }catch(err){
            setJsonErrorMsg('Invalid JSON input');
            return;
        }

        const movieTypeKeys = Object.keys(movieTemplate) as (keyof movie)[];
        let err = moviesList.some((m, index) => {
            for(const key of movieTypeKeys){
                if(m[key] == null || m[key] == undefined || m[key] == '' || m[key].length > 30){
                    setJsonErrorMsg(key + 'property invalid or null, element index: ' + index);
                    console.log('element invalid: ' + index + ' ' + key)
                    return true;
                }
            }
            return false;
        })

        if(!err){
            setJsonErrorMsg('');
            addMoviesService(moviesList);
        }
        return;
    }

    return(
        <>
            <div className='json-cancel-button' onClick={resetAddMoviesDialog}></div>
            <h3 className='json-title'>Insert movies in JSON format</h3>
            <textarea ref={textRef} className="json-input" placeholder={movieJSONPlaceholder}></textarea>
            <div className='jsonError'>{jsonErrorMsg}</div>
            <button className='add-json-btn' onClick={() => {textRef.current? addMovies(textRef.current.value):setJsonErrorMsg('input element undefined')}}>Add movies</button>
        </>
    );
}

export default AddMovieDialog;