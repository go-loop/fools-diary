export const THEME_INIT = `try{var t=localStorage.getItem('fd-theme');if(t==='light'||t==='dark')document.documentElement.setAttribute('data-theme',t)}catch(e){}`;
/** Tiny public API for custom JS: FoolsDiary.onPage(cb) runs on first load and after every client-side navigation. */
export const FD_GLOBAL = `window.FoolsDiary={version:'1.0',onPage:function(cb){addEventListener('fd:pageview',function(e){cb(e.detail.path)});cb(location.pathname)}};`;
