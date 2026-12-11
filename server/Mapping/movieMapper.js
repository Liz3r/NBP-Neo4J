export const toMovie = function(record){
    const rec = record.get('m');
    return {
        id: rec.elementId,
        ...rec.properties
    }
}