// طفّيها — the first-launch welcome (design: Claude Design «Tafiha Onboarding», 6 screens).
// Shown once, before the interview. «اسأل دكتور» appears only while the service is switched
// on in the admin area. Resolves 'start' (go to the interview) or 'login' («عندي حساب»).
import { tr, EN, LANG, setLang } from './i18n.js';

// in English the screens run left to right, so every move along the track is mirrored
const DIR = EN ? -1 : 1;
// the other language, offered on the last welcome screen
const LANG_BTN = `<button class="intro-lang-btn" type="button" data-lang="${EN ? 'ar' : 'en'}" lang="${EN ? 'ar' : 'en'}">${EN ? 'العربية' : 'English'}</button>`;

const SEEN = 'tafiha.intro';
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;

// The 3D mark video (css/app.css .mark3d): its first frame shows at once as the poster, then it
// plays. If it can't load, the drawn mark comes back. With reduced motion only the still shows.
const MARK3D = '<video class="mark3d-video" src="assets/brand/tafiha-mark-3d.mp4" poster="assets/brand/tafiha-mark-3d-poster.webp" muted autoplay loop playsinline disablepictureinpicture preload="auto" aria-hidden="true" tabindex="-1"></video>';
export function liveMark(video) {
  if (!video) return;
  const fallback = () => video.parentElement?.classList.add('fallback');
  if (video.error) fallback();
  else video.addEventListener('error', fallback, { once: true });
  if (RM) { video.removeAttribute('autoplay'); video.preload = 'none'; video.pause(); return; }
  video.muted = true;
  video.play().catch(() => {});
}

export function seen() {
  try { return localStorage.getItem(SEEN) === '1'; } catch { return false; }
}
function markSeen() {
  try { localStorage.setItem(SEEN, '1'); } catch { /* shows again next time */ }
}

// line icons drawn for this screen set, same style as the app's sprite (.ico)
const ico = (body, cls = '') => `<svg class="ico ${cls}" viewBox="0 0 24 24" aria-hidden="true">${body}</svg>`;
const I = {
  check: ico('<path d="M5 12.5l4.5 4.5L19 7.5"/>'),
  next: ico('<use href="#i-arrow"/>'),
  back: ico('<use href="#i-arrow" transform="rotate(180 12 12)"/>'),
  timer: ico('<circle cx="12" cy="13" r="7.5"/><path d="M12 9.5V13l2.5 1.5M9.5 3h5"/>'),
  chat: ico('<path d="M4.5 19.5l1.2-3.6A7.8 7.8 0 1 1 8.6 18.6z"/><path d="M9 10.5h6M9 13.5h4"/>'),
  path: ico('<circle cx="6" cy="18" r="2"/><circle cx="18" cy="6" r="2"/><path d="M8 18h7a3 3 0 0 0 0-6H9a3 3 0 0 1 0-6h7"/>'),
  download: ico('<use href="#i-download"/>'),
  medal: ico('<circle cx="12" cy="14.5" r="5"/><path d="M9 10.2 6.5 3.5h4L12 7l1.5-3.5h4L15 10.2"/>'),
  goal: ico('<path d="M4 15v-2.5a8 8 0 0 1 16 0V15"/><rect x="3.5" y="14" width="4" height="6" rx="1.6"/><rect x="16.5" y="14" width="4" height="6" rx="1.6"/>'),
  story: ico('<use href="#i-story"/>'),
  doctor: ico('<path d="M6.5 3.5V8a3.5 3.5 0 0 0 7 0V3.5"/><path d="M10 11.5V14a4.5 4.5 0 0 0 9 0v-1.5"/><circle cx="19" cy="10.5" r="2"/>'),
  phone: ico('<path d="M6.2 4h2.6l1.4 3.7-1.9 1.4a10.5 10.5 0 0 0 6.6 6.6l1.4-1.9 3.7 1.4v2.6a1.6 1.6 0 0 1-1.7 1.6A15 15 0 0 1 4.6 5.7 1.6 1.6 0 0 1 6.2 4z"/>'),
  video: ico('<rect x="3" y="6.5" width="12.5" height="11" rx="2.5"/><path d="m15.5 10.5 5-3v9l-5-3"/>'),
  lock: ico('<rect x="5" y="10.5" width="14" height="9.5" rx="2"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/>'),
};

