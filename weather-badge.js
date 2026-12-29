/* Live Jeju weather capsule for the masthead — Open-Meteo (free, no key, CORS), 2026-12-29.
   Uses the Jeju City Hall area coordinates (33.4996, 126.5312), never the home coordinates.
   The badge (#jejuWeatherBadge) starts hidden; it is shown only after a valid reading and
   stays silently hidden on offline / timeout / error so the header layout never breaks. */
(function () {
  var API = 'https://api.open-meteo.com/v1/forecast?latitude=33.4996&longitude=126.5312&current=temperature_2m,weather_code,is_day&timezone=Asia%2FSeoul';
  var TEXT = {
    ko: { prefix: '제주 지금', cond: { clear: '맑음', partly: '구름 조금', overcast: '흐림', fog: '안개', drizzle: '이슬비', rain: '비', snow: '눈', storm: '천둥번개' } },
    zh: { prefix: '济州现在', cond: { clear: '晴', partly: '多云', overcast: '阴', fog: '雾', drizzle: '毛毛雨', rain: '雨', snow: '雪', storm: '雷雨' } },
    en: { prefix: 'Jeju now', cond: { clear: 'Clear', partly: 'Partly cloudy', overcast: 'Overcast', fog: 'Fog', drizzle: 'Drizzle', rain: 'Rain', snow: 'Snow', storm: 'Thunderstorm' } },
    ja: { prefix: '済州の今', cond: { clear: '晴れ', partly: '薄曇り', overcast: '曇り', fog: '霧', drizzle: '霧雨', rain: '雨', snow: '雪', storm: '雷雨' } }
  };
  function langKey() {
    var l = (document.documentElement.lang || 'ko').toLowerCase();
    if (l.indexOf('zh') === 0) return 'zh';
    if (l.indexOf('ja') === 0) return 'ja';
    if (l.indexOf('en') === 0) return 'en';
    return 'ko';
  }
  function kindOf(code) {
    if (code === 0) return 'clear';
    if (code === 1 || code === 2) return 'partly';
    if (code === 3) return 'overcast';
    if (code === 45 || code === 48) return 'fog';
    if (code >= 51 && code <= 57) return 'drizzle';
    if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) return 'rain';
    if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'snow';
    if (code >= 95) return 'storm';
    return 'partly';
  }
  function iconOf(kind, isDay) {
    if (kind === 'clear') return isDay === 0 ? '🌙' : '☀️';
    if (kind === 'partly') return '🌤';
    if (kind === 'overcast') return '☁️';
    if (kind === 'fog') return '🌫';
    if (kind === 'drizzle' || kind === 'rain') return '🌧';
    if (kind === 'snow') return '❄️';
    if (kind === 'storm') return '⛈️';
    return '🌤';
  }
  var state = null;
  function render() {
    var el = document.getElementById('jejuWeatherBadge');
    if (!el || !state) return;
    var t = TEXT[langKey()] || TEXT.ko;
    var cond = t.cond[state.kind] || '';
    el.textContent = '';
    var ico = document.createElement('span');
    ico.className = 'weather-ico';
    ico.setAttribute('aria-hidden', 'true');
    ico.textContent = iconOf(state.kind, state.isDay);
    var temp = document.createElement('span');
    temp.className = 'weather-temp';
    temp.textContent = state.temp + '°C';
    el.appendChild(ico);
    el.appendChild(document.createTextNode(' ' + t.prefix + ' '));
    el.appendChild(temp);
    el.appendChild(document.createTextNode(' · ' + cond));
    el.setAttribute('aria-label', t.prefix + ' ' + state.temp + '°C ' + cond);
  }
  window.__jejuWeatherRender = render;

  var el = document.getElementById('jejuWeatherBadge');
  if (!el) return;
  var ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
  var timer = setTimeout(function () { if (ctrl) { try { ctrl.abort(); } catch (e) {} } }, 6000);
  var opts = { cache: 'no-store' };
  if (ctrl) opts.signal = ctrl.signal;
  fetch(API, opts)
    .then(function (r) { if (!r.ok) throw new Error('http ' + r.status); return r.json(); })
    .then(function (j) {
      var c = j && j.current ? j.current : null;
      if (!c || typeof c.temperature_2m !== 'number' || typeof c.weather_code !== 'number') throw new Error('bad payload');
      state = {
        temp: Math.round(c.temperature_2m),
        code: c.weather_code,
        isDay: c.is_day === 1 ? 1 : 0,
        kind: kindOf(c.weather_code)
      };
      render();
      el.hidden = false;
      el.setAttribute('data-weather-code', String(c.weather_code));
    })
    .catch(function () { /* offline / timeout / error: stay hidden */ })
    .then(function () { clearTimeout(timer); });
})();
