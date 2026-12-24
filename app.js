{
const C = window.CONFIG, REEL = !!(C.url && C.cle), $ = s => document.querySelector(s);
const esc = t => String(t ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const TAMPONS = { valide: 'Validé', legende: 'Légende', dossier: 'Dossier', douteux: 'Douteux', respect: 'Respect' };
const ICO = {
  jour: '<circle cx="12" cy="12" r="4"/><path d="M12 3v1.5M12 19.5V21M3 12h1.5M19.5 12H21M5.6 5.6l1.1 1.1M17.3 17.3l1.1 1.1M5.6 18.4l1.1-1.1M17.3 6.7l1.1-1.1"/>', cal: '<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  recap: '<circle cx="12" cy="12" r="8.5" stroke-dasharray="7.7 2.98"/>', photo: '<path d="M3.5 8.5A1.5 1.5 0 0 1 5 7h2.2l1.6-2.2h6.4L16.8 7H19a1.5 1.5 0 0 1 1.5 1.5v9A1.5 1.5 0 0 1 19 19H5a1.5 1.5 0 0 1-1.5-1.5z"/><circle cx="12" cy="12.8" r="3.3"/>', cloche: '<path d="M6 16v-5a6 6 0 0 1 12 0v5l1.5 2h-15zM10 21h4"/>', verrou: '<rect x="5" y="11" width="14" height="9.5" rx="2.5"/><path d="M8.5 11V8a3.5 3.5 0 0 1 7 0v3"/>', plus: '<path d="M12 5v14M5 12h14"/>',
  moi: '<circle cx="12" cy="8" r="4"/><path d="M4 21q0-8 8-8t8 8"/>',
  x: '<path d="M5 5l14 14M19 5L5 19"/>', g: '<path d="M15 4l-8 8 8 8"/>', d: '<path d="M9 4l8 8-8 8"/>', pause: '<path d="M8 5v14M16 5v14"/>', play: '<path d="M7 4l13 8-13 8z"/>' };
const ico = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${ICO[n]}</svg>`;
const B = REEL ? creerServeur(C) : creerDemo();
let S = null, vue = 'jour', etat = '', moisVu = null, dernier = null, srcs = {}, notif = null, brouillon = null, film = null, places = [], erreur = '', mode = 'entrer', scene = 'cercle', rangRail = 0, T = {};
try { scene = localStorage.getItem('365-scene') || scene; } catch (e) { /* pas grave : on repart du cercle */ }

// ---- Dates : des chaînes AAAA-MM-JJ, calculées en UTC pour ne jamais glisser d'un jour ----
const plus = (j, n) => new Date(Date.parse(j) + n * 864e5).toISOString().slice(0, 10);
const ecart = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
const dit = (j, o) => new Intl.DateTimeFormat('fr-FR', { timeZone: 'UTC', ...o }).format(new Date(j));
const long = j => { const t = dit(j, { weekday: 'long', day: 'numeric', month: 'long' }); return t[0].toUpperCase() + t.slice(1); };
const heure = h => { const d = new Date(h); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };
const FIN = plus(C.debut, 364);
const gars = id => S.membres.find(m => m.id === id), du = j => S.photos.filter(p => p.j === j), mienne = j => S.photos.find(p => p.j === j && p.m === S.moi);
const jeu = () => S.photos.filter(p => p.j >= C.debut && p.j <= FIN);
const parJour = () => { const o = {}; for (const p of jeu()) (o[p.j] ||= []).push(p); return o; };
const tilt = n => ((n * 37) % 7 - 3) * .7;
const img = (c, alt) => `<img data-c="${esc(c)}" alt="${esc(alt)}" ${srcs[c] ? `src="${esc(srcs[c])}"` : ''}>`;
const tampon = t => `<span class="tampon">${TAMPONS[t]}</span>`;
const collee = (m, ou = '') => T[m] ? `<img class="tete ${ou}" src="${T[m]}" alt="" style="--g:${GENS[m]}">` : '';
const rang = (la, taille, dedans = '') => `<span class="anneau" style="width:${taille};background:${anneau(la)}">${dedans}</span>`;
const flou = t => { const c = String(t || '').split(',').filter(x => /^#[0-9a-f]{6}$/i.test(x)); while (c.length < 3) c.push('#6b7f78'); return `background:radial-gradient(circle at 25% 20%,${c[0]},transparent 60%),radial-gradient(circle at 80% 80%,${c[1]},transparent 60%),${c[2]}`; };
const jokers = () => 2 - S.photos.filter(p => p.m === S.moi && p.k && p.j.slice(0, 7) === plus(S.jour, -1).slice(0, 7)).length;

function serie() { // jours d'affilée avec au moins 3 potes
  const o = parJour(), n = j => (o[j] || []).length >= 3; let best = 0, s = 0;
  for (let j = C.debut; j <= S.jour && j <= FIN; j = plus(j, 1)) { s = n(j) ? s + 1 : j === S.jour ? s : 0; best = Math.max(best, s); }
  return { cours: s, best };
}
function chargerImages() { document.querySelectorAll('img[data-c]:not([src])').forEach(async i => { const c = i.dataset.c; try { srcs[c] = await B.url(c); i.src = srcs[c]; } catch (e) { i.replaceWith(Object.assign(document.createElement('span'), { textContent: 'Photo pas chargée' })); } }); }

// ---- Aujourd'hui ----
function pola(p, i, cache) {
  const g = gars(p.m), st = Object.values(p.s);
  return `<button class="pola" data-a="${cache ? 'cache' : 'voir'}" data-v="${p.id}" style="--g:${GENS[p.m]};--r:${tilt(p.id + i)}deg" aria-label="${esc(cache ? 'Photo de ' + g.prenom + ', cachée' : 'Voir la photo de ' + g.prenom)}">
  <div class="cadre ${cache ? 'cache' : ''}" ${cache ? `style="${flou(p.t)};color:#fff"` : ''}>${cache ? `<div>${ico('verrou')}Poste la tienne pour voir celle de ${esc(g.prenom)}</div>` : img(p.c, p.l || 'Photo de ' + g.prenom)}${st.length && !cache ? `<div class="pile">${st.slice(0, 3).map(tampon).join('')}</div>` : ''}</div>${collee(p.m, 'coin')}
  <div class="pied"><span class="ligne"><b>${esc(g.prenom)}</b><span class="mono">${p.k ? 'joker' : heure(p.h)}</span></span>${!cache && p.l ? `<span>${esc(p.l)}</span>` : ''}</div></button>`;
}
// Ce qu'on affiche à la place d'une photo absente : [geste, texte, icône]
const absent = (m, j) => j !== S.jour ? ['', 'Pas de photo', 'x'] : m.id === S.moi ? ['prendre', 'Ta photo', 'plus'] : !m.inscrit ? ['', 'Pas encore inscrit', 'x'] : S.relances.includes(m.id) ? ['', 'Relancé', 'cloche'] : ['relancer', 'Relancer', 'cloche'];
// Les cinq du jour, en cercle ou en carrousel. L'ordre ne bouge jamais : chacun a sa place.
function plateau(j) {
  const l = du(j), cacher = p => j === S.jour && !mienne(j) && p.m !== S.moi, neuf = p => j === S.jour && dernier && !dernier.has(p.id) ? 'neuf' : '';
  const geste = (m, a) => a ? `data-a="${a}" data-v="${a === 'prendre' ? j : m.id}"` : 'disabled';
  const bascule = `<div class="bascule" role="group" aria-label="Affichage">${[['cercle', 'Cercle'], ['rail', 'Carrousel']].map(([k, t]) => `<button data-a="scene" data-v="${k}:${j}" aria-pressed="${scene === k}">${t}</button>`).join('')}</div>`;
  if (scene === 'cercle') return bascule + `<div class="cercle"><span class="anneau centre" style="background:${anneau(l.map(p => p.m))}"><b>${l.length}/5</b></span>${S.membres.map((m, i) => {
    const p = l.find(x => x.m === m.id), a = (i * 72 - 90) * Math.PI / 180, pos = `left:${50 + 34 * Math.cos(a)}%;top:${52 + 33.5 * Math.sin(a)}%;--g:${GENS[m.id]}`, nom = `<span class="nom">${esc(m.prenom)}</span>`;
    if (!p) { const [g, t, ic] = absent(m, j); return `<button class="bulle vide" style="${pos}" ${geste(m, g)} aria-label="${esc(m.prenom)} : ${t}">${T[m.id] ? collee(m.id, 'grise') : `<span class="rond-photo">${ico(ic)}</span>`}${nom}</button>`; }
    const c = cacher(p); return `<button class="bulle ${neuf(p)}" style="${pos}" data-a="${c ? 'cache' : 'voir'}" data-v="${p.id}" aria-label="Photo de ${esc(m.prenom)}${c ? ', cachée' : ''}"><span class="rond-photo" ${c ? `style="${flou(p.t)};color:#fff"` : ''}>${c ? ico('verrou') : img(p.c, p.l || 'Photo de ' + m.prenom)}</span>${collee(m.id, 'bord b' + i)}${nom}</button>`; }).join('')}</div>`;
  return bascule + `<div class="rail" tabindex="0" role="group" aria-label="Photos des cinq">${S.membres.map((m, i) => { const p = l.find(x => x.m === m.id); if (p) return `<div class="${neuf(p)}">${pola(p, i, cacher(p))}</div>`;
    const [g, t, ic] = absent(m, j); return `<div><button class="pola" style="--g:${GENS[m.id]};--r:${tilt(m.id * 3)}deg" ${geste(m, g)}><div class="cadre vide"><div>${collee(m.id, 'grise grande') || `<span class="plus">${ico(ic)}</span>`}${t}</div></div><div class="pied"><span class="ligne"><b>${esc(m.prenom)}</b><span class="mono">--:--</span></span></div></button></div>`; }).join('')}</div>
  <div class="puces">${S.membres.map((m, i) => `<button data-a="puce" data-v="${i}" aria-label="Aller à ${esc(m.prenom)}" ${i === rangRail ? 'aria-current="true"' : ''}><i style="--g:${GENS[m.id]};--b:${l.some(p => p.m === m.id) ? GENS[m.id] : '#fff'}"></i></button>`).join('')}</div>`;
}
const allerA = (r, i, doux) => { const c = r.children[i]; r.scrollTo({ left: c.offsetLeft - (r.clientWidth - c.offsetWidth) / 2, behavior: doux ? 'smooth' : 'instant' }); };
function brancherRails() { document.querySelectorAll('.rail').forEach(r => { allerA(r, rangRail);
  r.onscroll = () => { const mid = r.scrollLeft + r.clientWidth / 2, i = [...r.children].reduce((b, c, k, t) => Math.abs(c.offsetLeft + c.offsetWidth / 2 - mid) < Math.abs(t[b].offsetLeft + t[b].offsetWidth / 2 - mid) ? k : b, 0);
    if (i !== rangRail) { rangRail = i; r.nextElementSibling.querySelectorAll('button').forEach((b, k) => k === i ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current')); } }; }); }
function vueJour() {
  const j = S.jour, moi = mienne(j), n = ecart(C.debut, j) + 1, avant = n < 1, fini = j > FIN, hier = plus(j, -1), s = serie();
  return `<header class="ligne"><span class="marque">${rang([1, 2, 3, 4, 5], '22px')}365 à cinq</span><span class="mono">${dit(j, { day: '2-digit', month: '2-digit', year: '2-digit' })}</span></header>
  <div><div class="jour"><h1>${avant ? 'J−' + (1 - n) : fini ? 'Fini !' : 'Jour ' + n}</h1>${avant || fini ? '' : '<span class="mono">/ 365</span>'}</div><p class="doux" style="margin-top:7px">${avant ? 'Échauffement : ces photos ne comptent pas encore.' : fini ? 'Un an de photos. Direction le récap.' : s.cours > 1 ? s.cours + ' jours de suite à trois ou plus' : 'Il faut être trois pour lancer une série'}</p></div>
  ${plateau(j)}
  <div class="pile-v" style="gap:4px;margin-top:auto;align-items:center">${moi ? `<button class="btn sec" data-a="planche" data-v="${j}">Faire la planche du jour</button>` : fini ? '' : `<button class="btn" data-a="prendre" data-v="${j}">${ico('photo')}Prendre ma photo</button>`}
  ${!avant && !fini && hier >= C.debut && !mienne(hier) && jokers() > 0 ? `<button class="lien" data-a="prendre" data-v="${hier}">Rattraper hier avec un joker (${jokers()} restant${jokers() > 1 ? 's' : ''})</button>` : ''}</div>`;
}

// ---- Calendrier ----
const GRIS = ['#fff', '#DDD6D7', '#BDB3B6', '#93888B', '#615659', '#1E1A1B'];
function vueCal() {
  const o = parJour(); moisVu ||= (S.jour < C.debut ? C.debut : S.jour > FIN ? FIN : S.jour).slice(0, 7);
  const p1 = moisVu + '-01', nb = new Date(Date.UTC(+moisVu.slice(0, 4), +moisVu.slice(5), 0)).getUTCDate(), vide = (new Date(p1).getUTCDay() + 6) % 7, tout = Object.entries(o).filter(([j]) => j.startsWith(moisVu)), nom = dit(p1, { month: 'long' });
  return `<header class="ligne"><div><h1 style="font-size:32px">${nom[0].toUpperCase() + nom.slice(1)}</h1><span class="mono">${moisVu.slice(0, 4)}</span></div><div style="display:flex;gap:8px"><button class="rond" data-a="mois" data-v="-1" aria-label="Mois précédent" ${moisVu <= C.debut.slice(0, 7) ? 'disabled' : ''}>${ico('g')}</button><button class="rond" data-a="mois" data-v="1" aria-label="Mois suivant" ${moisVu >= FIN.slice(0, 7) ? 'disabled' : ''}>${ico('d')}</button></div></header>
  <section class="mois">${'LMMJVSD'.split('').map(x => `<span class="mono">${x}</span>`).join('')}${'<span></span>'.repeat(vide)}${Array.from({ length: nb }, (_, i) => { const j = plus(p1, i), l = o[j] || [], ok = j <= S.jour && j >= C.debut && j <= FIN, p = l.length === 5;
    return ok ? `<button data-a="ouvrir" data-v="${j}" class="anneau ${p ? 'plein' : ''} ${j === S.jour ? 'auj' : ''}" style="--e:14%;${p ? '--c:#1E1A1B;' : ''}background:${anneau(l.map(x => x.m))}" aria-label="${i + 1} ${nom}, ${l.length} sur 5"><span>${i + 1}</span></button>` : `<button disabled>${i + 1}</button>`; }).join('')}</section>
  <p class="doux" style="font-size:14px">Une part par pote. Centre noir : vous étiez cinq.</p>
  <section class="pan nb"><div><b>${tout.filter(([, l]) => l.length === 5).length}</b>jours à cinq</div>${S.membres.map(m => `<div style="--g:${GENS[m.id]}"><b>${tout.filter(([, l]) => l.some(p => p.m === m.id)).length}</b>${esc(m.prenom)}</div>`).join('')}</section>
  <section><div class="ligne" style="margin-bottom:10px"><h2>L'année</h2><span class="mono">${Math.max(0, Math.min(365, ecart(C.debut, S.jour) + 1))} / 365</span></div><div class="annee">${Array.from({ length: 12 }, (_, m) => { const a = new Date(Date.UTC(+C.debut.slice(0, 4), +C.debut.slice(5, 7) - 1 + m, 1)).toISOString().slice(0, 10), len = new Date(Date.UTC(+a.slice(0, 4), +a.slice(5, 7), 0)).getUTCDate();
    return `<div><span class="mono">${dit(a, { month: 'narrow' })}</span>${Array.from({ length: len }, (_, d) => { const j = plus(a, d), n = (o[j] || []).length; return `<b style="${j > S.jour ? 'background:#F1EDEE' : n ? 'background:' + GRIS[n] : 'border:1px solid #A89DA0'}"></b>`; }).join('')}</div>`; }).join('')}</div><p class="doux" style="font-size:14px;margin-top:10px">Plus c'est noir, plus vous étiez nombreux.</p></section>`;
}

