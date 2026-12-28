export const maxChar = (str, maxLength) => {
    if(typeof str !== "string") return str;
    
    if(str?.length <= maxLength) return str;

    return str?.slice(0, maxLength) + "...";
}