export const toUser = function(record){
    const user = record.get('u');
    return {
        id: user.elementId,
        ...user.properties
    }
}