{
const C = window.CONFIG, REEL = !!(C.url && C.cle), $ = s => document.querySelector(s);
const esc = t => String(t ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const VERSION = '3'; // à changer en même temps que version.json : les téléphones se mettent à jour tout seuls
const ICO = {
  jour: '<circle cx="12" cy="12" r="4"/><path d="M12 3v1.5M12 19.5V21M3 12h1.5M19.5 12H21M5.6 5.6l1.1 1.1M17.3 17.3l1.1 1.1M5.6 18.4l1.1-1.1M17.3 6.7l1.1-1.1"/>', cal: '<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  recap: '<circle cx="12" cy="12" r="8.5" stroke-dasharray="7.7 2.98"/>', photo: '<path d="M3.5 8.5A1.5 1.5 0 0 1 5 7h2.2l1.6-2.2h6.4L16.8 7H19a1.5 1.5 0 0 1 1.5 1.5v9A1.5 1.5 0 0 1 19 19H5a1.5 1.5 0 0 1-1.5-1.5z"/><circle cx="12" cy="12.8" r="3.3"/>', cloche: '<path d="M6 16v-5a6 6 0 0 1 12 0v5l1.5 2h-15zM10 21h4"/>', verrou: '<rect x="5" y="11" width="14" height="9.5" rx="2.5"/><path d="M8.5 11V8a3.5 3.5 0 0 1 7 0v3"/>', plus: '<path d="M12 5v14M5 12h14"/>',
  tourner: '<path d="M4 9a8 8 0 0 1 14-3l2 2M20 3v5h-5M20 15a8 8 0 0 1-14 3l-2-2M4 21v-5h5"/>', galerie: '<rect x="3.5" y="4.5" width="17" height="15" rx="3"/><path d="M4 16l5-5 5 5 2.500-2.500L20 17"/>', miroir: '<path d="M12 3v18M9 7l-5 10h5zM15 7l5 10h-5z"/>', moi: '<circle cx="12" cy="8" r="4"/><path d="M4 21q0-8 8-8t8 8"/>',
  crayon: '<path d="M4 20l1-4L16.500 4.500l3 3L8 19z"/>',
  x: '<path d="M5 5l14 14M19 5L5 19"/>', g: '<path d="M15 4l-8 8 8 8"/>', d: '<path d="M9 4l8 8-8 8"/>', pause: '<path d="M8 5v14M16 5v14"/>', play: '<path d="M7 4l13 8-13 8z"/>' };
const ico = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${ICO[n]}</svg>`;
const B = REEL ? creerServeur(C) : creerDemo();
let S = null, vue = 'jour', etat = '', moisVu = null, dernier = null, srcs = {}, notif = null, brouillon = null, film = null, places = [], erreur = '', mode = 'entrer', scene = 'cercle', rangRail = 0, T = {}, recap = 'mois', moisR = null, revenir = null, choisis = new Set();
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
// ---- Stickers : la bande choisit les siens, plusieurs par photo ----
const stick = id => S.stickers.find(x => x.id === id) || { id, emoji: '🏷️', nom: id };
const actifs = () => S.stickers.filter(x => x.actif);
const poses = p => { const o = {}; for (const [m, t] of p.e) (o[t] ||= []).push(m); return Object.entries(o).sort((a, b) => b[1].length - a[1].length); };
const pastille = t => `<span class="colle" role="img" aria-label="${esc(stick(t).nom)}">${esc(stick(t).emoji)}</span>`;
const puceStick = (x, attr, on, suite = '') => `<button type="button" class="tampon" ${attr} aria-pressed="${on}"><i>${esc(x.emoji)}</i>${esc(x.nom)}${suite}</button>`;
// NSFW : flouté tant qu'on n'a pas ouvert la photo, et jamais dans l'affiche, la planche ou les photos du mois
const chaud = p => p.e.some(([, t]) => t === 'nsfw');
const DEFAUT = [['voyage', '✈️', 'Voyage'], ['sport', '⚽', 'Sport'], ['nsfw', '🔞', 'NSFW'], ['dossier', '📁', 'Dossier'], ['bg', '😎', 'BG']];
const ranger = d => { if (!d) return d; d.stickers ||= DEFAUT.map(([id, emoji, nom]) => ({ id, emoji, nom, actif: true })); for (const p of d.photos) p.e ||= Object.entries(p.s).map(([m, t]) => [+m, t]); return d; };
// Les photos que j'ai le droit de regarder (celles du jour restent cachées tant que je n'ai pas posté)
const vues = () => S.photos.filter(p => p.j < S.jour || p.m === S.moi || mienne(S.jour));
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
  const g = gars(p.m), st = poses(p);
  return `<button class="pola" data-a="${cache ? 'cache' : 'voir'}" data-v="${p.id}" style="--g:${GENS[p.m]};--r:${tilt(p.id + i)}deg" aria-label="${esc(cache ? 'Photo de ' + g.prenom + ', cachée' : 'Voir la photo de ' + g.prenom)}">
  <div class="cadre ${cache ? 'cache' : chaud(p) ? 'chaud' : ''}" ${cache ? `style="${flou(p.t)};color:#fff"` : ''}>${cache ? `<div>${ico('verrou')}Poste la tienne pour voir celle de ${esc(g.prenom)}</div>` : img(p.c, p.l || 'Photo de ' + g.prenom)}${st.length && !cache ? `<div class="pile">${st.slice(0, 3).map(([t]) => pastille(t)).join('')}</div>` : ''}</div>${collee(p.m, 'coin')}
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
    const c = cacher(p); return `<button class="bulle ${neuf(p)}" style="${pos}" data-a="${c ? 'cache' : 'voir'}" data-v="${p.id}" aria-label="Photo de ${esc(m.prenom)}${c ? ', cachée' : ''}"><span class="rond-photo ${!c && chaud(p) ? 'chaud' : ''}" ${c ? `style="${flou(p.t)};color:#fff"` : ''}>${c ? ico('verrou') : img(p.c, p.l || 'Photo de ' + m.prenom)}</span>${collee(m.id, 'bord b' + i)}${nom}</button>`; }).join('')}</div>`;
  return bascule + `<div class="rail" tabindex="0" role="group" aria-label="Photos des cinq">${S.membres.map((m, i) => { const p = l.find(x => x.m === m.id); if (p) return `<div class="${neuf(p)}">${pola(p, i, cacher(p))}</div>`;
    const [g, t, ic] = absent(m, j); return `<div><button class="pola" style="--g:${GENS[m.id]};--r:${tilt(m.id * 3)}deg" ${geste(m, g)}><div class="cadre vide"><div>${collee(m.id, 'grise grande') || `<span class="plus">${ico(ic)}</span>`}${t}</div></div><div class="pied"><span class="ligne"><b>${esc(m.prenom)}</b><span class="mono">--:--</span></span></div></button></div>`; }).join('')}</div>
  <div class="puces">${S.membres.map((m, i) => `<button data-a="puce" data-v="${i}" aria-label="Aller à ${esc(m.prenom)}" ${i === rangRail ? 'aria-current="true"' : ''}><i style="--g:${GENS[m.id]};--b:${l.some(p => p.m === m.id) ? GENS[m.id] : '#fff'}"></i></button>`).join('')}</div>`;
}
const allerA = (r, i, doux) => { const c = r.children[i]; r.scrollTo({ left: c.offsetLeft - (r.clientWidth - c.offsetWidth) / 2, behavior: doux ? 'smooth' : 'instant' }); };
function brancherRails() { document.querySelectorAll('.rail').forEach(r => { allerA(r, rangRail);
  r.onscroll = () => { const mid = r.scrollLeft + r.clientWidth / 2, i = [...r.children].reduce((b, c, k, t) => Math.abs(c.offsetLeft + c.offsetWidth / 2 - mid) < Math.abs(t[b].offsetLeft + t[b].offsetWidth / 2 - mid) ? k : b, 0);
    if (i !== rangRail) { rangRail = i; r.nextElementSibling.querySelectorAll('button').forEach((b, k) => k === i ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current')); } }; }); }
// Sur l'accueil : pousse à activer les notifs, puis montre l'heure du rappel
function invite() { const n = notif; if (!n || n.coupe) return '';
  if (!n.branche && (n.possible || B.ios)) return `<button class="invite" data-a="vue" data-v="moi">${ico('cloche')}<span><b>Active tes notifs</b>Sinon, pas de rappel pour ta photo.</span>${ico('d')}</button>`; return ''; }
const heureDite = h => h.replace(/^0/, '').replace(':', ' h ').replace(' h 00', ' h');
const ligneRappel = () => { const m = gars(S.moi); return notif && notif.branche ? `<button class="lien" data-a="vue" data-v="moi">${m.rappel ? 'Rappel à ' + heureDite(m.rappel) + (m.rappel2 ? ', puis ' + heureDite(m.rappel2) : '') : 'Aucun rappel : en choisir un'}</button>` : ''; };
function vueJour() {
  const j = S.jour, moi = mienne(j), n = ecart(C.debut, j) + 1, avant = n < 1, fini = j > FIN, hier = plus(j, -1), s = serie();
  return `<header class="ligne"><span class="marque">${rang([1, 2, 3, 4, 5], '22px')}365 à cinq</span><span class="mono">${dit(j, { day: '2-digit', month: '2-digit', year: '2-digit' })}</span></header>
  <div><div class="jour"><h1>${avant ? 'J−' + (1 - n) : fini ? 'Fini !' : 'Jour ' + n}</h1>${avant || fini ? '' : '<span class="mono">/ 365</span>'}</div><p class="doux" style="margin-top:7px">${avant ? 'Échauffement : ces photos ne comptent pas encore.' : fini ? 'Un an de photos. Direction le récap.' : s.cours > 1 ? s.cours + ' jours de suite à trois ou plus' : 'Il faut être trois pour lancer une série'}</p></div>
  ${fini ? '' : invite()}${plateau(j)}
  <div class="pile-v" style="gap:4px;margin-top:auto;align-items:center">${moi ? `<button class="btn sec" data-a="planche" data-v="${j}">Faire la planche du jour</button>` : fini ? '' : `<button class="btn" data-a="prendre" data-v="${j}">${ico('photo')}Prendre ma photo</button>${ligneRappel()}`}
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
function palmares(l = jeu()) {
  const par = id => l.filter(p => p.m === id), max = f => S.membres.map(m => [m, f(par(m.id), m)]).filter(x => x[1] != null && x[1] > 0).sort((a, b) => b[1] - a[1])[0];
  const min = p => { const d = new Date(p.h), k = d.getHours() * 60 + d.getMinutes(); return k < 240 ? k + 1440 : k; }, moy = a => { const x = a.filter(p => !p.k); return x.length ? x.reduce((s, p) => s + min(p), 0) / x.length : null; };
  const h = m => String(Math.floor(m / 60) % 24).padStart(2, '0') + ' h ' + String(Math.round(m) % 60).padStart(2, '0'), pl = (n, t) => `${n} ${t}${n > 1 ? 's' : ''}`, a = [];
  const add = (nom, r, t) => r && a.push([nom, r[0], t(r[1])]), nbS = k => x => x.reduce((s, p) => s + p.e.filter(([, t]) => t === k).length, 0), g = max(x => x.reduce((s, p) => s + p.e.filter(([m]) => m !== p.m).length, 0));
  add('Le pilier', max(x => x.length), n => pl(n, 'photo') + ' postée' + (n > 1 ? 's' : ''));
  add('Le lève-tôt', max(x => moy(x) == null ? null : 2000 - moy(x)), n => 'Photo à ' + h(2000 - n) + ' en moyenne');
  add('Dernière minute', max(x => moy(x)), n => 'Photo à ' + h(n) + ' en moyenne');
  for (const [k, titre] of [['bg', 'Le BG de la bande'], ['dossier', 'Dossier ambulant'], ['nsfw', 'À ne pas montrer']]) for (const x of S.stickers.filter(x => x.id === k)) add(titre, max(nbS(x.id)), n => pl(n, 'sticker') + ' ' + x.nom);
  if (g) a.push(['Le plus collé', g[0], pl(g[1], 'sticker') + ' reçu' + (g[1] > 1 ? 's' : '')]);
  return a;
}
const nb = n => n.toLocaleString('fr-FR'), dec = n => n.toLocaleString('fr-FR', { maximumFractionDigits: 1, minimumFractionDigits: 1 });
const nomMois = m => { const t = dit(m + '-01', { month: 'long' }); return t[0].toUpperCase() + t.slice(1); };
const listePrix = prix => prix.map(([n, m, t]) => `<div class="prix"><b>${esc(n)}</b><span class="gagnant">${collee(m.id, 'petite')}<span class="nom" style="--g:${GENS[m.id]}">${esc(m.prenom)}</span></span><p class="doux">${esc(t)}</p></div>`).join('');
const barres = (l, sur, suite) => S.membres.map(m => [m, l.filter(p => p.m === m.id).length]).sort((a, b) => b[1] - a[1]).map(([m, n]) => `<div class="barre"><span>${esc(m.prenom)}</span><div><b style="width:${sur ? Math.min(100, n / sur * 100) : 0}%;background:${GENS[m.id]}"></b></div><span>${n}${suite ? `<small>${suite(m)}</small>` : ''}</span></div>`).join('');
const colonnes = (v, noms, lib, titre) => { const m = Math.max(...v, 1); return `<div class="cols" style="grid-template-columns:repeat(${v.length},minmax(0,1fr))" role="img" aria-label="${esc(titre + ' : ' + v.map((x, i) => noms[i] + ' ' + lib(x)).join(', '))}">${v.map((x, i) => `<div title="${esc(noms[i] + ' : ' + lib(x))}"><small>${v.length > 12 ? (x === m ? lib(x) : '') : x ? lib(x) : ''}</small><b style="height:${x / m * 76}px"></b><i>${v.length > 12 ? (i % 6 ? '' : i + ' h') : noms[i][0].toUpperCase()}</i></div>`).join('')}</div>`; };
const tuiles = t => `<section class="pan nb">${t.map(([n, l]) => `<div><b>${n}</b>${l}</div>`).join('')}</section>`;
function comptes(l) { const o = {}; for (const p of l) for (const [t, qui] of poses(p)) (o[t] ||= { photos: 0, fois: 0 }, o[t].photos++, o[t].fois += qui.length); return Object.entries(o).sort((a, b) => b[1].photos - a[1].photos); }