const mark = (h, dark = true) => `<img class="intro-mark" src="assets/brand/tafiha-mark-transparent-${dark ? 'dark' : 'light'}.svg" alt="" width="${Math.round(h * 128 / 166)}" height="${h}">`;
const step = (n, text, accent = false) => `<li><span class="intro-num${accent ? ' accent' : ''}">${n}</span><span>${text}</span></li>`;
const tip = (icon, text) => `<li><span class="intro-tip-ico">${icon}</span><span>${text}</span></li>`;

// the welcome: one screen, then the account (the interview comes right after signing up)
function single() {
  const hero = screens(false)[0];
  return [{
    ...hero, last: true,
    title: tr('أهلاً فيك بطفّيها', 'Welcome to Tafiha'),
    sub: tr('سجاير، فيب، أو أرجيلة؟ بنطفّيها سوا، ببلاش.', 'Cigarettes, vape or shisha? We’ll quit it together, for free.'),
    points: [tr('خطة ترك على مقاسك بعد أسئلة سريعة', 'A quit plan made for you after a few quick questions'), tr('زر «عندي رغبة» للحظات الصعبة', 'A “Craving” button for the hard moments'), tr('عدّاد لأيامك والمصاري اللي وفّرتها', 'A counter for your days and the money you’ve saved')],
  }];
}

