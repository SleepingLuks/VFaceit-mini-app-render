import {createScene} from "./scene-core.js?v=18";
export const id="vortex",name="Вортекс",rarity="mythic";
export const create=()=>createScene(id,name,rarity);
export default {id,name,rarity,create,renderer:"2d"};