function vueRecap() {
  const titre = { mois: 'Le récap', annee: 'Notre année à cinq', stats: 'En chiffres', albums: 'Les albums' }[recap];
  return `<header><h1 style="font-size:29px">${titre}</h1></header>
  <div class="bascule quatre" role="group" aria-label="Partie du récap">${[['mois', 'Mois'], ['annee', 'Année'], ['stats', 'Stats'], ['albums', 'Albums']].map(([k, t]) => `<button data-a="volet" data-v="${k}" aria-pressed="${recap === k}">${t}</button>`).join('')}</div>
  ${{ mois: voletMois, annee: voletAnnee, stats: voletStats, albums: voletAlbums }[recap]()}`;
}

// ---- Le mois ----
const moisConnus = () => { const fin = (S.jour > FIN ? FIN : S.jour).slice(0, 7), a = [...S.photos.map(p => p.j.slice(0, 7)), fin].sort()[0], r = []; for (let d = a; d <= fin;) { r.push(d); const x = new Date(d + '-01'); x.setUTCMonth(x.getUTCMonth() + 1); d = x.toISOString().slice(0, 7); } return r; };
// Les photos du mois : les plus collées d'abord, deux par pote au début pour que tout le monde y soit
function choixMois(l, n = 9) { const t = l.filter(p => !chaud(p)).sort((a, b) => b.e.length - a.e.length || (a.h < b.h ? 1 : -1)), r = [], c = {}; for (const p of t) if ((c[p.m] = (c[p.m] || 0) + 1) <= 2 && r.length < n) r.push(p); for (const p of t) if (r.length < n && !r.includes(p)) r.push(p); return r; }
function bilan(m) {
  const l = S.photos.filter(p => p.j.startsWith(m)), o = {}; for (const p of l) (o[p.j] ||= []).push(p);
  const essai = m < C.debut.slice(0, 7), d1 = m + '-01', dern = plus(new Date(Date.UTC(+m.slice(0, 4), +m.slice(5), 1)).toISOString().slice(0, 10), -1), a = essai && l.length ? l.map(p => p.j).sort()[0] : d1 < C.debut && !essai ? C.debut : d1, z = [dern, S.jour, essai ? dern : FIN].sort()[0];
  let s = 0, best = 0; for (let j = a; j <= z; j = plus(j, 1)) { s = (o[j] || []).length >= 3 ? s + 1 : 0; best = Math.max(best, s); }
  return { l, passes: ecart(a, z) + 1, pleins: Object.values(o).filter(x => x.length === 5).length, best, essai, encours: z === S.jour && S.jour < dern };
}
function voletMois() {
  const M = moisConnus(); if (!M.includes(moisR)) moisR = M.at(-1); const i = M.indexOf(moisR), b = bilan(moisR), v = vues().filter(p => p.j.startsWith(moisR)), top = choixMois(v), st = comptes(v).slice(0, 5), prix = palmares(b.l);
  return `<div class="ligne"><button class="rond" data-a="moisrecap" data-v="${M[i - 1] || ''}" aria-label="Mois précédent" ${i ? '' : 'disabled'}>${ico('g')}</button><div style="text-align:center"><h2 style="font-size:24px">${nomMois(moisR)}</h2><span class="mono">${moisR.slice(0, 4)}${b.essai ? ', échauffement' : b.encours ? ', en cours' : ''}</span></div><button class="rond" data-a="moisrecap" data-v="${M[i + 1] || ''}" aria-label="Mois suivant" ${i < M.length - 1 ? '' : 'disabled'}>${ico('d')}</button></div>
  ${b.l.length ? `${top.length ? `<div class="mosaique ${top.length < 4 ? 'peu' : ''}">${top.map(p => `<button data-a="voir" data-v="${p.id}" style="--g:${GENS[p.m]}" aria-label="Photo de ${esc(gars(p.m).prenom)}, ${esc(long(p.j))}">${img(p.c, p.l || '')}${p.e.length ? pastille(poses(p)[0][0]) : ''}</button>`).join('')}</div>` : `<p class="doux">${v.length ? 'Que du NSFW ce mois-ci : tout est dans l\'album.' : 'Poste ta photo du jour pour voir celles des autres.'}</p>`}
  <div class="ligne"><button class="btn" data-a="film" data-v="m:${moisR}" ${v.length ? '' : 'disabled'}>${ico('play')}Le film</button><button class="btn sec" style="min-height:56px" data-a="affiche" data-v="${moisR}" ${top.length ? '' : 'disabled'}>L'affiche</button></div>
  ${tuiles([[nb(b.l.length), 'photos'], [b.pleins, 'jours à cinq'], [b.best, 'jours, série à trois ou plus']])}
  <section class="pan"><h2>Qui a posté</h2><p class="doux">Jours postés sur ${b.passes}</p>${barres(b.l, b.passes)}</section>
  ${st.length ? `<section class="pan"><h2 style="margin-bottom:6px">Les stickers du mois</h2>${st.map(([t, c]) => `<div class="prix"><b>${esc(stick(t).emoji)} ${esc(stick(t).nom)}</b><span>${c.photos} photo${c.photos > 1 ? 's' : ''}</span></div>`).join('')}</section>` : ''}
  ${prix.length ? `<section class="pan"><h2 style="margin-bottom:4px">Le palmarès du mois</h2>${listePrix(prix)}</section>` : ''}` : `<p class="doux">Pas encore de photo ce mois-ci.</p>`}`;
}

