/* ═══════════════════════════════════════════
   G7 ANALYTICS DASHBOARD — dashboard.js
   ═══════════════════════════════════════════ */

'use strict';

/* ──────────────────────────────────────────
   RAW DATA  (sourced from Customer_support_data.csv, 85 907 records)
   ────────────────────────────────────────── */
const RAW = {
  revByProduct: {
    labels: ['Mobile','Electronics','Home Appl.','LifeStyle','Furniture','Books & GM','Home','GiftCard','Affiliates'],
    values: [40622927, 27745077, 16562906, 4116735, 3993370, 2860539, 1115801, 100410, 35577],
    orders: [1758, 4706, 1300, 4118, 471, 3323, 1328, 26, 166]
  },
  csatDist: {
    labels: ['★ 1','★ 2','★ 3','★ 4','★ 5'],
    values: [11230, 1283, 2558, 11219, 59617]
  },
  channelVol: {
    labels: ['Inbound','Outcall','Email'],
    values: [68142, 14742, 3023]
  },
  csatByChannel: {
    all:   { labels: ['Inbound','Outcall','Email'], values: [4.25, 4.27, 3.90] },
    dist:  {
      Inbound: [9360, 1078, 2200, 9519, 45985],
      Outcall: [1664,  179,  321, 1588, 10990],
      Email:   [ 206,   26,   37,  112,  2642]
    }
  },
  managers: [
    { name: 'John Smith',      vol: 25261, csat: 4.27, escalation: 12.1 },
    { name: 'Emily Chen',      vol: 14062, csat: 4.38, escalation:  9.8 },
    { name: 'Michael Lee',     vol: 17600, csat: 4.26, escalation: 13.2 },
    { name: 'Jennifer Nguyen', vol: 15897, csat: 4.16, escalation: 14.5 },
    { name: 'William Kim',     vol:  8568, csat: 4.12, escalation: 15.1 },
    { name: 'Olivia Tan',      vol:  4519, csat: 4.11, escalation: 15.8 }
  ],
  catVol: {
    labels: ['Returns','Order Related','Refund Related','Product Queries','Payments','Shopzilla Rel.','Feedback','Cancellation','Offers & CB','Others','App/website','Onboarding'],
    values: [44097, 23215, 4550, 3692, 2327, 2792, 2294, 2212, 480, 99, 84, 65]
  },
  csatByCat: {
    labels: ['App/website','Payments','Returns','Shopzilla Rel.','Onboarding','Refund Rel.','Offers & CB','Feedback','Order Rel.','Product Q.','Cancellation','Others'],
    values: [4.40, 4.35, 4.35, 4.31, 4.26, 4.23, 4.21, 4.16, 4.10, 4.04, 3.99, 3.43]
  },
  shifts: {
    labels: ['Morning','Evening','Afternoon','Split','Night'],
    values: [41426, 33677, 5840, 3648, 1316]
  },
  tenure: {
    labels: ['>90 días','En Formación','31–60 días','0–30 días','61–90 días'],
    values: [30660, 25523, 11665, 11318, 6741]
  }
};

/* ──────────────────────────────────────────
   COLOUR PALETTE
   ────────────────────────────────────────── */
const C = {
  accent:  '#00e5b4',
  accent2: '#ff6b35',
  accent3: '#7c6fff',
  warn:    '#fbbf24',
  danger:  '#ff4466',
  muted:   '#6b7280',
  text:    '#9ca3b0',
  bg:      '#0a0c10'
};

function hexRgb(hex) {
  const r = parseInt(hex.slice(1,3),16);
  const g = parseInt(hex.slice(3,5),16);
  const b = parseInt(hex.slice(5,7),16);
  return `${r},${g},${b}`;
}
function a(hex, opacity) { return `rgba(${hexRgb(hex)},${opacity})`; }

/* ──────────────────────────────────────────
   CHART.JS GLOBAL DEFAULTS
   ────────────────────────────────────────── */
Chart.defaults.color          = C.text;
Chart.defaults.font.family    = "'DM Mono', monospace";
Chart.defaults.font.size      = 11;
Chart.defaults.animation.duration = 400;

