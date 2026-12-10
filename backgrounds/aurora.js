import {createScene} from "./scene-core.js?v=17";
export const id="aurora",name="Аврора",rarity="legendary";
export const create=()=>createScene(id,name,rarity);
export default {id,name,rarity,create,renderer:"2d"};
