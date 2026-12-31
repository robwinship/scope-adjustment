// A copy installed from this address before the app moved should still open the app.
// The app's own "Visit website" button adds ?site, which stays here.
if (location.search !== '?site' && (navigator.standalone || matchMedia('(display-mode: standalone)').matches)) location.replace('app/');