function screens(consult) {
  const list = [
    {
      id: 'welcome', dark: true, title: tr('أهلاً فيك بطفّيها', 'Welcome to Tafiha'),
      sub: tr('سجاير، فيب، أو أرجيلة؟ بنطفّيها سوا، خطوة خطوة.', 'Cigarettes, vape or shisha? We’ll quit it together, step by step.'),
      body: `
        <div class="mark3d intro-hero-wrap">
        <svg class="intro-hero" viewBox="226 -200 160 216" width="220" height="297" aria-hidden="true">
          <path class="intro-smoke" d="M306 -50 C 298 -78, 318 -98, 306 -124 C 296 -146, 316 -164, 304 -192"/>
          <path d="M269.8 -74.3 A 46 46 0 1 0 342.2 -74.3" fill="none" stroke="#fff" stroke-width="24"/>
          <g transform="rotate(-22 306 -46)">
            <rect x="294" y="-147" width="24" height="36" fill="#E5A548"/>
            <rect x="294" y="-108" width="24" height="50" fill="#fff"/>
            <rect class="intro-ember" x="294" y="-55" width="24" height="15"/>
          </g>
        </svg>
        ${MARK3D}
        </div>
        <div class="intro-kinds"><figure><img src="assets/icons/cig.webp" alt="" width="76" height="76"><figcaption>${tr('سجاير', 'Cigarettes')}</figcaption></figure><figure><img src="assets/icons/vape.webp" alt="" width="76" height="76"><figcaption>${tr('فيب', 'Vape')}</figcaption></figure><figure><img src="assets/icons/hookah.webp" alt="" width="76" height="76"><figcaption>${tr('أرجيلة', 'Shisha')}</figcaption></figure></div>`,
    },
    {
      id: 'plan', title: tr('خطة إلك إنت', 'A plan just for you'),
      sub: tr('أسئلة متل عيادة الإقلاع، وبالآخر بتاخد تقرير وخطة على قدّك.', 'Questions like a quit clinic’s, and at the end you get a report and a plan that fits you.'),
      body: `
        <div class="intro-card intro-report">
          <div class="intro-card-head"><b>${tr('تقريرك وخطتك', 'Your report and plan')}</b>${mark(25)}</div>
          <dl>
            <div><dt>${tr('مستوى الاعتماد', 'Dependence level')}</dt><dd>${tr('متوسط', 'Moderate')} <span class="intro-level" aria-hidden="true"><i></i><i></i><i></i></span></dd></div>
            <div><dt>${tr('الطريقة', 'Method')}</dt><dd>${tr('توقف مباشر بيوم محدد', 'Stop completely on a set day')}</dd></div>
            <div><dt>${tr('العلاج البديل', 'Nicotine replacement')}</dt><dd>${tr('علكة نيكوتين 4mg', 'Nicotine gum 4 mg')}</dd></div>
            <div><dt>${tr('يوم الطفي', 'Quit day')}</dt><dd class="ember">${tr('الخميس', 'Thursday')}</dd></div>
          </dl>
          <span class="intro-pill">${I.download}${tr('نزّل التقرير PDF', 'Download the PDF report')}</span>
        </div>
        <ul class="intro-tips">
          ${tip(I.timer, tr('تقريباً 5 دقايق', 'About 5 minutes'))}
          ${tip(I.chat, tr('أسئلة عن: قديش بتدخن، أول سيجارة بعد ما تصحى، محاولاتك قبل، صحتك وأدويتك، وشو بيحرّك الرغبة عندك', 'Questions about how much you smoke, your first cigarette after waking, your earlier attempts, your health and medicines, and what sets off your cravings'))}
          ${tip(I.path, tr('الطريقة إلك: توقف مباشر، أو تخفيف تدريجي، وعلكة النيكوتين إذا بتناسبك', 'The method that suits you: stopping at once or cutting down gradually, plus nicotine gum if it suits you'))}
        </ul>`,
    },
    {
      id: 'wave', title: tr('الرغبة موجة، وبتعدّي', 'A craving is a wave, and it passes'),
      sub: tr('كبسة وحدة على «عندي رغبة» وبنمرق الموجة سوا.', 'One tap on “Craving” and we ride out the wave together.'),
      body: `
        <div class="intro-card intro-breath-card">
          <div class="intro-breath">
            <i class="intro-breath-ring" aria-hidden="true"></i>
            <i class="intro-breath-fill" aria-hidden="true"></i>
            <span class="intro-breath-in"><b>${tr('شهيق', 'Breathe in')}</b><small>${tr('4 ثواني', '4 seconds')}</small></span>
            <span class="intro-breath-out"><b>${tr('زفير', 'Breathe out')}</b><small>${tr('6 ثواني', '6 seconds')}</small></span>
          </div>
          <div class="intro-tabbar" aria-hidden="true">
            ${ico('<use href="#i-home"/>')}${ico('<use href="#i-plan"/>')}
            <span class="intro-crave"><i></i><small>${tr('عندي رغبة', 'Craving')}</small></span>
            ${ico('<use href="#i-body"/>')}${ico('<use href="#i-wins"/>')}
          </div>
        </div>
        <ol class="intro-steps">
          ${step(1, tr('قيّم رغبتك من 1 لـ 10', 'Rate your craving from 1 to 10'))}
          ${step(2, tr('شو حرّكها؟ (قهوة، توتر، بعد الأكل، مع الشباب…)', 'What set it off? (coffee, stress, after eating, with friends…)'))}
          ${step(3, tr('خطة لهالموقف بالذات', 'A plan for that exact situation'))}
          ${step(4, tr('موجة 3 دقايق بنفس هادي', 'A 3-minute wave with calm breathing'), true)}
          ${step(5, tr('قيّم كمان مرة، وشوف قديش نزلت', 'Rate it again and see how far it dropped'))}
        </ol>`,
    },
    {
      id: 'days', title: tr('كل يوم إلك', 'Every day counts for you'),
      sub: tr('عدّاد أيامك، وقديش وفّرت، وصحتك كيف عم ترجع.', 'Your day counter, how much you’ve saved, and how your health is coming back.'),
      body: `
        <div class="intro-card intro-days">
          <span class="intro-label">${tr('صارلك طافيها', 'Smoke-free for')}</span>
          <div class="intro-clock"><span><b class="big">12</b>${tr('يوم', 'days')}</span><span><b>4</b><small>${tr('ساعات', 'hours')}</small></span><span><b>37</b><small>${tr('دقيقة', 'minutes')}</small></span></div>
          <div class="intro-duo">
            <div><span><b>34.20</b>${tr('دينار', 'JOD')}</span><small>${tr('وفّرت', 'saved')}</small></div>
            <div><b>240</b><small>${tr('سيجارة ما دخّنتها', 'cigarettes not smoked')}</small></div>
          </div>
          <div class="intro-mile">
            <p><span class="intro-mile-ico">${I.medal}</span><span><b>${tr('أسبوع:', '1 week:')}</b> ${tr('عدّيت أصعب أسبوع. الرغبات بتصير أقصر وأبعد عن بعض.', 'You\u2019ve made it through the hardest week. Cravings get shorter and further apart.')}</span></p>
            <i class="intro-bar" style="--p:74%"></i>
            <small>${tr('الإنجاز الجاي: أسبوعين', 'Next milestone: 2 weeks')}</small>
          </div>
        </div>
        <div class="intro-row">
          <div class="intro-goal"><span>${I.goal}${tr('سماعات: 34 من 120 دينار', 'Headphones: 34 of 120 JOD')}</span><i class="intro-bar" style="--p:28%"></i></div>
          <span class="intro-share">${I.story}${tr('شارك بالستوري', 'Share to your story')}</span>
        </div>`,
    },
    consult && {
      id: 'doctor', title: tr('اسأل دكتور', 'Ask a doctor'),
      sub: tr('استشارة مجانية مع دكتور مختص، على التلفون أو بـ Google Meet.', 'A free consultation with a specialist doctor, by phone or on Google Meet.'),
      body: `
        <div class="intro-card intro-doctor">
          <span class="intro-badge">${tr('مجانية', 'Free')}</span>
          <div class="intro-doc"><span class="intro-doc-ico">${I.doctor}</span><span><b>${tr('دكتور مختص', 'A specialist doctor')}</b><small>${tr('بالإقلاع عن التدخين', 'in stopping smoking')}</small></span></div>
          <div class="intro-ways"><span>${I.phone}${tr('اتصال', 'Phone call')}</span><span>${I.video}Google Meet</span></div>
        </div>
        <p class="intro-label strong">${tr('كيف بتشتغل', 'How it works')}</p>
        <ol class="intro-steps">
          ${step(1, tr('اطلب استشارة من التطبيق', 'Request a consultation in the app'))}
          ${step(2, tr('اختار: اتصال ولا Google Meet، والوقت اللي بيناسبك', 'Choose a phone call or Google Meet, and a time that suits you'))}
          ${step(3, tr('الدكتور بيتواصل معك، أو بيبعتلك رابط الـ Meet', 'The doctor contacts you, or sends you the Meet link'))}
        </ol>
        <p class="intro-note">${I.lock}${tr('الدكتور بيشوف ملخص خطتك بس إذا إنت وافقت.', 'The doctor sees a summary of your plan only if you agree.')}</p>`,
    },
    {
      id: 'ready', title: tr('جاهز؟', 'Ready?'), sub: tr('بتاخد منك 5 دقايق.', 'It takes you 5 minutes.'), last: true,
      body: `
        <div class="intro-card intro-timeline">
          ${[
            tr('أسئلة سريعة عنك وعن عادتك', 'Quick questions about you and your habit'),
            tr('حساب مجاني بإيميلك، حتى تنحفظ خطتك على كل أجهزتك', 'A free account with your email, so your plan is saved on all your devices'),
            tr('تقريرك وخطتك، وبتبلّش', 'Your report and plan, and you begin'),
          ].map((t, i) => `<div class="intro-tl${i === 2 ? ' end' : ''}"><span class="intro-num big${i === 2 ? ' ember' : ''}">${i + 1}</span><span>${t}</span></div>`).join('')}
        </div>
        ${consult ? `<p class="intro-soft">${I.doctor}${tr('ووقت ما بدك، اسأل دكتور مجاناً.', 'And whenever you want, ask a doctor for free.')}</p>` : ''}`,
    },
  ];
  return list.filter(Boolean);
}

