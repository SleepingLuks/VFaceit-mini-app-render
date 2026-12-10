import {createScene} from "./scene-core.js?v=19";
export const id="cosmos",name="Космос",rarity="legendary";
export const create=()=>createScene(id,name,rarity);
export default {id,name,rarity,create,renderer:"2d"};