// ---- Récap ----
function palmares() {
  const l = jeu(), par = id => l.filter(p => p.m === id), max = f => S.membres.map(m => [m, f(par(m.id), m)]).filter(x => x[1] != null && x[1] > 0).sort((a, b) => b[1] - a[1])[0];
  const min = p => { const d = new Date(p.h), k = d.getHours() * 60 + d.getMinutes(); return k < 240 ? k + 1440 : k; }, moy = a => { const x = a.filter(p => !p.k); return x.length ? x.reduce((s, p) => s + min(p), 0) / x.length : null; };
  const h = m => String(Math.floor(m / 60) % 24).padStart(2, '0') + ' h ' + String(Math.round(m) % 60).padStart(2, '0'), pl = (n, t) => `${n} ${t}${n > 1 ? 's' : ''}`, a = [];
  const add = (nom, r, t) => r && a.push([nom, r[0], t(r[1])]), nb = k => x => x.reduce((s, p) => s + Object.values(p.s).filter(t => t === k).length, 0);
  add('Le pilier', max(x => x.length), n => pl(n, 'photo') + ' postée' + (n > 1 ? 's' : ''));
  add('Le lève-tôt', max(x => moy(x) == null ? null : 2000 - moy(x)), n => 'Photo à ' + h(2000 - n) + ' en moyenne');
  add('Dernière minute', max(x => moy(x)), n => 'Photo à ' + h(n) + ' en moyenne');
  add('La légende', max(nb('legende')), n => pl(n, 'tampon') + ' Légende'); add('Dossier ambulant', max(nb('dossier')), n => pl(n, 'tampon') + ' Dossier');
  return a;
}
function vueRecap() {
  const o = parJour(), s = serie(), pleins = Object.values(o).filter(l => l.length === 5).length, prix = palmares(), dos = jeu().filter(p => Object.values(p.s).filter(t => t === 'dossier').length >= 2 && (p.j < S.jour || mienne(S.jour))).slice(-12).reverse();
  // Un grand 5 fait de 365 points : trois barres de 21 sur 5 et deux montants de 5 sur 5
  let k = 0, pts = ''; for (let y = 0; y < 25; y++) for (let x = 0; x < 21; x++) {
    if ((y > 4 && y < 10 && x > 4) || (y > 14 && y < 20 && x < 16)) { pts += '<span></span>'; continue; }
    const j = plus(C.debut, k++), n = (o[j] || []).length; pts += `<span><b style="${j > S.jour ? 'width:35%;background:#D8D0D2' : n === 5 ? 'width:86%;background:' + anneau([1, 2, 3, 4, 5]) : n ? `width:${38 + n * 8}%;background:#93888B` : 'width:46%;border:1px solid #A89DA0'}"></b></span>`; }
  const court = j => dit(j, { day: '2-digit', month: '2-digit', year: '2-digit' });
  return `<header><span class="mono">${court(C.debut)} au ${court(FIN)}</span><h1 style="font-size:29px;margin-top:8px">Notre année à cinq</h1></header>
  <div><div class="cinq" role="img" aria-label="Un grand 5 fait de 365 points, un par jour">${pts}</div><p class="mono" style="text-align:center;margin-top:12px">un point = un jour</p></div>
  <section class="pan nb"><div><b>${pleins}</b>jours à cinq</div><div style="--g:#A83A24"><b>${s.best}</b>série record</div><div style="--g:#1F4D3A"><b>${jeu().length}</b>photos</div></section>
  <button class="btn" data-a="film" ${jeu().length ? '' : 'disabled'}>${ico('play')}Le film de l'année</button>
  ${prix.length ? `<section class="pan"><h2 style="margin-bottom:4px">Le palmarès</h2>${prix.map(([n, m, t]) => `<div class="prix"><b>${n}</b><span class="gagnant">${collee(m.id, 'petite')}<span class="nom" style="--g:${GENS[m.id]}">${esc(m.prenom)}</span></span><p class="doux">${t}</p></div>`).join('')}</section>` : ''}
  <section><h2>Les dossiers</h2>${dos.length ? `<div class="dossiers">${dos.map((p, i) => pola(p, i)).join('')}</div>` : ''}<p class="doux" ${dos.length ? '' : 'style="margin-top:8px"'}>Une photo tamponnée « Dossier » par deux potes finit ici.</p></section>`;
}

// ---- Réglages ----
function vueMoi() {
  const m = gars(S.moi), n = notif || {}, refus = n.accord === 'denied';
  return `<header class="ligne"><h1 style="font-size:32px">${esc(m.prenom)}</h1>${collee(S.moi, 'moyenne') || rang([S.moi], '48px')}</header>
  <section class="pan"><h2>Notifications</h2><ul class="etat">
    ${B.ios ? `<li class="${n.installe ? 'ok' : 'ko'}">App posée sur l'écran d'accueil</li>` : ''}<li class="${n.accord === 'granted' ? 'ok' : refus ? 'ko' : ''}">${refus ? 'Bloquées dans les réglages du téléphone' : 'Autorisées sur ce téléphone'}</li><li class="${n.branche ? 'ok' : ''}">Téléphone relié au serveur</li></ul>
    ${B.ios && !n.installe ? '<p>Sur iPhone, les notifs marchent seulement depuis l\'icône : bouton Partager, puis « Sur l\'écran d\'accueil ».</p>' : n.possible === false ? '<p>Ce navigateur ne gère pas les notifs. Essaie avec Chrome ou Safari.</p>' : n.branche ? `<div class="ligne"><button class="btn sec" data-a="tester">M'envoyer un test</button><button class="lien" data-a="couper">Couper</button></div>` : `<button class="btn" data-a="activer" ${refus ? 'disabled' : ''}>Activer les notifs</button>`}
    <p class="erreur" id="err" role="alert">${esc(erreur || (n.souci ? 'Ton téléphone ne répond pas pour les notifs. Touche « Activer les notifs » pour réparer. (' + n.souci + ')' : ''))}</p>
    <label class="champ" for="r1">Me rappeler si je n'ai pas posté<select class="texte" id="r1" data-r="rappel"><option value="">jamais</option>${['12:00', '16:00', '18:00', '19:00', '20:00', '21:00', '22:00', '23:00'].map(h => `<option ${m.rappel === h ? 'selected' : ''}>${h}</option>`).join('')}</select></label>
    <label class="champ" for="r2">Quand un pote poste<input type="checkbox" id="r2" data-r="notif_photo" ${m.notif_photo ? 'checked' : ''}></label><label class="champ" for="r3">Quand on tamponne ma photo<input type="checkbox" id="r3" data-r="notif_tampon" ${m.notif_tampon ? 'checked' : ''}></label>
    <p class="doux" style="font-size:14px">Tu reçois toujours les relances et « Cinq sur cinq ». Rien ne sonne entre minuit et 8 h 30.</p></section>
  ${REEL ? '<button class="lien" data-a="sortir">Me déconnecter</button>' : ''}`;
}

// ---- Entrée ----
function vueEntree() {
  const dessin = `<div style="padding:24px 0 4px">${rang([1, 2, 3, 4, 5], '150px', '<b class="tit" style="font-size:44px">5</b>')}</div>`;
  if (etat === 'place') return `<h1>Ta place</h1><p>Choisis ton prénom et entre le code de la bande.</p><form id="fplace" class="pile-v"><div class="choix">${places.map(p => `<label class="place" style="--g:${GENS[p.id]}"><input type="radio" name="p" value="${p.id}" ${p.libre ? '' : 'disabled'} required> ${esc(p.prenom)}${p.libre ? '' : ' (prise)'}</label>`).join('')}</div><input class="texte" id="code" placeholder="Code de la bande" aria-label="Code de la bande" autocapitalize="characters" autocomplete="off" required><button class="btn">Prendre ma place</button><p class="erreur" role="alert">${esc(erreur)}</p></form><button class="lien" data-a="sortir">Changer de compte</button>`;
  if (B.ios && !B.installe) return `${dessin}<h1>365 à cinq</h1><p>Avant de te connecter, pose l'app sur ton écran d'accueil. Sans ça, pas de notifs sur iPhone.</p><section class="pan"><p>1. Touche le bouton Partager de Safari.<br>2. Choisis « Sur l'écran d'accueil ».<br>3. Ouvre l'app depuis la nouvelle icône.</p></section><button class="lien" data-a="quandmeme">Continuer sans notifs</button>`;
  return `${dessin}<h1>365 à cinq</h1><p>Une photo par jour, cinq potes, un an.</p><form id="fco" class="pile-v"><input class="texte" type="email" id="mail" placeholder="Email" aria-label="Email" autocomplete="email" required><input class="texte" type="password" id="mdp" minlength="6" placeholder="Mot de passe" aria-label="Mot de passe" autocomplete="${mode === 'entrer' ? 'current' : 'new'}-password" required><button class="btn">${mode === 'entrer' ? 'Me connecter' : 'Créer mon compte'}</button><p class="erreur" role="alert">${esc(erreur)}</p></form><button class="lien" data-a="mode">${mode === 'entrer' ? "Première fois ? Créer un compte" : "J'ai déjà un compte"}</button>`;
}

function rendre() {
  const pret = etat === 'ok';
  $('#demo').innerHTML = REEL || !S ? '' : `<label for="qui">Démo, je suis</label><select id="qui">${S.membres.map(m => `<option value="${m.id}" ${m.id === S.moi ? 'selected' : ''}>${m.prenom}</option>`).join('')}</select><button data-a="simule">Un pote poste</button>`;
  $('#tel').style.setProperty('--moi', pret ? GENS[S.moi] : '#1E1A1B');
  $('#vue').innerHTML = pret ? { jour: vueJour, cal: vueCal, recap: vueRecap, moi: vueMoi }[vue]() : etat ? vueEntree() : '';
  $('#nav').hidden = !pret; $('#nav').style.display = pret ? '' : 'none';
  $('#nav').innerHTML = [['jour', "Aujourd'hui"], ['cal', 'Calendrier'], ['recap', 'Récap'], ['moi', 'Moi']].map(([v, t]) => `<button data-a="vue" data-v="${v}" ${vue === v ? 'aria-current="page"' : `aria-label="${t}"`}>${ico(v)}<span>${t}</span></button>`).join('');
  if (pret) dernier = new Set(S.photos.map(p => p.id));
  chargerImages(); brancherRails();
}
async function maj(force) {
  if (etat !== 'ok') return;
  try { const avant = JSON.stringify(S), d = await B.charger(S ? plus(S.jour, -8) : '2020-01-01'); if (!d) return; S = d;
    if (navigator.clearAppBadge) navigator.clearAppBadge().catch(() => {});
    if (force || (avant !== JSON.stringify(S) && vue !== 'moi')) { const y = $('#app').scrollTop; rendre(); $('#app').scrollTop = y; } } catch (e) { if (force) message('Oups', e.message); }
}
let tMsg; function message(t, c) { const p = $('#push'); p.innerHTML = `<img src="icones/192.png" alt=""><div><b>${esc(t)}</b>${esc(c || '')}</div>`; p.classList.add('vu'); clearTimeout(tMsg); tMsg = setTimeout(() => p.classList.remove('vu'), 4200); }

// ---- Plein écran ----
let retour = null;
function ouvrir(h) { if (!$('#sur').innerHTML) retour = document.activeElement; $('#sur').innerHTML = `<div class="plein-ecran" role="dialog" aria-modal="true" tabindex="-1"><div>${h}</div></div>`; $('.plein-ecran').focus(); chargerImages(); brancherRails(); }
function fermer() { $('#sur').innerHTML = ''; if (film) clearTimeout(film.t); film = null; if (brouillon) URL.revokeObjectURL(brouillon.src); brouillon = null; if (retour && retour.isConnected) retour.focus({ preventScroll: true }); }
const croix = '<button class="rond" data-a="fermer" aria-label="Fermer">' + ico('x') + '</button>';
function voir(id) {
  const p = S.photos.find(x => x.id === id); if (!p) return fermer(); const g = gars(p.m), e = Object.entries(p.s), a = p.m === S.moi;
  ouvrir(`<div class="ligne"><h2>${esc(long(p.j))}</h2>${croix}</div><div class="pola" style="--g:${GENS[p.m]};--r:-.8deg"><div class="cadre">${img(p.c, p.l || 'Photo de ' + g.prenom)}</div><div class="pied"><span class="ligne"><b>${esc(g.prenom)}</b><span class="mono">${p.k ? 'joker' : heure(p.h)}</span></span>${p.l ? `<span style="font-size:16px">${esc(p.l)}</span>` : ''}</div>${collee(p.m, 'coin')}</div>
  ${e.length ? `<div class="choix">${e.map(([m, t]) => `<span style="text-align:center;font-size:13px">${tampon(t)}<br>${esc(gars(+m).prenom)}</span>`).join('')}</div>` : a ? '<p class="doux" style="text-align:center">Pas encore de tampon.</p>' : ''}
  ${a ? (p.j === S.jour ? `<div class="ligne" style="justify-content:center;gap:24px"><button class="lien" data-a="prendre" data-v="${p.j}">Changer la photo</button><button class="lien" data-a="supprimer" data-v="${p.id}">Retirer</button></div>` : '') : `<div><p style="text-align:center;margin-bottom:10px;font-weight:600">Ton tampon</p><div class="choix">${Object.entries(TAMPONS).map(([k, t]) => `<button class="tampon" data-a="tamponner" data-v="${p.id}:${k}" aria-pressed="${p.s[S.moi] === k}">${t}</button>`).join('')}</div></div>`}`);
}
function ouvrirJour(j) { if (j === S.jour && !mienne(j)) { vue = 'jour'; rendre(); $('#app').scrollTop = 0; return; } const l = du(j);
  ouvrir(`<div class="ligne"><div><h2 style="font-size:21px">${esc(long(j))}</h2><p class="doux" style="margin-top:4px">Jour ${ecart(C.debut, j) + 1}, ${l.length ? l.length + ' sur 5' : 'personne ce jour-là'}</p></div>${croix}</div>${plateau(j)}
  <div class="ligne" style="margin-top:auto"><button class="rond" data-a="ouvrir" data-v="${plus(j, -1)}" aria-label="Jour d'avant" ${j > C.debut ? '' : 'disabled'}>${ico('g')}</button>${l.length ? `<button class="btn sec" data-a="planche" data-v="${j}">Faire la planche</button>` : ''}<button class="rond" data-a="ouvrir" data-v="${plus(j, 1)}" aria-label="Jour d'après" ${j < S.jour ? '' : 'disabled'}>${ico('d')}</button></div>`); }
async function reduire(f) {
  const src = URL.createObjectURL(f), i = new Image(); i.src = src; try { await i.decode(); } catch (e) { throw new Error("Cette image ne s'ouvre pas, essaies-en une autre"); }
  const k = Math.min(1, 1440 / Math.max(i.naturalWidth, i.naturalHeight)), c = document.createElement('canvas'); c.width = Math.round(i.naturalWidth * k); c.height = Math.round(i.naturalHeight * k);
  c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); URL.revokeObjectURL(src); let q = .82, b; // vise 350 Ko : une année à cinq doit tenir dans le Go gratuit
  do { b = await new Promise(r => c.toBlob(r, 'image/jpeg', q)); q -= .1; } while (b.size > 350000 && q > .35);
  const m = document.createElement('canvas'); m.width = 3; m.height = 1; const x = m.getContext('2d'); x.drawImage(c, 0, 0, 3, 1); const d = x.getImageData(0, 0, 3, 1).data;
  return { blob: b, teintes: [0, 4, 8].map(o => '#' + [d[o], d[o + 1], d[o + 2]].map(v => v.toString(16).padStart(2, '0')).join('')).join(',') };
}
function composer(jour, r) { const ex = mienne(jour); brouillon = { jour, ...r, src: URL.createObjectURL(r.blob) };
  ouvrir(`<div class="ligne"><h2>${jour < S.jour ? 'Ton joker pour hier' : 'Ta photo du jour'}</h2>${croix}</div><form id="fphoto" class="pile-v"><div class="pola" style="--g:${GENS[S.moi]};--r:-1deg"><div class="cadre"><img src="${brouillon.src}" alt="Ta photo"></div><div class="pied"><b class="tit" style="font-size:13px">${esc(gars(S.moi).prenom)}</b><input id="leg" class="legende" maxlength="80" value="${esc(ex ? ex.l : '')}" placeholder="Un mot dessous ?" aria-label="Légende"></div></div>
  <button class="btn">${ex ? 'Remplacer ma photo' : 'Poster ma photo'}</button><p class="erreur" id="err" role="alert"></p></form>`); }

