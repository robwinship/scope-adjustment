// A copy installed from this address before the app moved should still open the app
if (navigator.standalone || matchMedia('(display-mode: standalone)').matches) location.replace('app/');
