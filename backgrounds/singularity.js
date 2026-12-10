import {createScene} from "./scene-core.js?v=15";
export const id="singularity",name="Красная сингулярность",rarity="mythic";
export const create=()=>createScene(id,name,rarity);
export default {id,name,rarity,create,renderer:"2d"};
