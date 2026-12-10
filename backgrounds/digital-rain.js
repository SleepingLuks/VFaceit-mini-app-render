import {createScene} from "./scene-core.js";
export const id="digital-rain",name="Цифровой дождь",rarity="epic";
export const create=()=>createScene(id,name,rarity);
export default {id,name,rarity,create,renderer:"2d"};
