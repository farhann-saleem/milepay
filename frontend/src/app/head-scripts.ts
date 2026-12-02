// Small scripts cal.com runs before React loads (copied from the original page).

export const androidBanner = "(() => {\n  const platform = navigator.userAgentData?.platform || navigator.userAgent;\n  if (window.top !== window || !/Android/i.test(platform)) return;\n  try {\n    if (localStorage.getItem(\"cal-android-app-banner-dismissed\") === \"1\") return;\n  } catch {}\n  document.documentElement.setAttribute(\"data-android-app-banner\", \"\");\n})();";

export const wideScreenZoom = "(function () {\n  function scale() {\n    var width = window.outerWidth || window.innerWidth;\n    document.documentElement.style.zoom =\n      width >= 3200 ? \"2\" : width >= 2560 ? \"1.5\" : width >= 2200 ? \"1.25\" : \"\";\n  }\n  scale();\n  window.addEventListener(\"resize\", scale);\n})()";

export const signedIn = "try{if(/(?:^|; )cal_signed_in=1(?:;|$)/.test(document.cookie))document.documentElement.setAttribute(\"data-signed-in\",\"\")}catch(e){}";


export const detectOs = "(function(){try{var d=navigator.userAgentData,p=(d&&d.platform)||navigator.userAgent;document.documentElement.setAttribute(\"data-os\",/windows|win32|win64/i.test(p)?\"windows\":/mac|iphone|ipad|ipod/i.test(p)?\"mac\":\"other\")}catch(e){}})();";

export const askEarly = "(function(){var w=window;document.addEventListener(\"keydown\",function(e){if(w.__askReady)return;if((e.metaKey||e.ctrlKey)&&e.key&&e.key.toLowerCase()===\"k\"){e.preventDefault();w.__askEarly=true}});document.addEventListener(\"click\",function(e){if(w.__askReady)return;var t=e.target;if(t&&t.closest&&t.closest(\"[data-ask-corner]\"))w.__askEarly=true},true)})()";

export const navFit = "(function(fit,bar){fit(bar);if(document.fonts)document.fonts.ready.then(function(){fit(bar)})})(function(a){if(!a)return;let b=()=>{let b=a.children[0],c=a.children[1],d=a.children[2];if(!b||!c||!d)return!1;let e=a.getBoundingClientRect(),f=b.getBoundingClientRect(),g=d.getBoundingClientRect(),h=c.firstElementChild,i=h?.getClientRects().length?h.getBoundingClientRect():null,j=i?i.left:c.getBoundingClientRect().left,k=i?i.right:j;return f.right+8>j||k+8>g.left||g.right>e.right-1},c=0;for(a.dataset.tight=\"0\";c<3&&b();)c+=1,a.dataset.tight=String(c)},document.querySelector(\"[data-nav-bar]\"))";
