"use strict";
(()=>{
 const en=document.documentElement.lang==="en";
 function go(english){
  const next=new URL(english?"en.html":"./",location.href);
  next.hash=location.hash;
  location.replace(next.href);
 }
 try{
  if(en)localStorage.setItem("newexp-lang","en");
  else if(localStorage.getItem("newexp-lang")==="en")go(true);
 }catch{}
 document.addEventListener("click",event=>{
  if(!event.target.closest("[data-language]"))return;
  try{localStorage.setItem("newexp-lang",en?"it":"en")}catch{}
  go(!en);
 });
})();

window.cartoEnabled=false;
