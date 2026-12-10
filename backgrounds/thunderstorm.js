import {createScene} from "./scene-core.js?v=16";
export const id="thunderstorm",name="Гроза",rarity="epic";
export const create=()=>createScene(id,name,rarity);
export default {id,name,rarity,create,renderer:"2d"};
