import {createScene} from "./scene-core.js?v=24";
export const id="ice-storm",name="ICE-STORM",rarity="legendary";
export const create=()=>createScene(id,name,rarity);
export default {id,name,rarity,create,renderer:"2d"};