// ---- L'année ----
function voletAnnee() {
  const o = parJour(), s = serie(), pleins = Object.values(o).filter(l => l.length === 5).length, court = j => dit(j, { day: '2-digit', month: '2-digit', year: '2-digit' });
  // Un grand 5 fait de 365 points : trois barres de 21 sur 5 et deux montants de 5 sur 5
  let k = 0, pts = ''; for (let y = 0; y < 25; y++) for (let x = 0; x < 21; x++) {
    if ((y > 4 && y < 10 && x > 4) || (y > 14 && y < 20 && x < 16)) { pts += '<span></span>'; continue; }
    const j = plus(C.debut, k++), n = (o[j] || []).length; pts += `<span><b style="${j > S.jour ? 'width:35%;background:#D8D0D2' : n === 5 ? 'width:86%;background:' + anneau([1, 2, 3, 4, 5]) : n ? `width:${38 + n * 8}%;background:#93888B` : 'width:46%;border:1px solid #A89DA0'}"></b></span>`; }
  return `<div><div class="cinq" role="img" aria-label="Un grand 5 fait de 365 points, un par jour">${pts}</div><p class="mono" style="text-align:center;margin-top:12px">un point = un jour, du ${court(C.debut)} au ${court(FIN)}</p></div>
  ${tuiles([[pleins, 'jours à cinq'], [s.best, 'série record'], [nb(jeu().length), 'photos']])}
  <button class="btn" data-a="film" ${jeu().length ? '' : 'disabled'}>${ico('play')}Le film de l'année</button>`;
}

// ---- Les stats ----
function voletStats() {
  // Avant le jour 1, les stats portent sur l'échauffement ; ensuite, sur l'année
  const essai = S.jour < C.debut, l = essai ? S.photos : jeu(); if (!l.length) return '<p class="doux">Les stats démarrent avec la première photo.</p>';
  const o = {}; for (const p of l) (o[p.j] ||= []).push(p);
  const debut = essai ? l.map(p => p.j).sort()[0] : C.debut, passes = Math.min(365, ecart(debut, S.jour) + 1), mois = Array(12).fill(0), heures = Array(24).fill(0), sem = Array(7).fill(0), nsem = Array(7).fill(0), duos = {}, prix = palmares(l), st = comptes(l), jk = l.filter(p => p.k).length;
  for (const p of l) { mois[(+p.j.slice(5, 7) - +C.debut.slice(5, 7) + 12) % 12]++; if (!p.k) heures[new Date(p.h).getHours()]++; sem[(new Date(p.j).getUTCDay() + 6) % 7]++; for (const [a] of p.e) if (a !== p.m) duos[a + '>' + p.m] = (duos[a + '>' + p.m] || 0) + 1; }
  for (let i = 0; i < passes; i++) nsem[(new Date(plus(debut, i)).getUTCDay() + 6) % 7]++;
  const moy = sem.map((x, i) => nsem[i] ? x / nsem[i] : 0), J = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'], M = mois.map((_, i) => dit(`${C.debut.slice(0, 4)}-${String(i + 1).padStart(2, '0')}-01`, { month: 'long' })), top = Object.entries(duos).sort((a, b) => b[1] - a[1]).slice(0, 3), hp = heures.indexOf(Math.max(...heures)), jp = moy.indexOf(Math.max(...moy));
  let record = 0; for (let i = 0, c = 0; i < passes; i++) { c = (o[plus(debut, i)] || []).length >= 3 ? c + 1 : 0; record = Math.max(record, c); }
  const best = m => { let r = 0, c = 0; for (let i = 0; i < passes; i++) { const j = plus(debut, i); if ((o[j] || []).some(p => p.m === m.id)) r = Math.max(r, ++c); else if (j !== S.jour) c = 0; } return 'série ' + r; };
  return `${essai ? `<p class="doux">Échauffement, depuis le ${dit(debut, { day: 'numeric', month: 'long' }).replace(/^1 /, '1er ')}. Les compteurs repartent à zéro le ${dit(C.debut, { day: 'numeric', month: 'long' }).replace(/^1 /, '1er ')}, et décembre reste dans « Mois ».</p>` : ''}${tuiles([[nb(l.length), 'photos'], [Object.values(o).filter(x => x.length === 5).length, 'jours à cinq'], [record, 'jours, série record'], [dec(l.length / passes), 'photos par jour'], [nb(l.reduce((t, p) => t + p.e.length, 0)), 'stickers collés'], [jk, 'joker' + (jk > 1 ? 's' : '') + ' utilisé' + (jk > 1 ? 's' : '')]])}
  <section class="pan"><h2>Qui poste le plus</h2><p class="doux">Jours postés sur ${passes}, et plus longue série</p>${barres(l, passes, best)}</section>
  <section class="pan"><h2 style="margin-bottom:4px">Le palmarès</h2>${listePrix(prix)}</section>
  <section class="pan"><h2>Photos par mois</h2>${colonnes(mois, M, nb, 'Photos par mois')}</section>
  <section class="pan"><h2>${J[jp]}, votre meilleur jour</h2><p class="doux">Photos en moyenne selon le jour</p>${colonnes(moy, J, dec, 'Photos en moyenne')}</section>
  <section class="pan"><h2>Heure de pointe : ${hp} h</h2><p class="doux">Photos selon l'heure</p>${colonnes(heures, heures.map((_, i) => i + ' h'), nb, "Photos selon l'heure")}</section>
  ${st.length ? `<section class="pan"><h2 style="margin-bottom:6px">Les stickers</h2>${st.map(([t, c]) => `<div class="prix"><b>${esc(stick(t).emoji)} ${esc(stick(t).nom)}</b><span>${c.photos} photo${c.photos > 1 ? 's' : ''}</span></div>`).join('')}</section>` : ''}
  ${top.length ? `<section class="pan"><h2 style="margin-bottom:6px">Qui colle qui</h2>${top.map(([k, n]) => { const [a, b] = k.split('>').map(Number); return `<div class="prix"><span><b>${esc(gars(a).prenom)}</b> sur les photos de ${esc(gars(b).prenom)}</span><span>${n} fois</span></div>`; }).join('')}</section>` : ''}`;
}

// ---- Les albums : un par sticker, ils se remplissent tout seuls ----
const album = id => vues().filter(p => p.e.some(([, t]) => t === id)).sort((a, b) => a.j < b.j ? 1 : a.j > b.j ? -1 : b.id - a.id);
function voletAlbums() {
  const A = S.stickers.map(x => [x, album(x.id)]).filter(([x, l]) => x.actif || l.length).sort((a, b) => b[1].length - a[1].length);
  return `<p class="doux">Colle un sticker sur une photo, elle se range dans l'album du même nom.</p>
  <div class="albums">${A.map(([x, l]) => `<button class="album-c ${l.length ? '' : 'vide'}" data-a="album" data-v="${esc(x.id)}" ${l.length ? '' : 'disabled'}><span class="couv ${x.id === 'nsfw' || l[0] && chaud(l[0]) ? 'chaud' : ''}">${l.length ? img(l[0].c, '') : ''}<i>${esc(x.emoji)}</i></span><b>${esc(x.nom)}</b><span class="doux">${l.length ? l.length + ' photo' + (l.length > 1 ? 's' : '') : 'vide'}</span></button>`).join('')}</div>
  <button class="btn sec" data-a="stickers">${ico('crayon')}Choisir nos stickers</button>`;
}
function ouvrirAlbum(id, n = 24) { const x = stick(id), l = album(id);
  ouvrir(`<div class="ligne album" data-id="${esc(id)}" data-n="${n}"><div><h2 style="font-size:22px">${esc(x.emoji)} ${esc(x.nom)}</h2><p class="doux" style="margin-top:4px">${l.length} photo${l.length > 1 ? 's' : ''}</p></div>${croix}</div>
  ${l.length ? `<button class="btn sec" data-a="film" data-v="s:${esc(id)}">${ico('play')}Le film de l'album</button><div class="grille">${l.slice(0, n).map((p, i) => pola(p, i)).join('')}</div>${l.length > n ? `<button class="btn sec" data-a="plusalbum">Voir la suite</button>` : ''}` : '<p>Plus de photo dans cet album.</p>'}`); }
function ouvrirStickers() {
  const l = actifs(), ligne = x => `<form class="fstick ligne" data-id="${esc(x?.id || '')}"><input class="texte" name="emoji" value="${esc(x?.emoji || '')}" placeholder="🎸" maxlength="12" aria-label="Emoji" required><input class="texte" name="nom" value="${esc(x?.nom || '')}" placeholder="Nouveau sticker" maxlength="14" aria-label="Nom" required>${x ? `<button type="button" class="rond" data-a="retirerstick" data-v="${esc(x.id)}" aria-label="Retirer ${esc(x.nom)}">${ico('x')}</button>` : `<button class="rond plein" aria-label="Ajouter">${ico('plus')}</button>`}</form>`;
  ouvrir(`<div class="ligne"><h2 style="font-size:22px">Nos stickers</h2>${croix}</div><p class="doux">Ils sont communs aux cinq : ce que tu changes ici change pour tout le monde. Un sticker retiré n'est plus proposé, mais son album reste.</p><div class="pile-v" style="gap:10px">${l.map(ligne).join('')}${l.length < 12 ? ligne() : '<p class="doux">Douze stickers, c\'est le maximum.</p>'}</div><p class="erreur" id="err" role="alert"></p>`);
}

// ---- Réglages ----
const HEURES = Array.from({ length: 31 }, (_, i) => { const m = 510 + i * 30; return String(m / 60 | 0).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); }); // de 8 h 30 à 23 h 30
function vueMoi() {
  const m = gars(S.moi), n = notif || {}, refus = n.accord === 'denied';
  return `<header class="ligne"><h1 style="font-size:32px">${esc(m.prenom)}</h1>${collee(S.moi, 'moyenne') || rang([S.moi], '48px')}</header>
  <section class="pan"><h2>Notifications</h2><ul class="etat">
    ${B.ios ? `<li class="${n.installe ? 'ok' : 'ko'}">App posée sur l'écran d'accueil</li>` : ''}<li class="${n.accord === 'granted' ? 'ok' : refus ? 'ko' : ''}">${refus ? 'Bloquées dans les réglages du téléphone' : 'Autorisées sur ce téléphone'}</li><li class="${n.branche ? 'ok' : ''}">Téléphone relié au serveur</li></ul>
    ${B.ios && !n.installe ? '<p>Sur iPhone, les notifs marchent seulement depuis l\'icône : bouton Partager, puis « Sur l\'écran d\'accueil ».</p>' : n.possible === false ? '<p>Ce navigateur ne gère pas les notifs. Essaie avec Chrome ou Safari.</p>' : n.branche ? `<div class="ligne"><button class="btn sec" data-a="tester">M'envoyer un test</button><button class="lien" data-a="couper">Couper</button></div>` : `<button class="btn" data-a="activer" ${refus ? 'disabled' : ''}>Activer les notifs</button>`}
    <p class="erreur" id="err" role="alert">${esc(erreur || (n.souci ? 'Ton téléphone ne répond pas pour les notifs. Touche « Activer les notifs » pour réparer. (' + n.souci + ')' : ''))}</p>
    ${[['r1', 'rappel', 'Rappel si je n\'ai pas posté'], ['r4', 'rappel2', 'Dernier rappel']].map(([i, k, t]) => `<label class="champ" for="${i}">${t}<select class="texte" id="${i}" data-r="${k}"><option value="">jamais</option>${HEURES.map(h => `<option value="${h}" ${m[k] === h ? 'selected' : ''}>${heureDite(h)}</option>`).join('')}</select></label>`).join('')}
    <label class="champ" for="r2">Quand un pote poste<input type="checkbox" id="r2" data-r="notif_photo" ${m.notif_photo ? 'checked' : ''}></label><label class="champ" for="r3">Quand on colle un sticker sur ma photo<input type="checkbox" id="r3" data-r="notif_tampon" ${m.notif_tampon ? 'checked' : ''}></label>
    <p class="doux" style="font-size:14px">Tu reçois toujours les relances, « Cinq sur cinq » et le récap du 1er du mois. Rien ne sonne entre minuit et 8 h 30.</p></section>
  <button class="btn sec" data-a="stickers">${ico('crayon')}Choisir nos stickers</button>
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
  try { const avant = JSON.stringify(S), d = await B.charger(S ? plus(S.jour, -8) : '2020-01-01'); if (!d) return; S = ranger(d);
    if (navigator.clearAppBadge) navigator.clearAppBadge().catch(() => {});
    if (force || (avant !== JSON.stringify(S) && vue !== 'moi')) { const y = $('#app').scrollTop; rendre(); $('#app').scrollTop = y; } } catch (e) { if (force) message('Oups', e.message); }
}
let tMsg; function message(t, c) { const p = $('#push'); p.innerHTML = `<img src="icone-192.png" alt=""><div><b>${esc(t)}</b>${esc(c || '')}</div>`; p.classList.add('vu'); clearTimeout(tMsg); tMsg = setTimeout(() => p.classList.remove('vu'), 4200); }

// ---- Plein écran ----
let retour = null;
function ouvrir(h) { if (!$('#sur').innerHTML) retour = document.activeElement; $('#sur').innerHTML = `<div class="plein-ecran" role="dialog" aria-modal="true" tabindex="-1"><div>${h}</div></div>`; $('.plein-ecran').focus(); chargerImages(); brancherRails(); }
function fermer() { Camera.arreter(); if (film) clearTimeout(film.t); film = null; if (revenir) { const f = revenir; revenir = null; return f(); } $('#sur').innerHTML = ''; if (brouillon) URL.revokeObjectURL(brouillon.src); brouillon = null; if (retour && retour.isConnected) retour.focus({ preventScroll: true }); }
const croix = '<button class="rond" data-a="fermer" aria-label="Fermer">' + ico('x') + '</button>';
function voir(id) {
  const p = S.photos.find(x => x.id === id); if (!p) return fermer(); const g = gars(p.m), e = poses(p), a = p.m === S.moi, miens = p.e.filter(([m]) => m === S.moi).map(([, t]) => t), offre = [...actifs(), ...S.stickers.filter(x => !x.actif && miens.includes(x.id))];
  ouvrir(`<div class="ligne"><h2>${esc(long(p.j))}</h2>${croix}</div><div class="pola" style="--g:${GENS[p.m]};--r:-.8deg"><div class="cadre">${img(p.c, p.l || 'Photo de ' + g.prenom)}</div><div class="pied"><span class="ligne"><b>${esc(g.prenom)}</b><span class="mono">${p.k ? 'joker' : heure(p.h)}</span></span>${p.l ? `<span style="font-size:16px">${esc(p.l)}</span>` : ''}</div>${collee(p.m, 'coin')}</div>
  ${e.length ? `<div class="poses">${e.map(([t, qui]) => `<span>${pastille(t)}<b>${esc(stick(t).nom)}</b> ${qui.map(m => esc(gars(m).prenom)).join(', ')}</span>`).join('')}</div>` : ''}
  <div><p style="text-align:center;margin-bottom:10px;font-weight:600">${a ? 'Range ta photo' : 'Colle un sticker'}</p><div class="choix">${offre.map(x => puceStick(x, `data-a="coller" data-v="${p.id}:${esc(x.id)}"`, miens.includes(x.id))).join('')}</div></div>
  ${a && p.j === S.jour ? `<div class="ligne" style="justify-content:center;gap:24px"><button class="lien" data-a="prendre" data-v="${p.j}">Changer la photo</button><button class="lien" data-a="supprimer" data-v="${p.id}">Retirer</button></div>` : ''}`);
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
function composer(jour, r) { Camera.arreter(); const ex = mienne(jour); choisis = new Set(ex ? ex.e.filter(([m]) => m === S.moi).map(([, t]) => t) : []); brouillon = { jour, ...r, src: URL.createObjectURL(r.blob) };
  ouvrir(`<div class="ligne"><h2>${jour < S.jour ? 'Ton joker pour hier' : 'Ta photo du jour'}</h2>${croix}</div><form id="fphoto" class="pile-v"><div class="pola" style="--g:${GENS[S.moi]};--r:-1deg"><div class="cadre"><img src="${brouillon.src}" alt="Ta photo"></div><div class="pied"><b class="tit" style="font-size:13px">${esc(gars(S.moi).prenom)}</b><input id="leg" class="legende" maxlength="80" value="${esc(ex ? ex.l : '')}" placeholder="Un mot dessous ?" aria-label="Légende"></div></div>
  <div class="ligne"><button type="button" class="lien" data-a="prendre" data-v="${jour}">Reprendre</button><button type="button" class="lien" data-a="retourner">Effet miroir</button></div>
  <div class="choix">${actifs().map(x => puceStick(x, `data-a="choisir" data-v="${esc(x.id)}"`, choisis.has(x.id))).join('')}</div>
  <button class="btn">${ex ? 'Remplacer ma photo' : 'Poster ma photo'}</button><p class="erreur" id="err" role="alert"></p></form>`); }

// ---- Film ----
function lancerFilm(v) { const [k, x] = (v || '').split(':'), l = k === 'm' ? vues().filter(p => p.j.startsWith(x)) : k === 's' ? album(x) : vues().filter(p => p.j >= C.debut && p.j <= FIN), o = {}; for (const p of l) if (k === 's' || !chaud(p)) (o[p.j] ||= []).push(p); // le NSFW ne passe que dans le film de son album
  const jours = Object.keys(o).sort(); if (!jours.length) return message('Rien à montrer', 'Que du NSFW : va voir l\'album.'); if (k === 's') { const n = +$('.album')?.dataset.n || 24; revenir = () => ouvrirAlbum(x, n); } film = { o, jours, i: 0, joue: true };
  ouvrir(`<div class="ligne"><h2 id="fj"></h2>${croix}</div><div id="fe" class="ecran"></div><p id="fl" style="text-align:center;min-height:46px;font-weight:600"></p><div class="ligne"><button class="rond" data-a="pause" id="fp" aria-label="Pause">${ico('pause')}</button><input type="range" id="fr" min="0" max="${jours.length - 1}" value="0" aria-label="Avancer dans le film"></div>`); imageFilm(); }
async function imageFilm() { const f = film; if (!f) return; const j = f.jours[f.i], l = f.o[j]; clearTimeout(f.t);
  const pr = k => Promise.all((f.o[f.jours[k]] || []).map(async p => srcs[p.c] ||= await B.url(p.c).catch(() => ''))); await pr(f.i); if (film !== f || f.jours[f.i] !== j) return; pr(f.i + 1);
  $('#fj').textContent = j < C.debut ? long(j) : 'Jour ' + (ecart(C.debut, j) + 1); $('#fr').value = f.i; $('#fe').className = 'ecran n' + l.length; $('#fe').innerHTML = l.map(p => srcs[p.c] ? `<img src="${esc(srcs[p.c])}" alt="Photo de ${esc(gars(p.m).prenom)}" style="--g:${GENS[p.m]}">` : '<span></span>').join('');
  const leg = l.filter(p => p.l).sort((a, b) => b.e.length - a.e.length)[0]; $('#fl').textContent = leg ? leg.l : '';
  if (f.joue) f.t = setTimeout(() => { if (f.i < f.jours.length - 1) { f.i++; imageFilm(); } else pauseFilm(); }, 1100); }
function pauseFilm() { film.joue = !film.joue; if (film.joue && film.i === film.jours.length - 1) film.i = 0; $('#fp').innerHTML = ico(film.joue ? 'pause' : 'play'); $('#fp').ariaLabel = film.joue ? 'Pause' : 'Lecture'; film.joue ? imageFilm() : clearTimeout(film.t); }

// ---- Planche à partager ----
let planche = null;
async function fairePlanche(j) {
  ouvrir(`<div class="ligne"><h2>La planche</h2>${croix}</div><p>Je colle les photos…</p>`); await Promise.all(['700 64px Unbounded', '600 30px Manrope'].map(x => document.fonts.load(x).catch(() => {})));
  const l = du(j).filter(p => !chaud(p)), c = document.createElement('canvas'); c.width = 1080; c.height = 1350; const x = c.getContext('2d'), n = ecart(C.debut, j) + 1;
  x.fillStyle = '#fff'; x.fillRect(0, 0, 1080, 1350); x.fillStyle = '#1E1A1B'; x.font = '700 76px Unbounded,sans-serif'; x.fillText(n > 0 ? 'Jour ' + n : 'Échauffement', 60, 128); x.fillStyle = '#5E5558'; x.font = '600 32px Manrope,sans-serif'; x.fillText(long(j), 63, 182);
  for (let i = 0; i < 5; i++) { x.beginPath(); x.lineWidth = 20; x.strokeStyle = l.some(p => p.m === i + 1) ? GENS[i + 1] : '#E6E0E1'; x.arc(960, 122, 50, (i * 72 - 123) * Math.PI / 180, (i * 72 - 57) * Math.PI / 180); x.stroke(); }
  const P = { 1: [[540, 750, 780]], 2: [[300, 640, 500], [780, 840, 500]], 3: [[290, 510, 450], [790, 540, 450], [540, 1040, 450]], 4: [[290, 480, 420], [790, 500, 420], [290, 1030, 420], [790, 1050, 420]], 5: [[290, 500, 440], [790, 510, 440], [190, 1050, 316], [540, 1070, 316], [890, 1050, 316]] }[l.length];
  for (let i = 0; i < l.length; i++) { const p = l[i], [cx, cy, w] = P[i], b = w * .03, iw = w - 2 * b, ih = iw * 1.1, bas = w * .17, h = ih + b + bas, im = new Image(); im.src = srcs[p.c] ||= await B.url(p.c); await im.decode().catch(() => {});
    x.save(); x.translate(cx, cy); x.rotate(tilt(p.id + i) * .017); x.shadowColor = '#1e1a1b40'; x.shadowBlur = 30; x.shadowOffsetY = 14; x.fillStyle = GENS[p.m]; x.fillRect(-w / 2, -h / 2, w, h); x.shadowColor = 'transparent';
    const a = im.naturalWidth / im.naturalHeight || 1, sw = a > iw / ih ? im.naturalHeight * iw / ih : im.naturalWidth, sh = a > iw / ih ? im.naturalHeight : im.naturalWidth * ih / iw;
    if (im.naturalWidth) x.drawImage(im, (im.naturalWidth - sw) / 2, (im.naturalHeight - sh) / 2, sw, sh, -iw / 2, -h / 2 + b, iw, ih);
    const y = h / 2 - bas; x.fillStyle = '#fff'; x.font = `700 ${w * .062}px Unbounded,sans-serif`; x.fillText(gars(p.m).prenom, -iw / 2 + 4, y + bas * .45); x.font = `600 ${w * .056}px Manrope,sans-serif`; let t = p.l; if (x.measureText(t).width > iw - 8) { while (t && x.measureText(t + '…').width > iw - 8) t = t.slice(0, -1); t += '…'; } x.fillText(t, -iw / 2 + 4, y + bas * .84); x.restore(); }
  await montrer(c, `365-a-cinq-${j}.jpg`, 'La planche', 'Planche du jour avec les photos de la bande');
}
async function montrer(c, fichier, titre, alt) {
  const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', .9)); if (!$('.plein-ecran')) return; planche = new File([blob], fichier, { type: 'image/jpeg' }); const u = URL.createObjectURL(blob), part = REEL && navigator.canShare && navigator.canShare({ files: [planche] });
  ouvrir(`<div class="ligne"><h2>${titre}</h2>${croix}</div><img src="${u}" alt="${esc(alt)}" style="width:100%;display:block">${part ? '<button class="btn" data-a="partager">Envoyer</button>' : REEL ? `<a class="btn" href="${u}" download="${planche.name}">Enregistrer</a>` : '<p>Dans la vraie app, un bouton l\'envoie directement sur WhatsApp ou ailleurs.</p>'}`);
}
// L'affiche du mois : les meilleures photos et les chiffres, à envoyer dans le groupe
async function faireAffiche(m) {
  ouvrir(`<div class="ligne"><h2>L'affiche du mois</h2>${croix}</div><p>Je colle les photos…</p>`); await Promise.all(['700 64px Unbounded', '600 30px Manrope'].map(x => document.fonts.load(x).catch(() => {})));
  const b = bilan(m), v = choixMois(vues().filter(p => p.j.startsWith(m))), n = v.length >= 9 ? 3 : v.length >= 4 ? 2 : 1, l = v.slice(0, n * n), c = document.createElement('canvas'); c.width = 1080; c.height = 1350; const x = c.getContext('2d');
  x.fillStyle = '#fff'; x.fillRect(0, 0, 1080, 1350); x.fillStyle = '#1E1A1B'; x.font = '700 84px Unbounded,sans-serif'; x.fillText(nomMois(m), 60, 134, 820); x.fillStyle = '#5E5558'; x.font = '600 32px Manrope,sans-serif'; x.fillText(`365 à cinq, ${m.slice(0, 4)}`, 63, 188);
  for (let i = 0; i < 5; i++) { x.beginPath(); x.lineWidth = 20; x.strokeStyle = GENS[i + 1]; x.arc(960, 122, 50, (i * 72 - 123) * Math.PI / 180, (i * 72 - 57) * Math.PI / 180); x.stroke(); }
  const L = 960, H = 900, e = 18, w = (L - e * (n - 1)) / n, h = (H - e * (n - 1)) / n;
  await Promise.all(l.map(async (p, i) => { const im = new Image(); im.src = srcs[p.c] ||= await B.url(p.c); await im.decode().catch(() => {}); const X = 60 + i % n * (w + e), Y = 236 + (i / n | 0) * (h + e), q = 9, iw = w - 2 * q, ih = h - 2 * q; x.fillStyle = GENS[p.m]; x.fillRect(X, Y, w, h);
    if (im.naturalWidth) { const a = im.naturalWidth / im.naturalHeight, sw = a > iw / ih ? im.naturalHeight * iw / ih : im.naturalWidth, sh = a > iw / ih ? im.naturalHeight : im.naturalWidth * ih / iw; x.drawImage(im, (im.naturalWidth - sw) / 2, (im.naturalHeight - sh) / 2, sw, sh, X + q, Y + q, iw, ih); } }));
  const chef = S.membres.map(g => [g.prenom, b.l.filter(p => p.m === g.id).length]).sort((a, z) => z[1] - a[1])[0];
  [[b.l.length, 'photo' + (b.l.length > 1 ? 's' : '')], [b.pleins, b.pleins > 1 ? 'jours à cinq' : 'jour à cinq'], [chef[0], `en tête avec ${chef[1]} photo${chef[1] > 1 ? 's' : ''}`]].forEach(([a, t], i) => { const X = [63, 300, 600][i]; x.fillStyle = '#1E1A1B'; x.font = '700 56px Unbounded,sans-serif'; x.fillText(String(a), X, 1234, i === 2 ? 420 : 210); x.fillStyle = '#5E5558'; x.font = '600 30px Manrope,sans-serif'; x.fillText(t, X, 1284, i === 2 ? 420 : 220); });
  await montrer(c, `365-a-cinq-${m}.jpg`, "L'affiche du mois", 'Affiche du mois avec les meilleures photos');
}

// ---- Gestes ----
const choisir = j => { $('#photo').dataset.jour = j; $('#photo').value = ''; $('#photo').click(); };
function prendre(j) {
  if (!Camera.possible()) return choisir(j);
  ouvrir(`<div class="ligne"><h2>Ta photo</h2>${croix}</div><div class="viseur"><video playsinline muted autoplay></video><p role="status">J'allume l'appareil photo…</p></div>
  <div class="ligne"><button class="outil" data-a="galerie" data-v="${j}">${ico('galerie')}Galerie</button><button class="declencheur" data-a="declencher" data-v="${j}" aria-label="Prendre la photo" disabled></button><button class="outil" data-a="tourner" disabled>${ico('tourner')}<span></span></button></div><p class="doux" style="text-align:center">Sans flash. Le selfie est enregistré comme dans un miroir.</p>`);
  viser();
}
async function viser() {
  const v = $('.viseur'), t = $('.outil[data-a=tourner]'), d = $('.declencheur'); if (!v) return; v.classList.remove('pret'); d.disabled = t.disabled = true; t.querySelector('span').textContent = Camera.avant ? 'Arrière' : 'Selfie';
  try { if (await Camera.allumer(v.querySelector('video'))) { v.classList.add('pret'); d.disabled = t.disabled = false; } }
  catch (e) { if (!v.isConnected) return; t.disabled = false; v.querySelector('p').textContent = e.name === 'NotAllowedError' ? "L'appareil photo n'est pas autorisé. Autorise-le dans les réglages du téléphone, ou choisis une photo dans la galerie." : "L'appareil photo ne répond pas. Choisis une photo dans la galerie."; }
}
const G = {
  vue: async v => { vue = v; erreur = ''; rendre(); if (v === 'moi') { notif = await B.etatNotif(); if (vue === 'moi') rendre(); } $('#app').scrollTop = 0; }, mois: v => { const d = new Date(moisVu + '-01'); d.setUTCMonth(d.getUTCMonth() + +v); moisVu = d.toISOString().slice(0, 7); rendre(); },
  prendre: j => { revenir = null; prendre(j); }, galerie: choisir, voir: v => { const a = $('.album'); if (a) { const { id, n } = a.dataset, y = $('.plein-ecran').scrollTop; revenir = () => { ouvrirAlbum(id, +n); $('.plein-ecran').scrollTop = y; }; } voir(+v); },
  volet: v => { recap = v; rendre(); $('#app').scrollTop = 0; }, moisrecap: v => { moisR = v; rendre(); }, affiche: faireAffiche, album: v => ouvrirAlbum(v), plusalbum: () => { const a = $('.album').dataset, y = $('.plein-ecran').scrollTop; ouvrirAlbum(a.id, +a.n + 24); $('.plein-ecran').scrollTop = y; }, stickers: ouvrirStickers,
  retirerstick: async (v, b) => { if (!b.dataset.sur) { b.dataset.sur = 1; b.textContent = 'Sûr ?'; return; } const x = stick(v); await B.sticker({ ...x, actif: false }); await maj(true); ouvrirStickers(); },
  choisir: (v, b) => { choisis.has(v) ? choisis.delete(v) : choisis.add(v); b.setAttribute('aria-pressed', choisis.has(v)); },
  tourner: () => { Camera.avant = !Camera.avant; try { localStorage.setItem(Camera.cle, Camera.avant ? 'avant' : 'arriere'); } catch (e) { /* le choix ne sera pas retenu */ } return viser(); },
  declencher: async (j, b) => { b.disabled = true; const r = await reduire(await Camera.prendre($('.viseur video'))); if ($('.viseur')) composer(j, r); },
  retourner: async () => { const b = brouillon, neuf = await Camera.retourner(b.blob); if (brouillon !== b) return; URL.revokeObjectURL(b.src); b.blob = neuf; b.src = URL.createObjectURL(neuf); $('#fphoto img').src = b.src; }, cache: () => message('Pas si vite', 'Poste ta photo pour voir celles des autres.'), ouvrir: ouvrirJour, fermer, film: lancerFilm, pause: pauseFilm, planche: fairePlanche,
  puce: (v, b) => allerA(b.closest('.puces').previousElementSibling, +v, true),
  scene: v => { const [k, j] = v.split(':'), dessus = !!$('#sur').innerHTML; scene = k; try { localStorage.setItem('365-scene', k); } catch (e) { /* le choix ne sera pas retenu */ } rendre(); if (dessus) ouvrirJour(j); },
  relancer: async v => { const g = gars(+v); if (!g.inscrit) return message(g.prenom + " n'est pas encore inscrit", 'Envoie-lui le lien et le code.'); await B.relancer(+v); message(g.prenom + ' est relancé', 'Il reçoit une notif.'); await maj(true); },
  coller: async v => { const [i, t] = v.split(':'), p = S.photos.find(x => x.id === +i), a = p.e.some(([m, x]) => m === S.moi && x === t), y = $('.plein-ecran').scrollTop; await B.coller(+i, t, !a); p.e = p.e.filter(([m, x]) => m !== S.moi || x !== t); if (!a) p.e.push([S.moi, t]); rendre(); voir(+i); $('.plein-ecran').scrollTop = y; },
  supprimer: async (v, b) => { if (!b.dataset.sur) { b.dataset.sur = 1; b.textContent = 'Sûr ? Retirer'; return; } await B.supprimer(+v); revenir = null; fermer(); await maj(true); },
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
    const fs = t.closest('.fstick'); if (fs && fs.dataset.id && fs.reportValidity()) { await B.sticker({ id: fs.dataset.id, emoji: fs.elements.emoji.value.trim(), nom: fs.elements.nom.value.trim(), actif: true }); await maj(true); message('Enregistré', fs.elements.emoji.value + ' ' + fs.elements.nom.value); }
    if (t.id === 'photo' && t.files[0]) composer(t.dataset.jour, await reduire(t.files[0]));
  } catch (x) { message('Oups', x.message); } });
document.addEventListener('submit', async e => { e.preventDefault(); const b = e.target.querySelector('.btn') || {}, id = e.target.id; b.disabled = true; const err = e.target.querySelector('.erreur') || $('.plein-ecran #err');
  try {
    if (id === 'fphoto') { await B.poster({ jour: brouillon.jour, blob: brouillon.blob, teintes: brouillon.teintes, legende: $('#leg').value.trim() }); const jour = brouillon.jour, veut = choisis; revenir = null; fermer(); vue = 'jour'; await maj(true); $('#app').scrollTop = 0;
      const p = mienne(jour); if (p) { const a = p.e.filter(([m]) => m === S.moi).map(([, t]) => t), d = [...[...veut].filter(t => !a.includes(t)).map(t => [t, true]), ...a.filter(t => !veut.has(t)).map(t => [t, false])]; for (const [t, on] of d) await B.coller(p.id, t, on); if (d.length) await maj(true); } }
    if (e.target.classList.contains('fstick') && e.target.dataset.id) document.activeElement.blur(); // déjà enregistré en quittant le champ
    else if (e.target.classList.contains('fstick')) { const o = new FormData(e.target); await B.sticker({ id: e.target.dataset.id || null, emoji: o.get('emoji').trim(), nom: o.get('nom').trim(), actif: true }); await maj(true); ouvrirStickers(); }
    if (id === 'fco') { await B[mode === 'entrer' ? 'connecter' : 'inscrire']($('#mail').value.trim(), $('#mdp').value); erreur = ''; await demarrer(); }
    if (id === 'fplace') { await B.rejoindre(+new FormData(e.target).get('p'), $('#code').value); erreur = ''; await demarrer(); vue = 'moi'; notif = await B.etatNotif(); rendre(); }
  } catch (x) { if (err) err.textContent = x.message; else message('Oups', x.message); }
  if (b.isConnected) b.disabled = false; });
document.addEventListener('visibilitychange', () => { if ($('.viseur')) document.hidden ? Camera.arreter() : viser(); }); // la caméra s'éteint quand on quitte l'app
B.onmaj = () => maj(); B.onnotif = message;

async function demarrer() {
  try { etat = await B.boot(); if (etat === 'place') places = await B.places(); if (etat === 'ok') S = ranger(await B.charger('2020-01-01')); }
  catch (e) { $('#vue').innerHTML = `<h1>Pas de réseau</h1><p>${esc(e.message)}</p><button class="btn" onclick="location.reload()">Réessayer</button>`; return; }
  rendre(); if (etat === 'ok') B.etatNotif().then(n => { notif = n; if (vue === 'jour' && !$('#sur').innerHTML) rendre(); }).catch(() => {});
  if (etat === 'ok') B.tetes().then(t => { T = t; if (Object.keys(t).length && !(vue === 'moi' && document.activeElement?.dataset.r)) { const y = $('#app').scrollTop; rendre(); $('#app').scrollTop = y; } }).catch(() => {});
}
demarrer();
// Nouvelle version en ligne ? L'app se recharge toute seule, sauf si tu es en train de faire quelque chose.
let vuA = 0; async function versionNeuve() {
  if (!REEL || document.hidden || Date.now() - vuA < 60000) return; vuA = Date.now();
  try { const { version } = await (await fetch('version.json', { cache: 'no-store' })).json(); if (!version || version === VERSION || $('#sur').innerHTML || document.activeElement?.matches('input,select')) return;
    const k = '365-version', d = JSON.parse(sessionStorage.getItem(k) || '{}'); if (d.v === version && Date.now() - d.t < 600000) return; sessionStorage.setItem(k, JSON.stringify({ v: version, t: Date.now() })); location.reload(); } catch (e) { /* pas de réseau : on verra plus tard */ }
}
document.addEventListener('visibilitychange', versionNeuve); setInterval(versionNeuve, 300000); setTimeout(versionNeuve, 5000);
}
