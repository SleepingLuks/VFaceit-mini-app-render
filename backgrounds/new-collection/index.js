/* VORTEX: new animated background collection.
   The only integration point with the existing system: backgrounds/index.js imports
   this file and spreads `newCollection` into its registry. */
import eventHorizon from "./event-horizon.js?v=1";
import crystalGrotto from "./crystal-grotto.js?v=1";
import polarRidge from "./polar-ridge.js?v=1";
import quantumReactor from "./quantum-reactor.js?v=1";

export const newCollection=[eventHorizon,crystalGrotto,polarRidge,quantumReactor];
/* Store item ids (background_*) -> registry ids. */
export const newCollectionAliases={
 background_event_horizon:"event-horizon",
 background_crystal_grotto:"crystal-grotto",
 background_polar_ridge:"polar-ridge",
 background_quantum_reactor:"quantum-reactor"
};
/* Short ids with underscores -> registry ids. */
export const newCollectionIdAliases={
 event_horizon:"event-horizon",
 crystal_grotto:"crystal-grotto",
 polar_ridge:"polar-ridge",
 quantum_reactor:"quantum-reactor"
};