const BASE_SCALES = {
  x: {
    grid: { color: 'rgba(255,255,255,0.04)', drawBorder: false },
    border: { display: false },
    ticks: { color: C.text }
  },
  y: {
    grid: { color: 'rgba(255,255,255,0.04)', drawBorder: false },
    border: { display: false },
    ticks: { color: C.text }
  }
};

const BASE_TOOLTIP = {
  backgroundColor: '#111318',
  borderColor: '#1e2330',
  borderWidth: 1,
  titleColor: '#e8eaf0',
  bodyColor: '#9ca3b0',
  padding: 12,
  cornerRadius: 6
};

/* ──────────────────────────────────────────
   CHART REGISTRY  (id → Chart instance)
   ────────────────────────────────────────── */
const CHARTS = {};

function destroyAndCreate(id, config) {
  if (CHARTS[id]) { CHARTS[id].destroy(); }
  const canvas = document.getElementById(id);
  if (!canvas) return;
  CHARTS[id] = new Chart(canvas, config);
  return CHARTS[id];
}

/* ══════════════════════════════════════════
   GERENCIAL CHARTS
   ══════════════════════════════════════════ */

/* 1 · Revenue by product — filterable by view (Revenue / Orders / Avg ticket) */
function buildRevProd(metric = 'revenue') {
  const labs = RAW.revByProduct.labels;
  let vals, label, fmt;

  if (metric === 'revenue') {
    vals  = RAW.revByProduct.values;
    label = 'Facturación (₹)';
    fmt   = v => ` ₹${(v/1e6).toFixed(2)}M`;
  } else if (metric === 'orders') {
    vals  = RAW.revByProduct.orders;
    label = 'Órdenes';
    fmt   = v => ` ${v.toLocaleString()} órdenes`;
  } else {
    vals  = RAW.revByProduct.values.map((v,i) => Math.round(v / RAW.revByProduct.orders[i]));
    label = 'Ticket promedio (₹)';
    fmt   = v => ` ₹${v.toLocaleString()}`;
  }

  const colors = vals.map((_,i) =>
    i===0 ? a(C.accent,0.85) :
    i===1 ? a(C.accent3,0.75) :
    a(C.muted,0.35)
  );

  destroyAndCreate('chartRevProd', {
    type: 'bar',
    data: {
      labels: labs,
      datasets: [{ data: vals, label, backgroundColor: colors, borderRadius: 4, borderSkipped: false }]
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      indexAxis: 'y',
      plugins: {
        legend: { display: false },
        tooltip: { ...BASE_TOOLTIP, callbacks: { label: ctx => fmt(ctx.raw) } }
      },
      scales: {
        x: { ...BASE_SCALES.x, ticks: { callback: v => metric==='revenue' ? `₹${(v/1e6).toFixed(0)}M` : v>=1000 ? `${(v/1000).toFixed(0)}k` : v, color: C.text } },
        y: { ...BASE_SCALES.y }
      }
    }
  });
}

/* 2 · CSAT distribution — filterable by channel */
function buildCsatDist(channel = 'all') {
  let vals;
  if (channel === 'all') {
    vals = RAW.csatDist.values;
  } else {
    vals = RAW.csatByChannel.dist[channel];
  }
  const total = vals.reduce((s,v)=>s+v,0);

  destroyAndCreate('chartCsatDist', {
    type: 'doughnut',
    data: {
      labels: RAW.csatDist.labels,
      datasets: [{
        data: vals,
        backgroundColor: [C.danger, C.accent2, C.warn, a(C.accent,0.6), C.accent],
        borderColor: C.bg,
        borderWidth: 3,
        hoverOffset: 10
      }]
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      cutout: '68%',
      plugins: {
        legend: { display: true, position: 'right', labels: { color: C.text, padding: 14, font: { size: 11 } } },
        tooltip: { ...BASE_TOOLTIP, callbacks: { label: ctx => ` ${ctx.label}: ${ctx.raw.toLocaleString()} (${(ctx.raw/total*100).toFixed(1)}%)` } }
      }
    }
  });
}

