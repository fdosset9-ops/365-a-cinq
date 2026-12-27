// L'appareil photo de l'app : jamais de flash, et le selfie est enregistré comme dans un miroir.
const Camera = {
  flux: null, avant: false, cle: '365-camera',
  possible: () => !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia),
  arreter() { if (this.flux) this.flux.getTracks().forEach(t => t.stop()); this.flux = null; },
  async allumer(video) {
    this.arreter();
    const f = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: this.avant ? 'user' : 'environment', width: { ideal: 1920 }, height: { ideal: 1440 } } });
    if (!video.isConnected) { f.getTracks().forEach(t => t.stop()); return false; } // l'écran a été fermé entre-temps
    this.flux = f; video.srcObject = f; video.classList.toggle('miroir', this.avant); await video.play(); return true;
  },
  // Enregistre exactement ce que montre le cadre 4/5
  prendre(video) {
    const L = video.videoWidth, H = video.videoHeight, l = Math.min(L, H * .8), h = l / .8, c = document.createElement('canvas'); c.width = Math.round(l); c.height = Math.round(h);
    const x = c.getContext('2d'); if (this.avant) { x.translate(c.width, 0); x.scale(-1, 1); }
    x.drawImage(video, (L - l) / 2, (H - h) / 2, l, h, 0, 0, c.width, c.height); return new Promise(r => c.toBlob(r, 'image/jpeg', .95));
  },
  async retourner(blob) {
    const i = new Image(), u = URL.createObjectURL(blob); i.src = u; await i.decode(); const c = document.createElement('canvas'); c.width = i.naturalWidth; c.height = i.naturalHeight;
    const x = c.getContext('2d'); x.translate(c.width, 0); x.scale(-1, 1); x.drawImage(i, 0, 0); URL.revokeObjectURL(u); return new Promise(r => c.toBlob(r, 'image/jpeg', .9));
  }
};
try { Camera.avant = localStorage.getItem(Camera.cle) === 'avant'; } catch (e) { /* caméra arrière par défaut */ }
