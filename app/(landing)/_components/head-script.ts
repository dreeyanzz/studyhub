// Before the first paint of / and /spaces (STORY-17): the attributes the taste-skill kit reads,
// the hero's entrance (its words wait for motion.js; the 700 ms mark shows them if the script is
// late) and the moments' guard. The root layout loads it with next/script's beforeInteractive,
// which only a root layout may use, so it checks the path itself. A client-side visit to / or
// /spaces never runs it: the route group's kit component sets the same attributes there.
export const LANDING_HEAD_SCRIPT = `(function(){var p=location.pathname;if(p!=='/'&&p!=='/spaces')return;var h=document.documentElement;h.setAttribute('data-type','software');h.setAttribute('data-radius','soft');h.setAttribute('data-ground','sage');h.setAttribute('data-buttons','tonal');h.setAttribute('data-motion','');h.classList.add('m-enter','mo-js');setTimeout(function(){h.classList.add('m-enter-done')},700);setTimeout(function(){h.classList.add('mo-safe')},2500)})()`