/* 3 · Channel volume — filterable by view (volume / %) */
function buildChannelVol(view = 'abs') {
  const vals = view === 'pct'
    ? RAW.channelVol.values.map(v => +((v/85907)*100).toFixed(1))
    : RAW.channelVol.values;

  destroyAndCreate('chartChannel', {
    type: 'bar',
    data: {
      labels: RAW.channelVol.labels,
      datasets: [{
        data: vals,
        backgroundColor: [a(C.accent3,0.8), a(C.accent,0.7), a(C.accent2,0.7)],
        borderRadius: 6,
        borderSkipped: false
      }]
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: { ...BASE_TOOLTIP, callbacks: { label: ctx => view==='pct' ? ` ${ctx.raw}%` : ` ${ctx.raw.toLocaleString()} tickets` } }
      },
      scales: {
        x: { ...BASE_SCALES.x },
        y: { ...BASE_SCALES.y, ticks: { callback: v => view==='pct' ? `${v}%` : v>=1000 ? `${(v/1000).toFixed(0)}k` : v, color: C.text } }
      }
    }
  });
}

/* 4 · CSAT by channel */
function buildCsatChannel(highlight = 'all') {
  const { labels, values } = RAW.csatByChannel.all;
  const colors = labels.map((l,i) =>
    highlight === 'all'
      ? [a(C.accent3,0.8), a(C.accent,0.7), a(C.accent2,0.7)][i]
      : l === highlight
        ? [a(C.accent3,1), a(C.accent,1), a(C.accent2,1)][i]
        : a(C.muted,0.25)
  );

  destroyAndCreate('chartCsatChannel', {
    type: 'bar',
    data: {
      labels,
      datasets: [{
        data: values,
        backgroundColor: colors,
        borderRadius: 6,
        borderSkipped: false
      }]
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: { ...BASE_TOOLTIP, callbacks: { label: ctx => ` CSAT: ${ctx.raw}` } }
      },
      scales: {
        x: { ...BASE_SCALES.x },
        y: { ...BASE_SCALES.y, min: 3.5, max: 5.0, ticks: { stepSize: 0.25, color: C.text } }
      }
    }
  });
}

/* ── Manager Table ── */
let mgrSortKey = 'csat', mgrSortDir = -1;

function buildMgrTable(sortKey = mgrSortKey, dir = mgrSortDir) {
  mgrSortKey = sortKey; mgrSortDir = dir;
  const tbody = document.getElementById('mgr-table-body');
  if (!tbody) return;

  const sorted = [...RAW.managers].sort((a,b) => dir * (a[sortKey] - b[sortKey]));
  tbody.innerHTML = sorted.map(m => {
    const pct = ((m.csat/5)*100).toFixed(0);
    const [cls, label] = m.csat >= 4.3 ? ['badge-green','Excelente'] :
                         m.csat >= 4.2 ? ['badge-purple','Bueno'] :
                                         ['badge-yellow','Regular'];
    const barColor = m.csat>=4.3 ? C.accent : m.csat>=4.2 ? C.accent3 : C.warn;
    return `
      <tr>
        <td style="color:var(--text);font-weight:500">${m.name}</td>
        <td>${m.vol.toLocaleString()}</td>
        <td style="color:var(--accent);font-family:var(--font-head);font-weight:700">${m.csat}</td>
        <td>
          <div class="score-bar">
            <div class="score-fill" style="width:${pct*1.4}px;background:${barColor}"></div>
            <span style="font-size:11px;color:var(--text-muted)">${pct}%</span>
          </div>
        </td>
        <td>${m.escalation}%</td>
        <td><span class="badge ${cls}">${label}</span></td>
      </tr>`;
  }).join('');

  // update sort icons
  document.querySelectorAll('.data-table th[data-sort]').forEach(th => {
    th.classList.remove('sort-asc','sort-desc');
    const icon = th.querySelector('.sort-icon');
    if (th.dataset.sort === sortKey) {
      th.classList.add(dir > 0 ? 'sort-asc' : 'sort-desc');
      if (icon) icon.textContent = dir > 0 ? '↑' : '↓';
    } else {
      if (icon) icon.textContent = '↕';
    }
  });
}

/* ══════════════════════════════════════════
   OPERATIVO CHARTS
   ══════════════════════════════════════════ */