// One page per screen, side by side on a track that follows the finger. In Arabic the next
// screen sits to the left, so dragging to the right moves on. Letting go snaps to the nearest
// screen (a quick flick is enough); the ends resist; the content trails the page slightly.
const SNAP = 'transform 380ms cubic-bezier(.2,.8,.2,1)';

function pageHTML(s, i, list) {
  const dots = list.map((_, j) => `<i class="${j === i ? 'on' : ''}"></i>`).join('');
  return `
    <section class="intro-page" data-theme="${s.dark ? 'dark' : 'light'}" data-screen="${s.id}" aria-label="${tr(`${i + 1} من ${list.length}`, `${i + 1} of ${list.length}`)}">
      <div class="intro-screen">
        ${s.dark
          ? `<div class="intro-brand"><img src="assets/brand/tafiha-logo-transparent-light.svg" alt="${tr('طفّيها', 'Tafiha')}" width="132" height="76"></div>`
          : `<div class="intro-top">
              <button class="intro-round" type="button" data-back aria-label="${tr('رجوع', 'Back')}">${I.back}</button>
              ${s.last ? '' : `<button class="intro-skip" type="button" data-skip>${tr('تخطّي', 'Skip')}</button>`}
            </div>`}
        <div class="intro-main">
          ${s.last ? mark(55) : ''}
          ${s.dark ? `<div class="intro-visual intro-depth">${s.body}</div>` : ''}
          <h1 class="intro-title" tabindex="-1">${s.title}</h1>
          <p class="intro-sub">${s.sub}</p>
          ${s.points ? `<ul class="intro-points">${s.points.map((p) => `<li>${I.check}<span>${p}</span></li>`).join('')}</ul>` : ''}
          ${s.dark ? '' : `<div class="intro-body intro-depth">${s.body}</div>`}
        </div>
        <div class="intro-foot">
          ${list.length > 1 ? `<div class="intro-dots" aria-hidden="true">${dots}</div>` : ''}
          ${s.last
            ? `<button class="intro-btn" type="button" data-start>${list.length > 1 ? tr('ابدأ استشارتك', 'Start your consultation') : tr('ابدأ ببلاش', 'Start for free')}</button>
               <button class="intro-btn line" type="button" data-login>${tr('عندي حساب', 'I have an account')}</button>
               <p class="intro-fine">${tr('بياناتك إلك. ما في إعلانات، وما منبيعها لحدا.', 'Your data is yours. No ads, and we never sell it to anyone.')}</p>
               <div class="intro-lang">${LANG_BTN}</div>`
            : `<button class="intro-btn" type="button" data-next>${tr('التالي', 'Next')}${I.next}</button>`}
        </div>
      </div>
    </section>`;
}

