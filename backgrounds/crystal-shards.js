import {createScene} from "./scene-core.js?v=24";
export const id="crystal-shards",name="CRYSTAL-SHARDS",rarity="legendary";
export const create=()=>createScene(id,name,rarity);
export default {id,name,rarity,create,renderer:"2d"};
