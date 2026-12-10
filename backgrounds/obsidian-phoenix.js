import {createScene} from "./scene-core.js?v=21";
export const id="obsidian-phoenix",name="Обсидиановый феникс",rarity="legendary";
export const create=()=>createScene(id,name,rarity);
export default {id,name,rarity,create,renderer:"2d"};