/* 5 · Category volume — filterable: top-5 / top-10 / all */
function buildCatVol(limit = 'all') {
  let labs = [...RAW.catVol.labels];
  let vals = [...RAW.catVol.values];

  if (limit === 'top5')  { labs = labs.slice(0,5);  vals = vals.slice(0,5); }
  if (limit === 'top10') { labs = labs.slice(0,10); vals = vals.slice(0,10); }

  const colors = vals.map((_,i) =>
    i===0 ? a(C.danger,0.8) :
    i===1 ? a(C.accent2,0.7) :
    a(C.accent3,0.5)
  );

  destroyAndCreate('chartCatVol', {
    type: 'bar',
    data: { labels: labs, datasets: [{ data: vals, backgroundColor: colors, borderRadius: 4, borderSkipped: false }] },
    options: {
      responsive: true, maintainAspectRatio: false,
      indexAxis: 'y',
      plugins: {
        legend: { display: false },
        tooltip: { ...BASE_TOOLTIP, callbacks: { label: ctx => ` ${ctx.raw.toLocaleString()} tickets` } }
      },
      scales: {
        x: { ...BASE_SCALES.x, ticks: { callback: v => v>=1000?`${(v/1000).toFixed(0)}k`:v, color: C.text } },
        y: { ...BASE_SCALES.y }
      }
    }
  });
}

/* 6 · CSAT by category — filterable: sort by csat / sort by volume, threshold */
function buildCsatCat(sort = 'csat', threshold = 0) {
  let pairs = RAW.csatByCat.labels.map((l,i)=>({ l, v: RAW.csatByCat.values[i] }));
  if (threshold > 0) pairs = pairs.filter(p => p.v < threshold);
  if (sort === 'asc')  pairs.sort((a,b)=>a.v-b.v);
  if (sort === 'desc') pairs.sort((a,b)=>b.v-a.v);

  const labs = pairs.map(p=>p.l);
  const vals = pairs.map(p=>p.v);
  const colors = vals.map(v =>
    v >= 4.3 ? a(C.accent,0.8) :
    v >= 4.1 ? a(C.accent3,0.7) :
    v >= 4.0 ? a(C.warn,0.7) :
    a(C.danger,0.7)
  );

  destroyAndCreate('chartCsatCat', {
    type: 'bar',
    data: { labels: labs, datasets: [{ data: vals, backgroundColor: colors, borderRadius: 4, borderSkipped: false }] },
    options: {
      responsive: true, maintainAspectRatio: false,
      indexAxis: 'y',
      plugins: {
        legend: { display: false },
        tooltip: { ...BASE_TOOLTIP, callbacks: { label: ctx => ` CSAT: ${ctx.raw}` } }
      },
      scales: {
        x: { ...BASE_SCALES.x, min: 3.0, max: 5.0, ticks: { color: C.text } },
        y: { ...BASE_SCALES.y }
      }
    }
  });
}

/* 7 · Shifts — filterable: bar / doughnut */
function buildShift(type = 'doughnut') {
  const { labels, values } = RAW.shifts;
  const bgColors = [C.accent, a(C.accent3,0.9), a(C.accent2,0.8), a(C.warn,0.7), a(C.muted,0.5)];

  if (type === 'doughnut') {
    destroyAndCreate('chartShift', {
      type: 'doughnut',
      data: {
        labels,
        datasets: [{ data: values, backgroundColor: bgColors, borderColor: C.bg, borderWidth: 3, hoverOffset: 8 }]
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        cutout: '60%',
        plugins: {
          legend: { display: true, position: 'right', labels: { color: C.text, padding: 12, font:{size:11} } },
          tooltip: { ...BASE_TOOLTIP, callbacks: { label: ctx => ` ${ctx.raw.toLocaleString()} (${(ctx.raw/85907*100).toFixed(1)}%)` } }
        }
      }
    });
  } else {
    destroyAndCreate('chartShift', {
      type: 'bar',
      data: {
        labels,
        datasets: [{ data: values, backgroundColor: bgColors, borderRadius: 6, borderSkipped: false }]
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: { ...BASE_TOOLTIP, callbacks: { label: ctx => ` ${ctx.raw.toLocaleString()} agentes` } }
        },
        scales: { x: BASE_SCALES.x, y: BASE_SCALES.y }
      }
    });
  }
}

