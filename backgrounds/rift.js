import {createScene} from "./scene-core.js?v=18";
export const id="rift",name="Космический разлом",rarity="legendary";
export const create=()=>createScene(id,name,rarity);
export default {id,name,rarity,create,renderer:"2d"};
