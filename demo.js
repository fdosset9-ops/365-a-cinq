// Le même contrat que serveur.js, mais tout en mémoire, avec une année déjà entamée.
function creerDemo() {
  const JOUR = '2027-03-14', noms = ['Clément', 'Guillaume', 'Steven', 'Ghislain', 'François'];
  let graine = 42; const alea = () => (graine = (graine * 9301 + 49297) % 233280) / 233280;
  const membres = noms.map((prenom, i) => ({ id: i + 1, prenom, inscrit: true, rappel: '19:00', notif_photo: true, notif_tampon: true }));
  const types = ['valide', 'legende', 'dossier', 'douteux', 'respect'], local = {}; let photos = [], num = 1, relances = [], moi = 5, ferme = false;
  const assiduite = [.93, .86, .9, .74, .95], heures = [8, 13, 18, 22, 12];
  const faire = (m, j, h, mn) => { const n = num++, s = (n * 7) % SCENES.length;
    const p = { id: n, m, j, c: 'ex:' + s, l: SCENES[s].l, t: SCENES[s].t, k: false, h: `${j}T${String(h).padStart(2, '0')}:${String(mn).padStart(2, '0')}:00`, s: {} }; photos.push(p); return p; };
  for (let i = 0; i < 72; i++) { const j = new Date(Date.UTC(2027, 0, 1 + i)).toISOString().slice(0, 10);
    for (let m = 1; m <= 5; m++) if (alea() < assiduite[m - 1]) { const p = faire(m, j, Math.min(23, heures[m - 1] + Math.floor(alea() * 4)), Math.floor(alea() * 60));
      for (let q = 1; q <= 5; q++) if (q !== m && alea() < .32) p.s[q] = types[Math.floor(alea() * 5)];
      if (alea() < .02) p.k = true; } }
  faire(1, JOUR, 8, 12); faire(2, JOUR, 12, 47); faire(3, JOUR, 18, 5); photos.at(-1).s = { 1: 'legende', 2: 'respect' };
  const B = {
    demo: true, onnotif: () => {}, onmaj: () => {},
    async boot() { return 'ok'; },
    async charger() { return JSON.parse(JSON.stringify({ moi, jour: JOUR, membres, photos, relances })); },
    url: async c => local[c] || SCENES[+c.slice(3)].src,
    async poster({ jour, blob, legende, teintes }) { const c = 'loc:' + num; local[c] = URL.createObjectURL(blob); const d = new Date(), deja = photos.find(p => p.m === moi && p.j === jour);
      if (deja) Object.assign(deja, { c, l: legende, t: teintes });
      else photos.push({ id: num++, m: moi, j: jour, c, l: legende, t: teintes, k: jour < JOUR, h: `${JOUR}T${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}:00`, s: {} });
      if (!deja) setTimeout(() => B.reagir(), 2500); },
    async reagir() { const p = photos.find(x => x.m === moi && x.j === JOUR), q = membres.find(x => x.id !== moi); if (p) { p.s[q.id] = 'respect'; B.onmaj(); B.onnotif(q.prenom + ' a tamponné ta photo', 'Respect.'); } },
    async supprimer(id) { photos = photos.filter(p => p.id !== id); },
    async tamponner(id, type) { const p = photos.find(x => x.id === id); if (type) p.s[moi] = type; else delete p.s[moi]; },
    async relancer(v) { relances.push(v); setTimeout(() => B.arrive(v), 2200); },
    async arrive(v) { const absents = membres.filter(m => m.id !== moi && !photos.some(p => p.m === m.id && p.j === JOUR)); const q = v ? absents.find(m => m.id === v) : absents[0]; if (!q) return false;
      faire(q.id, JOUR, 20, 31); const n = photos.filter(p => p.j === JOUR).length, fait = photos.some(p => p.m === moi && p.j === JOUR); B.onmaj();
      if (n === 5) B.onnotif('Cinq sur cinq', q.prenom + ' ferme la marche. La journée est complète.');
      else if (n === 4 && !fait) B.onnotif('Il ne manque plus que toi', "Les quatre autres ont posté. On t'attend.");
      else B.onnotif(q.prenom + ' a posté sa photo', n + ' sur 5. ' + (fait ? 'Va voir sa photo.' : 'Poste la tienne pour la voir.')); return true; },
    async regler(o) { Object.assign(membres[moi - 1], o); },
    incarner(id) { moi = id; relances = []; },
    async etatNotif() { return { possible: true, installe: true, accord: ferme ? 'granted' : 'default', branche: ferme }; },
    async activer() { ferme = true; }, async tester() { setTimeout(() => B.onnotif('Ça marche', 'Tu recevras bien les notifs sur cet appareil.'), 700); }, async couper() { ferme = false; }
  };
  return B;
}
