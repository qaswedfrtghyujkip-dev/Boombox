const SB_URL = 'https://supabase.co';
const SB_KEY = 'sb_publishable_Zc981eDcno8kdUF5mU_kkg_TNZAwH-_';
const sb = (SB_URL.startsWith('http')) ? supabase.createClient(SB_URL, SB_KEY) : null;

const $ = id => document.getElementById(id);
const aud = $('aud'), vnl = $('vnl'), box = $('box'), glow = $('glow'), st = $('st');
const svBtn = $('svBtn'), ppBtn = $('ppBtn'), rpBtn = $('rpBtn'), seek = $('seek');
const drw = $('drw'), mdl = $('mdl');

const noteSVG = `<svg viewBox="0 0 100 120"><path d="M36 88V12l56-8v74M36 28l56-8" fill="none" stroke="#fceabb" stroke-width="11" stroke-linejoin="round"/><ellipse cx="22" cy="92" rx="18" ry="14" transform="rotate(-15 22 92)" fill="#fceabb"/><ellipse cx="78" cy="82" rx="18" ry="14" transform="rotate(-15 78 82)" fill="#fceabb"/></svg>`;
let curFile = null, curName = '', noteTimer = null, usr = localStorage.getItem('bb_user') || '';

function updateUserUI() {
  $('accBtn').textContent = usr ? '👤 ' + usr.split(':') : '👤 Войти';
  $('dTit').textContent = usr ? 'Облако: ' + usr.split(':') : 'Мои треки';
  $('outBtn').hidden = !usr;
  if (usr && sb) loadTracks();
  else {
    $('cnt').textContent = '0';
    $('lst').innerHTML = '<div style="color:#998870;font-size:12px;text-align:center;padding:20px">Войди в аккаунт сверху, чтобы сохранять и слушать треки с любого устройства</div>';
  }
}
updateUserUI();

function setupMediaSession(title) {
  if ('mediaSession' in navigator) {
    navigator.mediaSession.metadata = new MediaMetadata({ title, artist: (usr ? usr.split(':') : 'Guest') + ' • Golden Boombox' });
    navigator.mediaSession.setActionHandler('play', () => { aud.play(); ppBtn.textContent = '⏸'; startEffects(); });
    navigator.mediaSession.setActionHandler('pause', () => { aud.pause(); ppBtn.textContent = '▶'; stopEffects(); });
  }
}

function playTrack(src, rawName) {
  aud.pause(); stopEffects();
  curName = rawName.replace(/\.[^/.]+$/, '');
  $('vl').textContent = curName; st.textContent = 'Вставляем: ' + curName;
  vnl.classList.remove('fly'); void vnl.offsetWidth; vnl.classList.add('fly');
  if (src) aud.src = src;
  setTimeout(() => {
    aud.play().then(() => {
      st.textContent = curName; ppBtn.disabled = rpBtn.disabled = seek.disabled = false; ppBtn.textContent = '⏸';
      startEffects(); setupMediaSession(curName);
    }).catch(() => { st.textContent = 'Нажми ▶ для запуска'; ppBtn.disabled = false; ppBtn.textContent = '▶'; });
  }, 2100);
}

function startEffects() {
  box.classList.add('play'); glow.classList.add('on');
  if (!noteTimer) noteTimer = setInterval(() => {
    const n = document.createElement('div'); n.className = 'note'; n.innerHTML = noteSVG;
    const sx = (Math.random() - 0.5) * 150;
    n.style.left = `calc(50% + ${sx}px)`; n.style.top = '45%';
    n.style.setProperty('--x', (sx + (Math.random() - 0.5) * 130) + 'px');
    n.style.setProperty('--y', (-140 - Math.random() * 80) + 'px');
    n.style.setProperty('--r', ((Math.random() - 0.5) * 50) + 'deg');
    $('stg').appendChild(n); setTimeout(() => n.remove(), 1800);
  }, 400);
}

function stopEffects() { box.classList.remove('play'); glow.classList.remove('on'); clearInterval(noteTimer); noteTimer = null; }

$('fIn').onchange = e => { const f = e.target.files; if (!f) return; curFile = f; svBtn.disabled = !(usr && sb); playTrack(URL.createObjectURL(f), f.name); };
svBtn.onclick = async () => {
  if (!curFile || !usr || !sb) return;
  svBtn.disabled = true; st.textContent = 'Сохраняем в облако...';
  const cleanName = Date.now() + '_' + curFile.name.replace(/[^a-zA-Z0-9.]/g, '_');
  const { error } = await sb.storage.from('music').upload(cleanName, curFile);
  if (error) { st.textContent = 'Ошибка загрузки'; svBtn.disabled = false; return; }
  const { data } = sb.storage.from('music').getPublicUrl(cleanName);
  await sb.from('tracks').insert({ user_name: usr, track_name: curFile.name, file_url: data.publicUrl });
  st.textContent = 'Сохранено: ' + curName; loadTracks();
};

ppBtn.onclick = () => { if (aud.paused) { aud.play(); ppBtn.textContent = '⏸'; startEffects(); } else { aud.pause(); ppBtn.textContent = '▶'; stopEffects(); } };
rpBtn.onclick = () => { if (aud.src) { aud.currentTime = 0; playTrack(null, curName); } };
aud.ontimeupdate = () => { if (aud.duration) seek.value = (aud.currentTime / aud.duration) * 100; };
seek.oninput = () => { if (aud.duration) aud.currentTime = (seek.value / 100) * aud.duration; };
aud.onended = () => { stopEffects(); ppBtn.textContent = '▶'; };

$('libBtn').onclick = () => drw.classList.add('open'); $('clBtn').onclick = () => drw.classList.remove('open');
$('accBtn').onclick = () => mdl.classList.add('open'); $('mCl').onclick = () => mdl.classList.remove('open');
$('lgnBtn').onclick = () => { const u = $('uInp').value.trim(), p = $('pInp').value.trim(); if (u && p) { usr = u + ':' + p; localStorage.setItem('bb_user', usr); updateUserUI(); mdl.classList.remove('open'); if (curFile && sb) svBtn.disabled = false; } };
$('outBtn').onclick = () => { usr = ''; localStorage.removeItem('bb_user'); updateUserUI(); mdl.classList.remove('open'); };

async function loadTracks() {
  if (!sb) return;
  const { data } = await sb.from('tracks').select('*').eq('user_name', usr).order('id', { ascending: false });
  if (!data) return;
  $('cnt').textContent = data.length;
  $('lst').innerHTML = data.length ? '' : '<div style="color:#998870;font-size:12px;text-align:center;padding:20px">В облаке пока нет сохранённых песен</div>';
  data.forEach(t => {
    const item = document.createElement('div'); item.className = 'it';
    item.innerHTML = `<span>🎵 ${t.track_name.replace(/\.[^/.]+$/, '')}</span><button class="del">🗑</button>`;
    item.onclick = async ev => {
      if (ev.target.className === 'del') { await sb.from('tracks').delete().eq('id', t.id); loadTracks(); }
      else { drw.classList.remove('open'); curFile = null; svBtn.disabled = true; playTrack(t.file_url, t.track_name); }
    };
    $('lst').appendChild(item);
  });
}