// ---- Film ----
function lancerFilm() { const o = parJour(); if (!mienne(S.jour)) delete o[S.jour]; const jours = Object.keys(o).sort(); if (!jours.length) return; film = { o, jours, i: 0, joue: true };
  ouvrir(`<div class="ligne"><h2 id="fj"></h2>${croix}</div><div id="fe" class="ecran"></div><p id="fl" style="text-align:center;min-height:46px;font-weight:600"></p><div class="ligne"><button class="rond" data-a="pause" id="fp" aria-label="Pause">${ico('pause')}</button><input type="range" id="fr" min="0" max="${jours.length - 1}" value="0" aria-label="Avancer dans l'année"></div>`); imageFilm(); }
async function imageFilm() { const f = film; if (!f) return; const j = f.jours[f.i], l = f.o[j]; clearTimeout(f.t);
  const pr = k => Promise.all((f.o[f.jours[k]] || []).map(async p => srcs[p.c] ||= await B.url(p.c).catch(() => ''))); await pr(f.i); if (film !== f || f.jours[f.i] !== j) return; pr(f.i + 1);
  $('#fj').textContent = 'Jour ' + (ecart(C.debut, j) + 1); $('#fr').value = f.i; $('#fe').className = 'ecran n' + l.length; $('#fe').innerHTML = l.map(p => srcs[p.c] ? `<img src="${esc(srcs[p.c])}" alt="Photo de ${esc(gars(p.m).prenom)}" style="--g:${GENS[p.m]}">` : '<span></span>').join('');
  const leg = l.filter(p => p.l).sort((a, b) => Object.keys(b.s).length - Object.keys(a.s).length)[0]; $('#fl').textContent = leg ? leg.l : '';
  if (f.joue) f.t = setTimeout(() => { if (f.i < f.jours.length - 1) { f.i++; imageFilm(); } else pauseFilm(); }, 1100); }
