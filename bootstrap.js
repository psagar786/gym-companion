const app=document.querySelector('#app');
try {await import('./member-app.js?v=motion-21');}
catch(error) {
 console.error('[Fitness 7] Startup error',error);
 app.innerHTML='<main class="shell"><p class="notice" role="alert">Unable to start. Refresh the page to try again.</p></main>';
}
