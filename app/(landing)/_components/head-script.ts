// Before the first paint of /, /spaces, /spaces/[spaceId], /login, /register, /choose-role,
// /for-hosts, and /privacy (STORY-17):
// the attributes the taste-skill kit reads, the hero's entrance (its words wait for motion.js;
// the 700 ms mark shows them if the script is late) and the moments' guard. The root layout loads
// it with next/script's beforeInteractive, which only a root layout may use, so it checks the path
// itself. A client-side visit never runs it: each route group's kit component sets the same attributes.
export const LANDING_HEAD_SCRIPT = `(function(){var p=location.pathname;if(p!=='/'&&p!=='/spaces'&&!(p.indexOf('/spaces/')===0&&p.split('/').filter(Boolean).length===2)&&p!=='/login'&&p!=='/register'&&p!=='/choose-role'&&p!=='/for-hosts'&&p!=='/privacy')return;var h=document.documentElement;h.setAttribute('data-type','software');h.setAttribute('data-radius','soft');h.setAttribute('data-ground','sage');h.setAttribute('data-buttons','tonal');h.setAttribute('data-motion','');h.classList.add('m-enter','mo-js');setTimeout(function(){h.classList.add('m-enter-done')},700);setTimeout(function(){h.classList.add('mo-safe')},2500)})()`