function pauseFilm() { film.joue = !film.joue; if (film.joue && film.i === film.jours.length - 1) film.i = 0; $('#fp').innerHTML = ico(film.joue ? 'pause' : 'play'); $('#fp').ariaLabel = film.joue ? 'Pause' : 'Lecture'; film.joue ? imageFilm() : clearTimeout(film.t); }

// ---- Planche à partager ----
let planche = null;
async function fairePlanche(j) {
  ouvrir(`<div class="ligne"><h2>La planche</h2>${croix}</div><p>Je colle les photos…</p>`); await Promise.all(['700 64px Unbounded', '600 30px Manrope'].map(x => document.fonts.load(x).catch(() => {})));
  const l = du(j), c = document.createElement('canvas'); c.width = 1080; c.height = 1350; const x = c.getContext('2d'), n = ecart(C.debut, j) + 1;
  x.fillStyle = '#fff'; x.fillRect(0, 0, 1080, 1350); x.fillStyle = '#1E1A1B'; x.font = '700 76px Unbounded,sans-serif'; x.fillText(n > 0 ? 'Jour ' + n : 'Échauffement', 60, 128); x.fillStyle = '#5E5558'; x.font = '600 32px Manrope,sans-serif'; x.fillText(long(j), 63, 182);
  for (let i = 0; i < 5; i++) { x.beginPath(); x.lineWidth = 20; x.strokeStyle = l.some(p => p.m === i + 1) ? GENS[i + 1] : '#E6E0E1'; x.arc(960, 122, 50, (i * 72 - 123) * Math.PI / 180, (i * 72 - 57) * Math.PI / 180); x.stroke(); }
  const P = { 1: [[540, 750, 780]], 2: [[300, 640, 500], [780, 840, 500]], 3: [[290, 510, 450], [790, 540, 450], [540, 1040, 450]], 4: [[290, 480, 420], [790, 500, 420], [290, 1030, 420], [790, 1050, 420]], 5: [[290, 500, 440], [790, 510, 440], [190, 1050, 316], [540, 1070, 316], [890, 1050, 316]] }[l.length];
  for (let i = 0; i < l.length; i++) { const p = l[i], [cx, cy, w] = P[i], b = w * .03, iw = w - 2 * b, ih = iw * 1.1, bas = w * .17, h = ih + b + bas, im = new Image(); im.src = srcs[p.c] ||= await B.url(p.c); await im.decode().catch(() => {});
    x.save(); x.translate(cx, cy); x.rotate(tilt(p.id + i) * .017); x.shadowColor = '#1e1a1b40'; x.shadowBlur = 30; x.shadowOffsetY = 14; x.fillStyle = GENS[p.m]; x.fillRect(-w / 2, -h / 2, w, h); x.shadowColor = 'transparent';
    const a = im.naturalWidth / im.naturalHeight || 1, sw = a > iw / ih ? im.naturalHeight * iw / ih : im.naturalWidth, sh = a > iw / ih ? im.naturalHeight : im.naturalWidth * ih / iw;
    if (im.naturalWidth) x.drawImage(im, (im.naturalWidth - sw) / 2, (im.naturalHeight - sh) / 2, sw, sh, -iw / 2, -h / 2 + b, iw, ih);
    const y = h / 2 - bas; x.fillStyle = '#fff'; x.font = `700 ${w * .062}px Unbounded,sans-serif`; x.fillText(gars(p.m).prenom, -iw / 2 + 4, y + bas * .45); x.font = `600 ${w * .056}px Manrope,sans-serif`; let t = p.l; if (x.measureText(t).width > iw - 8) { while (t && x.measureText(t + '…').width > iw - 8) t = t.slice(0, -1); t += '…'; } x.fillText(t, -iw / 2 + 4, y + bas * .84); x.restore(); }
  const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', .9)); if (!$('.plein-ecran')) return; planche = new File([blob], `365-a-cinq-${j}.jpg`, { type: 'image/jpeg' }); const u = URL.createObjectURL(blob), part = REEL && navigator.canShare && navigator.canShare({ files: [planche] });
  ouvrir(`<div class="ligne"><h2>La planche</h2>${croix}</div><img src="${u}" alt="Planche du jour avec les photos de la bande" style="width:100%;display:block">${part ? '<button class="btn" data-a="partager">Envoyer</button>' : REEL ? `<a class="btn" href="${u}" download="${planche.name}">Enregistrer</a>` : '<p>Dans la vraie app, un bouton l\'envoie directement sur WhatsApp ou ailleurs.</p>'}`);
}