export function run({ consult = false, one = false } = {}) {
  return new Promise((resolve) => {
    const list = one ? single() : screens(consult);
    const last = list.length - 1;
    let pos = 0;
    let width = 0;
    const covered = [...document.body.children].filter((el) => !['SCRIPT', 'SVG'].includes(el.tagName.toUpperCase()));
    const inertBefore = covered.map((el) => el.inert);
    covered.forEach((el) => { el.inert = true; });

    const root = document.createElement('div');
    // 'enter': the first screen arrives piece by piece (css/onboarding.css)
    root.className = `intro${RM ? ' still' : ' enter'}`;
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-modal', 'true');
    root.setAttribute('aria-label', tr('أهلاً فيك بطفّيها', 'Welcome to Tafiha'));
    root.innerHTML = `<div class="intro-track">${list.map((s, i) => pageHTML(s, i, list)).join('')}</div>`;
    document.body.appendChild(root);
    const track = root.querySelector('.intro-track');
    const pages = [...track.children];
    liveMark(root.querySelector('.mark3d-video'));

    // offset: how far the finger has dragged, in px (positive = towards the next screen)
    function place(offset = 0, animate = true) {
      const t = animate && !RM ? SNAP : 'none';
      track.style.transition = t;
      track.style.transform = `translate3d(${DIR * (pos * width + offset)}px, 0, 0)`;
      const f = pos + (width ? offset / width : 0);
      // only the pages next to the current one can be on screen; the rest keep their place
      pages.forEach((p, i) => {
        if (Math.abs(i - pos) > 1 && offset) return;
        p.style.setProperty('--o', Math.max(-1, Math.min(1, i - f)).toFixed(4));
        p.style.setProperty('--snap', t);
      });
    }

    function settle() {
      pages.forEach((p, i) => {
        p.inert = i !== pos;
        if (i !== pos) p.setAttribute('aria-hidden', 'true'); else p.removeAttribute('aria-hidden');
      });
      root.dataset.theme = list[pos].dark ? 'dark' : 'light';
    }

    function go(to, animate = true) {
      const target = Math.max(0, Math.min(last, to));
      const moved = target !== pos;
      pos = target;
      place(0, animate);
      settle();
      if (moved) setTimeout(() => pages[pos].querySelector('.intro-title').focus({ preventScroll: true }), animate && !RM ? 400 : 0);
    }

    function finish(v) {
      markSeen();
      window.removeEventListener('resize', onResize);
      root.remove();
      covered.forEach((el, i) => { el.inert = inertBefore[i]; });
      resolve(v);
    }

    root.addEventListener('click', (ev) => {
      if (dragged) { ev.stopPropagation(); ev.preventDefault(); return; }
      const b = ev.target.closest('button');
      if (!b) return;
      if ('next' in b.dataset) go(pos + 1);
      else if ('back' in b.dataset) go(pos - 1);
      else if ('skip' in b.dataset) go(last);
      else if ('start' in b.dataset) finish('start');
      else if ('login' in b.dataset) finish('login');
      else if (b.dataset.lang && b.dataset.lang !== LANG) setLang(b.dataset.lang);
    }, true);

    // ---- dragging
    let drag = null;
    let dragged = false;
    track.addEventListener('pointerdown', (ev) => {
      if (!ev.isPrimary || (ev.pointerType === 'mouse' && ev.button !== 0)) return;
      drag = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, dx: 0, axis: null, trail: [[ev.timeStamp, ev.clientX]] };
      dragged = false;
    });
    track.addEventListener('pointermove', (ev) => {
      if (!drag || ev.pointerId !== drag.id) return;
      const dx = DIR * (ev.clientX - drag.x);
      const dy = ev.clientY - drag.y;
      if (!drag.axis) {
        if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
        drag.axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
        if (drag.axis === 'x') {
          try { track.setPointerCapture(ev.pointerId); } catch { /* the pointer already ended */ }
          root.classList.add('dragging');
          dragged = true;
        }
      }
      if (drag.axis !== 'x') return;
      ev.preventDefault();
      // no screen before the first or after the last: the page gives a little and comes back
      const edge = (pos === 0 && dx < 0) || (pos === last && dx > 0);
      drag.dx = edge ? dx / (1 + Math.abs(dx) / (width * 0.25)) * 0.5 : dx;
      drag.trail.push([ev.timeStamp, ev.clientX]);
      if (drag.trail.length > 6) drag.trail.shift();
      place(drag.dx, false);
    });
    const end = (ev) => {
      if (!drag || ev.pointerId !== drag.id) return;
      const d = drag;
      drag = null;
      root.classList.remove('dragging');
      if (d.axis !== 'x') return;
      const [t0, x0] = d.trail[0];
      const [t1, x1] = d.trail[d.trail.length - 1];
      const v = t1 > t0 ? DIR * (x1 - x0) / (t1 - t0) : 0; // px per ms; positive = towards the next screen
      let to = pos;
      if (d.dx > width * 0.22 || (v > 0.35 && d.dx > 0)) to = pos + 1;
      else if (d.dx < -width * 0.22 || (v < -0.35 && d.dx < 0)) to = pos - 1;
      go(to);
      setTimeout(() => { dragged = false; }, 0);
    };
    track.addEventListener('pointerup', end);
    // iOS: once a sideways drag has started, the page must not start scrolling under it
    track.addEventListener('touchmove', (ev) => { if (drag && drag.axis === 'x') ev.preventDefault(); }, { passive: false });
    // if the system takes the touch away mid-drag, finish it like a release instead of freezing
    track.addEventListener('pointercancel', end);
    track.addEventListener('lostpointercapture', end);
    root.addEventListener('dragstart', (ev) => ev.preventDefault());

    root.addEventListener('keydown', (ev) => {
      if (ev.key === (EN ? 'ArrowRight' : 'ArrowLeft')) go(pos + 1);
      else if (ev.key === (EN ? 'ArrowLeft' : 'ArrowRight')) go(pos - 1);
      else if (ev.key === 'Tab') {
        const items = [...pages[pos].querySelectorAll('button')];
        const first = items[0];
        const lastItem = items.at(-1);
        if (ev.shiftKey && (document.activeElement === first || document.activeElement.classList.contains('intro-title'))) { ev.preventDefault(); lastItem.focus(); }
        else if (!ev.shiftKey && document.activeElement === lastItem) { ev.preventDefault(); first.focus(); }
      }
    });

    // The welcome screen must show its title, line and three points without scrolling. Phones differ
    // in height and English runs longer than Arabic, so measure: if the words don't fit, the big mark
    // steps aside (the logo above carries it), then everything tightens a little. Layout offsets are
    // used, not scrollHeight, so the opening animation's movement doesn't count as overflow.
    function fit() {
      for (const p of pages) {
        const main = p.querySelector('.intro-main');
        if (!p.querySelector('.intro-hero-wrap') || !main) continue;
        p.classList.remove('fit0', 'fit1', 'fit2');
        if (innerWidth >= 1000) continue;
        const over = () => {
          const first = main.firstElementChild, last = main.lastElementChild;
          if (!first || !last) return false;
          return last.offsetTop + last.offsetHeight - first.offsetTop + parseFloat(getComputedStyle(main).paddingTop) > main.clientHeight + 1;
        };
        if (over()) p.classList.add('fit0');
        if (over()) { p.classList.remove('fit0'); p.classList.add('fit1'); }
        if (over()) p.classList.add('fit2');
      }
    }
    function onResize() { width = root.clientWidth; place(0, false); fit(); }
    window.addEventListener('resize', onResize);
    width = root.clientWidth;
    fit();
    document.fonts?.ready.then(fit);
    place(0, false);
    settle();
    pages[0].querySelector('.intro-title').focus({ preventScroll: true });
  });
}
