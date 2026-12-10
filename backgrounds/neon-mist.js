import {createScene} from "./scene-core.js?v=20";
export const id="neon-mist",name="Неоновая туманность",rarity="epic";
export const create=()=>createScene(id,name,rarity);
export default {id,name,rarity,create,renderer:"2d"};
