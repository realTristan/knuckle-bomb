// Runs before the game and must work in any browser, so old style code only. Says what is wrong in words people understand.
(function () {
  var say = window.KB_SAY = function (title, text, button) {
    var b = document.getElementById('boot'), old = document.getElementById('bootsay');
    if (!b) return;
    if (old) old.parentNode.removeChild(old);
    b.hidden = false;
    document.getElementById('bootbar').hidden = true;
    var d = document.createElement('div'), h = document.createElement('h2'), p = document.createElement('p'), k;
    d.id = 'bootsay'; d.style.cssText = 'display:grid;gap:18px;justify-items:center;padding:0 24px'; d.setAttribute('role', 'alert');
    h.textContent = title; p.textContent = text; d.appendChild(h); d.appendChild(p);
    if (button) {
      k = document.createElement('button'); k.className = 'btn yel big'; k.textContent = button.name || 'Try again';
      k.onclick = button.go || function () { location.reload(); };
      d.appendChild(k);
    }
    b.appendChild(d);
  };
  function gl2() { try { var g = document.createElement('canvas').getContext('webgl2'); if (g) { var x = g.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); } return !!g; } catch (e) { return false; } }
  // the one script copy of the game needs no import map
  var maps = !document.querySelector('script[type=importmap]') || window.HTMLScriptElement && HTMLScriptElement.supports && HTMLScriptElement.supports('importmap');
  // main.js looks at this and stays quiet
  if (!maps || !window.DecompressionStream || !window.structuredClone) window.KB_NO = 'old';
  else if (!gl2()) window.KB_NO = 'gl';
  document.addEventListener('DOMContentLoaded', function () {
    if (window.KB_NO == 'old') say('This browser is too old', 'Update it, or use the newest Chrome, Edge, Firefox or Safari.');
    if (window.KB_NO == 'gl') say('No 3D graphics here', 'Turn on hardware acceleration in the browser settings, or try another browser.', {});
  });
  // a script that did not arrive
  window.addEventListener('error', function (e) { if (e.target && e.target.tagName == 'SCRIPT' && !window.KB_NO) say('Could not load the game', 'Check your connection.', {}); }, true);
})();