/* 8 · Tenure */
function buildTenure(order = 'value') {
  let pairs = RAW.tenure.labels.map((l,i)=>({l, v: RAW.tenure.values[i]}));
  if (order === 'alpha') pairs.sort((a,b)=>a.l.localeCompare(b.l));
  if (order === 'value') pairs.sort((a,b)=>b.v-a.v);
  if (order === 'asc')   pairs.sort((a,b)=>a.v-b.v);

  const bgColors = [a(C.accent,0.8), a(C.warn,0.7), a(C.accent3,0.7), a(C.accent2,0.6), a(C.muted,0.5)];

  destroyAndCreate('chartTenure', {
    type: 'bar',
    data: {
      labels: pairs.map(p=>p.l),
      datasets: [{ data: pairs.map(p=>p.v), backgroundColor: bgColors, borderRadius: 6, borderSkipped: false }]
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: { ...BASE_TOOLTIP, callbacks: { label: ctx => ` ${ctx.raw.toLocaleString()} agentes` } }
      },
      scales: { x: BASE_SCALES.x, y: BASE_SCALES.y }
    }
  });
}

/* 9 · Manager bar (operativo) — filterable: CSAT / Volume / Escalation */
function buildMgrBar(metric = 'csat') {
  const mgrs = [...RAW.managers].sort((a,b) => b[metric] - a[metric]);
  const labels = mgrs.map(m => m.name.split(' ').map((w,i)=>i===0?w:w[0]+'.').join(' '));

  let vals, label, fmt, min, max;
  if (metric === 'csat') {
    vals  = mgrs.map(m=>m.csat);
    label = 'CSAT Promedio';
    fmt   = v => ` CSAT: ${v}`;
    min   = 3.8; max = 4.6;
  } else if (metric === 'vol') {
    vals  = mgrs.map(m=>m.vol);
    label = 'Volumen de Casos';
    fmt   = v => ` ${v.toLocaleString()} casos`;
    min   = 0; max = undefined;
  } else {
    vals  = mgrs.map(m=>m.escalation);
    label = 'Tasa de Escalación (%)';
    fmt   = v => ` ${v}% escalaciones`;
    min   = 0; max = undefined;
  }

  const colors = vals.map((v,i) => {
    if (metric === 'csat')       return v>=4.3 ? a(C.accent,0.85) : v>=4.2 ? a(C.accent3,0.8) : a(C.warn,0.7);
    if (metric === 'vol')        return [a(C.accent3,0.85), a(C.accent3,0.7), a(C.accent3,0.55), a(C.accent3,0.45), a(C.accent3,0.35), a(C.accent3,0.25)][i];
    return v<=12 ? a(C.accent,0.8) : v<=14 ? a(C.warn,0.8) : a(C.danger,0.8);
  });

  destroyAndCreate('chartMgrBar', {
    type: 'bar',
    data: { labels, datasets: [{ data: vals, label, backgroundColor: colors, borderRadius: 6, borderSkipped: false }] },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: { ...BASE_TOOLTIP, callbacks: { label: ctx => fmt(ctx.raw) } }
      },
      scales: {
        x: BASE_SCALES.x,
        y: { ...BASE_SCALES.y, min, max, ticks: { color: C.text } }
      }
    }
  });
}

/* ══════════════════════════════════════════
   FILTER HELPERS
   ══════════════════════════════════════════ */
function setActivePill(groupClass, activeEl) {
  document.querySelectorAll(`.${groupClass}`).forEach(el => el.classList.remove('active'));
  if (activeEl) activeEl.classList.add('active');
}

/* ══════════════════════════════════════════
   VIEW SWITCHER
   ══════════════════════════════════════════ */
