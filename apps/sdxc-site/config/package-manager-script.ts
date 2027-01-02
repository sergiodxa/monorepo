/**
 * The inline script that restores the remembered package manager before the first paint.
 * A stored page is rendered for the default manager, so this runs as the body finishes and
 * checks the matching radio. It also copies a leftover cookie into localStorage once.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/**
 * Script text, kept identical to the bytes the document writes, so the CSP hash covers it.
 * It avoids `<` so the HTML parser cannot close the tag early.
 */
export const PACKAGE_MANAGER_SCRIPT =
	'(function(){var k="ui-code-tabs.package-manager";var ok={npm:1,pnpm:1,yarn:1,bun:1};var v=null;try{v=localStorage.getItem(k)}catch(e){}if(!v){var m=document.cookie.match(/(?:^|; )ui-code-tabs\\.package-manager=([^;]*)/);if(m){try{v=decodeURIComponent(m[1])}catch(e){v=null}if(v&&ok[v]){try{localStorage.setItem(k,v)}catch(e){}}}}if(!v||!ok[v])return;var sets=document.querySelectorAll("[data-code-tabs=package-manager]");for(var i=0;i<sets.length;i++){var input=sets[i].querySelector(\'input[type=radio][value="\'+v+\'"]\');if(input)input.checked=true}})();';
