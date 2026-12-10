import {createScene} from "./scene-core.js?v=25";
export const id="opal-tide",name="Живой опал",rarity="legendary";
export const create=()=>createScene(id,name,rarity);
export default {id,name,rarity,create,renderer:"2d"};