// ---- Gestes ----
const prendre = j => { $('#photo').dataset.jour = j; $('#photo').value = ''; $('#photo').click(); };
const G = {
  vue: async v => { vue = v; erreur = ''; rendre(); if (v === 'moi') { notif = await B.etatNotif(); if (vue === 'moi') rendre(); } $('#app').scrollTop = 0; }, mois: v => { const d = new Date(moisVu + '-01'); d.setUTCMonth(d.getUTCMonth() + +v); moisVu = d.toISOString().slice(0, 7); rendre(); },
  prendre, voir: v => voir(+v), cache: () => message('Pas si vite', 'Poste ta photo pour voir celles des autres.'), ouvrir: ouvrirJour, fermer, film: lancerFilm, pause: pauseFilm, planche: fairePlanche,
  puce: (v, b) => allerA(b.closest('.puces').previousElementSibling, +v, true),
  scene: v => { const [k, j] = v.split(':'), dessus = !!$('#sur').innerHTML; scene = k; try { localStorage.setItem('365-scene', k); } catch (e) { /* le choix ne sera pas retenu */ } rendre(); if (dessus) ouvrirJour(j); },
  relancer: async v => { const g = gars(+v); if (!g.inscrit) return message(g.prenom + " n'est pas encore inscrit", 'Envoie-lui le lien et le code.'); await B.relancer(+v); message(g.prenom + ' est relancé', 'Il reçoit une notif.'); await maj(true); },
  tamponner: async v => { const [i, t] = v.split(':'), p = S.photos.find(x => x.id === +i), nv = p.s[S.moi] === t ? null : t; await B.tamponner(+i, nv); if (nv) p.s[S.moi] = nv; else delete p.s[S.moi]; rendre(); voir(+i); },
  supprimer: async (v, b) => { if (!b.dataset.sur) { b.dataset.sur = 1; b.textContent = 'Sûr ? Retirer'; return; } await B.supprimer(+v); fermer(); await maj(true); },
  partager: () => navigator.share({ files: [planche] }).catch(() => {}),
  activer: async () => { try { await B.activer(); erreur = ''; } catch (e) { erreur = e.message; } notif = await B.etatNotif(); rendre(); }, couper: async () => { await B.couper(); notif = await B.etatNotif(); rendre(); }, tester: async () => { await B.tester(); if (REEL) message('Test envoyé', 'La notif arrive dans quelques secondes.'); },
  sortir: async () => { await B.sortir(); location.reload(); }, mode: () => { mode = mode === 'entrer' ? 'creer' : 'entrer'; erreur = ''; rendre(); }, quandmeme: () => { B.installe = true; rendre(); },
  simule: async () => { if (!await B.arrive()) message('Tout le monde est là', 'Change de pote pour voir son côté.'); }
};
document.addEventListener('click', async e => { const b = e.target.closest('[data-a]'); if (!b || b.disabled) return; try { await G[b.dataset.a](b.dataset.v, b); } catch (x) { message('Oups', x.message); } });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && $('#sur').innerHTML) fermer(); });
document.addEventListener('input', e => { if (e.target.id === 'fr' && film) { film.i = +e.target.value; imageFilm(); } });
document.addEventListener('change', async e => { const t = e.target;
  try {
    if (t.id === 'qui') { B.incarner(+t.value); dernier = null; await maj(true); if (vue === 'moi') rendre(); }
    if (t.dataset.r) await B.regler({ [t.dataset.r]: t.type === 'checkbox' ? t.checked : t.value || null }).then(() => maj());
    if (t.id === 'photo' && t.files[0]) composer(t.dataset.jour, await reduire(t.files[0]));
  } catch (x) { message('Oups', x.message); } });
