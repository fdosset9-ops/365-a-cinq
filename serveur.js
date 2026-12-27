// La vraie version : Supabase pour les comptes, les données et les photos.
function creerServeur(CONFIG) {
  const sb = supabase.createClient(CONFIG.url, CONFIG.cle, { auth: { storageKey: '365-a-cinq' } });
  const PAGE = new URL('./', location.href).href, memoire = {};
  const TRAD = [[/invalid login/i, 'Email ou mot de passe incorrect'], [/already registered/i, 'Ce compte existe déjà, connecte-toi'], [/password should|weak/i, 'Mot de passe trop court (6 caractères minimum)'], [/not confirmed/i, 'Compte à confirmer : regarde tes emails'], [/fetch|network|load failed/i, 'Pas de réseau, réessaie'], [/row-level security/i, 'Action refusée : la journée a peut-être changé, ou tes jokers sont finis'], [/rate limit|too many/i, 'Trop d\'essais, attends un peu']];
  const ok = ({ data, error }) => { if (error) throw new Error((TRAD.find(([r]) => r.test(error.message)) || [])[1] || error.message); return data; };
  const rpc = async (n, a) => ok(await sb.rpc(n, a));
  const octets = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
  const b64 = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  let S = null, cle = null, enreg = null;
  const pousse = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const installe = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  if ('serviceWorker' in navigator) enreg = navigator.serviceWorker.register('sw.js').catch(() => null);

  const chercherCle = async () => { if (cle) return cle; const r = await fetch(CONFIG.url + '/functions/v1/notifs', { method: 'POST' }); if (!r.ok) throw new Error('Le serveur de notifs ne répond pas'); return cle = (await r.json()).cle; };
  const pret = () => Promise.race([navigator.serviceWorker.ready, new Promise((_, non) => setTimeout(() => non(new Error("L'app n'est pas prête, ferme-la et rouvre-la")), 10000))]);
  async function brancher(reparer) {
    const k = octets(await chercherCle()); let reg = await pret(), abo;
    try { abo = await reg.pushManager.getSubscription(); } catch (e) { // abonnement illisible : on repart d'un service tout neuf
      if (!reparer) throw e;
      await reg.unregister(); enreg = navigator.serviceWorker.register('sw.js'); await enreg; reg = await pret(); abo = await reg.pushManager.getSubscription().catch(() => null); }
    if (abo && abo.options.applicationServerKey && b64(abo.options.applicationServerKey) !== cle) { await abo.unsubscribe(); abo = null; }
    if (!abo) abo = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: k });
    const j = abo.toJSON();
    await rpc('abonner', { p_endpoint: j.endpoint, p_p256dh: j.keys.p256dh, p_auth: j.keys.auth, p_page: PAGE });
  }
  const B = {
    demo: false, ios, installe, onnotif: () => {}, onmaj: () => {},
    async boot() {
      const { data } = await sb.auth.getSession(); if (!data.session) return 'connexion';
      if (!await B.charger('2020-01-01')) return 'place';
      // À chaque ouverture on revérifie l'abonnement : c'est ce qui évite les notifs qui s'arrêtent sans prévenir
      if (pousse && Notification.permission === 'granted' && !localStorage.getItem('365-notifs-coupees')) brancher().catch(console.warn);
      return 'ok';
    },
    async charger(depuis) {
      const d = await rpc('donnees', { p_depuis: S ? depuis : '2020-01-01' }); if (!d) return null;
      if (S && depuis > '2020-01-01') d.photos = S.photos.filter(p => p.j < depuis).concat(d.photos);
      d.photos.sort((a, b) => a.h < b.h ? -1 : 1); return S = d;
    },
    async connecter(email, mdp) { ok(await sb.auth.signInWithPassword({ email, password: mdp })); },
    async inscrire(email, mdp) { const d = ok(await sb.auth.signUp({ email, password: mdp })); if (!d.session) throw new Error('Compte créé, mais à confirmer par email'); },
    async sortir() { await B.couper().catch(() => {}); localStorage.removeItem('365-notifs-coupees'); await sb.auth.signOut(); if (window.caches) { await caches.delete('c365-photos'); await caches.delete('c365-tetes'); } },
    places: () => rpc('places'), rejoindre: (id, code) => rpc('rejoindre', { p_membre: id, p_code: code }),
    // Chaque photo n'est téléchargée qu'une fois, puis gardée dans le téléphone
    url(c) { return memoire[c] ||= (async () => {
      const boite = window.caches && await caches.open('c365-photos').catch(() => null), k = PAGE + 'photo/' + c;
      const vu = boite && await boite.match(k); if (vu) return URL.createObjectURL(await vu.blob());
      const blob = ok(await sb.storage.from('photos').download(c));
      if (boite) boite.put(k, new Response(blob)).catch(() => {});
      return URL.createObjectURL(blob); })().catch(e => { delete memoire[c]; throw e; }); },
    // Les têtes : bucket privé « tetes », un fichier par prénom (francois.png). Relues une fois par jour.
    async tetes() {
      const T = {}, boite = window.caches && await caches.open('c365-tetes').catch(() => null);
      await Promise.all(S.membres.map(async m => { try {
        const f = m.prenom.normalize('NFD').replace(/[^a-z]/gi, '').toLowerCase() + '.png', k = PAGE + 'tete/' + S.jour + '/' + f, vu = boite && await boite.match(k);
        let b = vu && await vu.blob();
        if (!b) { const { data, error } = await sb.storage.from('tetes').download(f); if (error) return; b = data;
          if (boite) { for (const q of await boite.keys()) if (q.url.endsWith('/' + f)) await boite.delete(q); await boite.put(k, new Response(b)); } }
        T[m.id] = URL.createObjectURL(b); } catch (e) { /* pas de tête : on garde le rond */ } }));
      return T;
    },
    async poster({ jour, blob, legende, teintes }) {
      const chemin = `${jour}/${S.moi}-${Date.now()}.jpg`, deja = S.photos.find(p => p.m === S.moi && p.j === jour);
      ok(await sb.storage.from('photos').upload(chemin, blob, { contentType: 'image/jpeg' }));
      const champs = { chemin, legende, teintes };
      if (deja) { ok(await sb.from('photos').update(champs).eq('id', deja.id)); sb.storage.from('photos').remove([deja.c]); }
      else ok(await sb.from('photos').insert({ membre: S.moi, jour, joker: jour < S.jour, ...champs }));
    },
    async supprimer(id) { const p = S.photos.find(x => x.id === id); await sb.storage.from('photos').remove([p.c]); ok(await sb.from('photos').delete().eq('id', id)); },
    async coller(photo, type, on) { ok(on ? await sb.from('tampons').upsert({ photo, membre: S.moi, type }, { onConflict: 'photo,membre,type', ignoreDuplicates: true }) : await sb.from('tampons').delete().match({ photo, membre: S.moi, type })); },
    sticker: x => rpc('regler_sticker', { p_id: x.id, p_emoji: x.emoji, p_nom: x.nom, p_actif: x.actif }),
    relancer: v => rpc('relancer', { p_vers: v }),
    async regler(o) { ok(await sb.from('membres').update(o).eq('id', S.moi)); },
    async etatNotif() {
      const coupe = !!localStorage.getItem('365-notifs-coupees'); if (!pousse) return { possible: false, installe, coupe };
      let abo = null, souci = ''; try { const reg = await enreg; abo = reg && await reg.pushManager.getSubscription(); } catch (e) { souci = e.message || String(e); }
      return { souci, coupe, possible: true, installe, accord: Notification.permission, branche: !!abo && !coupe };
    },
    async activer() { // la demande doit partir directement du doigt sur le bouton
      const a = await Notification.requestPermission(); if (a !== 'granted') throw new Error('Notifs refusées : à réactiver dans les réglages du téléphone');
      localStorage.removeItem('365-notifs-coupees'); await brancher(true);
    },
    tester: () => rpc('tester_notif'),
    async couper() { localStorage.setItem('365-notifs-coupees', '1'); if (!pousse) return; const reg = await enreg, abo = reg && await reg.pushManager.getSubscription().catch(() => null); if (abo) { await rpc('desabonner', { p_endpoint: abo.endpoint }).catch(() => {}); await abo.unsubscribe(); } }
  };
  const maj = () => document.visibilityState === 'visible' && B.onmaj();
  setInterval(maj, 30000); document.addEventListener('visibilitychange', maj);
  if ('serviceWorker' in navigator) navigator.serviceWorker.addEventListener('message', maj);
  return B;
}
