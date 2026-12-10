import {createScene} from "./scene-core.js";
export const id="magic-forest",name="Магический лес",rarity="legendary";
export const create=()=>createScene(id,name,rarity);
export default {id,name,rarity,create,renderer:"2d"};