document.addEventListener('submit', async e => { e.preventDefault(); const b = e.target.querySelector('.btn'), id = e.target.id; b.disabled = true; const err = e.target.querySelector('.erreur');
  try {
    if (id === 'fphoto') { await B.poster({ jour: brouillon.jour, blob: brouillon.blob, teintes: brouillon.teintes, legende: $('#leg').value.trim() }); fermer(); vue = 'jour'; await maj(true); $('#app').scrollTop = 0; }
    if (id === 'fco') { await B[mode === 'entrer' ? 'connecter' : 'inscrire']($('#mail').value.trim(), $('#mdp').value); erreur = ''; await demarrer(); }
    if (id === 'fplace') { await B.rejoindre(+new FormData(e.target).get('p'), $('#code').value); erreur = ''; await demarrer(); vue = 'moi'; notif = await B.etatNotif(); rendre(); }
  } catch (x) { if (err) err.textContent = x.message; else message('Oups', x.message); }
  if (b.isConnected) b.disabled = false; });
B.onmaj = () => maj(); B.onnotif = message;

async function demarrer() {
  try { etat = await B.boot(); if (etat === 'place') places = await B.places(); if (etat === 'ok') S = await B.charger('2020-01-01'); }
  catch (e) { $('#vue').innerHTML = `<h1>Pas de réseau</h1><p>${esc(e.message)}</p><button class="btn" onclick="location.reload()">Réessayer</button>`; return; }
  rendre(); if (etat === 'ok') B.tetes().then(t => { T = t; if (Object.keys(t).length && !(vue === 'moi' && document.activeElement?.dataset.r)) { const y = $('#app').scrollTop; rendre(); $('#app').scrollTop = y; } }).catch(() => {});
}
demarrer();
}
