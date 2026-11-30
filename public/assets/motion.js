'use strict';
// Animate newly rendered content once; never hide content while waiting to scroll.
(()=>{
 const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches||document.documentElement.classList.contains('a11y-motion');
 const observed=new WeakSet();
 const selectors='.hero-copy,.section-head,.feature,.destination,.club-copy,.auth-form,.page-heading,.dashboard-hero,.stat,.trip-card,.map-panel,.timeline-item,.detail-side .panel,.invite-intro,.admin-grid .panel,.table-wrap,.workspace-note';
 const reveal=new IntersectionObserver(entries=>{for(const entry of entries){if(!entry.isIntersecting)continue;reveal.unobserve(entry.target);if(!reduced())entry.target.classList.add('fil-reveal')}},{threshold:.06});
 function scan(root){if(!(root instanceof Element))return;const items=[...(root.matches(selectors)?[root]:[]),...root.querySelectorAll(selectors)];items.forEach((el,i)=>{if(observed.has(el))return;observed.add(el);el.style.setProperty('--enter-delay',Math.min(i%4*65,195)+'ms');reveal.observe(el)})}
 scan(document.getElementById('app'));
 new MutationObserver(records=>{for(const record of records){for(const node of record.removedNodes){if(!(node instanceof Element))continue;reveal.unobserve(node);node.querySelectorAll(selectors).forEach(el=>reveal.unobserve(el))}for(const node of record.addedNodes)scan(node)}}).observe(document.getElementById('app'),{childList:true,subtree:true});
 // Stop active entrance animations immediately when the accessibility preference changes.
 new MutationObserver(()=>{if(reduced())document.querySelectorAll('.fil-reveal').forEach(el=>el.classList.remove('fil-reveal'))}).observe(document.documentElement,{attributes:true,attributeFilter:['class']});
})();
