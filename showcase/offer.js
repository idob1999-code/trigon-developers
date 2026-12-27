/* TRIGON · חלון "לפרטים" ליזם. קובץ אחד לכל עמודי הדמו.
   פותחים עם TrigonOffer.open(), או בקישור ישיר: showcase/#details
   טלפון, וואטסאפ וטופס: CFG. */
(() => {
  const CFG = {
    phone: '050-488-0027', tel: '+972504880027', wa: '972504880027',
    waText: 'היי עידו, ראיתי את הדמו של TRIGON ואשמח לשמוע על תצוגה כזו לפרויקט שלנו: ',
    form: { url: 'https://docs.google.com/forms/d/e/1FAIpQLSeGHw45y0aOaI2OTARe_tbvgjYz7_UVYcHkPuA4adkuJNDciA/formResponse', project: 'entry.537507744', name: 'entry.1950100689', phone: 'entry.473907829', apt: 'entry.1896030959', details: 'entry.1508563015' }
  };
  const LOGO = new URL('src/logotrigon.jpg', (document.currentScript && document.currentScript.src) || location.href).href;
  const waHref = 'https://wa.me/' + CFG.wa + '?text=' + encodeURIComponent(CFG.waText);

  const css = `
  .tof{position:fixed;inset:0;z-index:95;background:#080604d9;display:none;align-items:center;justify-content:center;font-family:Heebo,system-ui,sans-serif;direction:rtl}
  .tof.open{display:flex}
  .tof *{box-sizing:border-box;margin:0;padding:0}
  .tof-box{position:relative;display:flex;flex-direction:column;width:min(960px,94vw);max-height:min(760px,94vh);background:#16110c;color:#f3ece0;border:1px solid #e9c46a55;border-radius:22px;overflow:hidden;box-shadow:0 30px 80px #000c}
  .tof-x{position:absolute;top:calc(12px + env(safe-area-inset-top));left:12px;z-index:2;width:44px;height:44px;border:0;border-radius:50%;background:#ffffff1c;color:#fff;font:inherit;font-size:17px;cursor:pointer}
  .tof-in{overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;padding:28px 30px 22px;display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,1fr);gap:22px 34px;align-items:start}
  .tof-hd{grid-column:1/-1;padding-left:54px}
  .tof .tof-logo{display:block;width:176px;height:auto;border-radius:12px;margin-bottom:14px}
  .tof h2{font-size:29px;line-height:1.2;font-weight:800;text-wrap:balance}
  .tof-hd p{margin-top:9px;font-size:16px;line-height:1.55;color:#d8cdbd;max-width:62ch}
  .tof h3{font-size:17px;font-weight:700;color:#e9c46a;margin-bottom:9px}
  .tof ul,.tof ol{list-style:none;display:grid;gap:9px;font-size:15px;line-height:1.5;color:#e5dccd}
  .tof li{position:relative;padding-right:24px}
  .tof ul li:before{content:'✓';position:absolute;right:0;color:#e9c46a;font-weight:700}
  .tof ol{counter-reset:s}.tof ol li{counter-increment:s}
  .tof ol li:before{content:counter(s);position:absolute;right:0;color:#e9c46a;font-weight:800}
  .tof li b{color:#fff;font-weight:700}
  .tof-sec+.tof-sec,.tof-price+.tof-fm{margin-top:22px}
  .tof-pr{background:#e9c46a;color:#1a140c;border-radius:16px;padding:16px 18px}
  .tof-pr h3{color:#1a140c;margin:0;font-size:15px}
  .tof-pr .big{font-size:26px;line-height:1.15;font-weight:800;margin:4px 0 6px}
  .tof-pr p{font-size:14px;line-height:1.45}
  .tof-small{font-size:13px;line-height:1.5;color:#b9ad9c;margin-top:10px}
  .tof form{display:grid;gap:8px;margin-top:4px}
  .tof label{font-size:13px;color:#d8cdbd;display:grid;gap:4px}
  .tof input{width:100%;min-height:46px;background:#0d0a07;border:1px solid #ffffff33;border-radius:11px;padding:10px 12px;color:#fff;font:inherit;font-size:16px}
  .tof input[aria-invalid=true]{border-color:#ff8f7a}
  .tof-err{font-size:13px;color:#ffb4a5;min-height:0}
  .tof-send{min-height:46px;border:1px solid #e9c46a;border-radius:12px;background:transparent;color:#e9c46a;font:inherit;font-size:16px;font-weight:700;cursor:pointer}
  .tof-ok{background:#0d0a07;border:1px solid #e9c46a55;border-radius:12px;padding:14px;font-size:15px;line-height:1.5}
  .tof-bar{display:grid;grid-template-columns:1.5fr 1fr;gap:10px;padding:12px 30px calc(14px + env(safe-area-inset-bottom));border-top:1px solid #ffffff1f;background:#1d1710}
  .tof-bar a{display:flex;align-items:center;justify-content:center;min-height:50px;border-radius:14px;text-decoration:none;font-weight:800;font-size:17px;text-align:center}
  .tof-wa{background:#25d366;color:#06230f}.tof-tel{border:1px solid #f3ece066;color:#f3ece0}
  .tof :focus-visible{outline:3px solid #fff;outline-offset:2px}
  @media (max-width:760px){
    .tof{align-items:stretch}
    .tof-box{width:100%;max-height:none;height:100%;border:0;border-radius:0}
    .tof-in{flex:1;grid-template-columns:minmax(0,1fr);padding:calc(20px + env(safe-area-inset-top)) 18px 20px;gap:20px}
    .tof-hd{padding-left:0}.tof .tof-logo{width:144px;margin-bottom:12px}.tof h2{font-size:25px}.tof-side{display:contents}.tof-hd{order:-2}.tof-price{order:-1}.tof-fm{order:1}
    .tof-bar{padding:10px 14px calc(12px + env(safe-area-inset-bottom))}.tof-bar a{font-size:16px}
    .tof-price+.tof-fm{margin-top:0}
  }`;

  const priceHtml = `
    <div class="tof-pr">
      <h3>המחיר</h3>
      <div class="big">תשלום אחד, בלי מנוי</div>
      <p>המחיר קבוע לפרויקט, לפי מספר הדירות. כתבו לנו כמה דירות יש, ותקבלו אותו בתשובה הראשונה.</p>
    </div>`;

  const formHtml = `
    <form novalidate>
      <label>שם<input id="tof-n" name="name" autocomplete="name"></label>
      <label>טלפון<input id="tof-p" name="tel" inputmode="tel" autocomplete="tel" dir="ltr" style="text-align:right"></label>
      <label>חברה ופרויקט<input id="tof-c" name="organization" autocomplete="organization"></label>
      <div class="tof-err" role="alert"></div>
      <button class="tof-send" type="submit">שלחו, ועידו יחזור אליכם</button>
    </form>`;

  let el, last;
  function build() {
    const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    el = document.createElement('div'); el.className = 'tof'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-labelledby', 'tof-t');
    el.innerHTML = `<div class="tof-box">
      <button class="tof-x" aria-label="סגירה">✕</button>
      <div class="tof-in">
        <div class="tof-hd"><img class="tof-logo" src="${LOGO}" alt="TRIGON" width="1200" height="675"><h2 id="tof-t">הקונה בוחר דירה לבד, בעמוד הפרויקט שלכם</h2>
          <p>מוסיפים לעמוד שלכם כפתור אחד. הקונה נכנס לבניין, בוחר קומה ודירה ורואה מחיר וזמינות. אליכם מגיעה פנייה עם מספר הדירה שהוא רוצה.</p></div>
        <div class="tof-main">
          <div class="tof-sec"><h3>מה אתם מקבלים</h3><ul>
            <li><b>הבניין שלכם:</b> קומות ודירות לבחירה, לפי תוכניות האדריכל.</li>
            <li><b>מחיר וזמינות:</b> הצוות שלכם מעדכן בטבלה פשוטה, והעמוד מתעדכן.</li>
            <li><b>תוכנית לכל סוג דירה,</b> וטריילר קצר לדירה אחת שתבחרו. למשל זו שהכי קשה למכור.</li>
            <li><b>פניות עם מספר דירה,</b> ישר לצוות המכירות שלכם.</li>
            <li><b>שורת קוד אחת באתר שלכם.</b> העמוד והגלריה נשארים כמו שהם, והאחסון עלינו עד סוף השיווק.</li>
          </ul><p class="tof-small">הסיור החופשי בין החדרים, שרואים בפנטהאוז של הדמו, הוא תוספת ולא כלול במחיר.</p></div>
          <div class="tof-sec"><h3>מה קורה אחרי שפונים</h3><ol>
            <li><b>שיחה של 10 דקות</b> על הפרויקט ועל הדירות שקשה למכור.</li>
            <li><b>אתם שולחים</b> תוכניות אדריכל וטבלת דירות.</li>
            <li><b>אתם רואים טיוטה ומאשרים,</b> עם שני סבבי תיקונים.</li>
            <li><b>עולים לאוויר</b> תוך 10 ימים מקבלת התוכניות.</li>
          </ol></div>
          <p class="tof-small">THE WHITE הוא בניין שהמצאנו כדי להראות איך זה עובד. המחירים והזמינות בו לדוגמה.</p>
        </div>
        <div class="tof-side"><div class="tof-price">${priceHtml}</div>
          <div class="tof-fm"><h3>נוח יותר שנחזור אליכם?</h3><div class="tof-f">${formHtml}</div></div></div>
      </div>
      <div class="tof-bar"><a class="tof-wa" target="_blank" rel="noopener" href="${waHref}">כתבו לנו בוואטסאפ</a><a class="tof-tel" href="tel:${CFG.tel}"><span dir="ltr">${CFG.phone}</span></a></div>
    </div>`;
    document.body.appendChild(el);
    el.querySelector('.tof-x').onclick = close;
    el.addEventListener('click', e => { if (e.target === el) close(); });
    el.querySelector('form').onsubmit = submit;
    // הדמו מאזין למקלדת ולמגע ברקע: לא מעבירים אליו מה שקורה בחלון
    ['keydown', 'pointerdown', 'wheel', 'touchstart'].forEach(t => el.addEventListener(t, e => { if (e.key !== 'Escape' && e.key !== 'Tab') e.stopPropagation(); }, { passive: true }));
  }
  function submit(e) {
    e.preventDefault();
    const f = e.target, n = f.querySelector('#tof-n'), p = f.querySelector('#tof-p'), c = f.querySelector('#tof-c'), err = f.querySelector('.tof-err'), btn = f.querySelector('.tof-send');
    const badN = !n.value.trim(), badP = p.value.replace(/\D/g, '').length < 9;
    n.setAttribute('aria-invalid', badN); p.setAttribute('aria-invalid', badP);
    if (badN || badP) { err.textContent = badN && badP ? 'חסרים שם וטלפון.' : badN ? 'חסר שם.' : 'מספר הטלפון קצר מדי.'; (badN ? n : p).focus(); return; }
    err.textContent = ''; btn.disabled = true; btn.textContent = 'שולח…';
    const done = html => { el.querySelector('.tof-f').innerHTML = `<div class="tof-ok" role="status">${html}</div>`; };
    const b = new URLSearchParams();
    b.append(CFG.form.project, 'יזם · דף המכירה'); b.append(CFG.form.name, n.value.trim()); b.append(CFG.form.phone, p.value.trim()); b.append(CFG.form.apt, '');
    b.append(CFG.form.details, 'יזם · רוצה תצוגה לפרויקט' + (c.value.trim() ? ' · ' + c.value.trim() : ''));
    fetch(CFG.form.url, { method: 'POST', mode: 'no-cors', body: b })
      .then(() => done('<b>תודה, קיבלנו.</b> עידו יחזור אליכם.<br>רוצים להקדים? כתבו בוואטסאפ, למטה.'))
      .catch(() => { btn.disabled = false; btn.textContent = 'לנסות שוב'; err.textContent = 'השליחה לא עברה. אפשר לנסות שוב, או לכתוב בוואטסאפ למטה.'; });
  }
  function open() { if (!el) build(); last = document.activeElement; el.classList.add('open'); el.querySelector('.tof-in').scrollTop = 0; el.querySelector('.tof-x').focus({ preventScroll: true }); }
  function close() { if (!el) return; el.classList.remove('open'); if (last && last.focus) last.focus({ preventScroll: true }); }
  addEventListener('keydown', e => {
    if (!el || !el.classList.contains('open')) return;
    if (e.key === 'Escape') return close();
    if (e.key !== 'Tab') return;
    const f = [...el.querySelectorAll('button,a[href],input')].filter(x => !x.disabled), a = f[0], z = f[f.length - 1];
    if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
  });
  document.querySelectorAll('.tstrip').forEach(s => s.addEventListener('click', e => { e.preventDefault(); open(); }));
  if (/^#details\b/.test(location.hash)) open();
  window.TrigonOffer = { open, close };
})();