function switchView(role) {
  ['gerencial','operativo'].forEach(v => {
    document.getElementById(`view-${v}`)?.classList.remove('active');
    document.getElementById(`btn-${v.slice(0,3)}`)?.classList.remove('active-gerencial','active-operativo');
  });

  document.getElementById(`view-${role}`)?.classList.add('active');
  const btn = document.getElementById(role === 'gerencial' ? 'btn-ger' : 'btn-ops');
  if (btn) btn.classList.add(`active-${role}`);

  const label = document.getElementById('role-label');
  if (label) label.textContent = role === 'gerencial' ? 'Visión Gerencial' : 'Visión Operativa';
}

/* ══════════════════════════════════════════
   INIT
   ══════════════════════════════════════════ */
document.addEventListener('DOMContentLoaded', () => {

  /* ── Gerencial charts ── */
  buildRevProd('revenue');
  buildCsatDist('all');
  buildChannelVol('abs');
  buildCsatChannel('all');
  buildMgrTable('csat', -1);

  /* ── Operativo charts ── */
  buildCatVol('all');
  buildCsatCat('desc', 0);
  buildShift('doughnut');
  buildTenure('value');
  buildMgrBar('csat');

  /* ────────────────────────────────────────
     FILTER EVENT LISTENERS
     ──────────────────────────────────────── */

  /* RevProd metric pills */
  document.querySelectorAll('.pill-revprod').forEach(btn => {
    btn.addEventListener('click', () => {
      setActivePill('pill-revprod', btn);
      buildRevProd(btn.dataset.metric);
    });
  });

  /* CSAT dist channel pills */
  document.querySelectorAll('.pill-csatdist').forEach(btn => {
    btn.addEventListener('click', () => {
      setActivePill('pill-csatdist', btn);
      buildCsatDist(btn.dataset.channel);
    });
  });

  /* Channel vol view pills */
  document.querySelectorAll('.pill-chanvol').forEach(btn => {
    btn.addEventListener('click', () => {
      setActivePill('pill-chanvol', btn);
      buildChannelVol(btn.dataset.view);
    });
  });

  /* CSAT channel highlight pills */
  document.querySelectorAll('.pill-csatchan').forEach(btn => {
    btn.addEventListener('click', () => {
      setActivePill('pill-csatchan', btn);
      buildCsatChannel(btn.dataset.channel);
    });
  });

  /* Manager table sort headers */
  document.querySelectorAll('.data-table th[data-sort]').forEach(th => {
    th.addEventListener('click', () => {
      const key = th.dataset.sort;
      const dir = (mgrSortKey === key) ? -mgrSortDir : -1;
      buildMgrTable(key, dir);
    });
  });

  /* CatVol limit pills */
  document.querySelectorAll('.pill-catvol').forEach(btn => {
    btn.addEventListener('click', () => {
      setActivePill('pill-catvol', btn);
      buildCatVol(btn.dataset.limit);
    });
  });

  /* CsatCat sort pills */
  document.querySelectorAll('.pill-csatcat').forEach(btn => {
    btn.addEventListener('click', () => {
      setActivePill('pill-csatcat', btn);
      buildCsatCat(btn.dataset.sort, 0);
    });
  });

  /* CsatCat threshold select */
  const csatThreshSel = document.getElementById('sel-csatcat-thresh');
  if (csatThreshSel) {
    csatThreshSel.addEventListener('change', () => {
      const active = document.querySelector('.pill-csatcat.active');
      buildCsatCat(active?.dataset.sort || 'desc', parseFloat(csatThreshSel.value));
    });
  }

  /* Shift type pills */
  document.querySelectorAll('.pill-shift').forEach(btn => {
    btn.addEventListener('click', () => {
      setActivePill('pill-shift', btn);
      buildShift(btn.dataset.type);
    });
  });

  /* Tenure order pills */
  document.querySelectorAll('.pill-tenure').forEach(btn => {
    btn.addEventListener('click', () => {
      setActivePill('pill-tenure', btn);
      buildTenure(btn.dataset.order);
    });
  });

  /* MgrBar metric pills */
  document.querySelectorAll('.pill-mgrbar').forEach(btn => {
    btn.addEventListener('click', () => {
      setActivePill('pill-mgrbar', btn);
      buildMgrBar(btn.dataset.metric);
    });
  });

});

/* expose switchView globally for inline onclick in HTML */
window.switchView = switchView;
