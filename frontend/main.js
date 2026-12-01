'use strict';
/* Starts the app after every page file has loaded. */
MP.init();
loadSession();
// Screenshot/QA helper: ?as=<userId> signs in as that demo account (e.g. ?as=nm, ?as=es, ?as=bm).
{ const as = /[?&]as=([a-z0-9]+)/.exec(location.search); if (as && MP.db.users[as[1]]) signIn(as[1]); }
route();

