const COMMUNITY_PRICE_REPORTER_KEY = 'dt_community_reporter';
const COMMUNITY_PRICE_SHARING_KEY = 'dt_community_price_sharing_disabled';
const COMMUNITY_PRICE_CACHE_KEY = 'dt_community_price_estimates';
const COMMUNITY_PRICE_CACHE_MAX_AGE_MS = 90 * 24 * 60 * 60 * 1000;
const COMMUNITY_PRICE_MAX = Number.MAX_SAFE_INTEGER;
const COMMUNITY_PRICE_STATUS_LABELS = {
  'not-configured': 'Estimările comunității nu sunt configurate. Vezi ghidul de configurare Supabase.',
  'local-only': 'Partajarea a fost dezactivată pe acest dispozitiv, dar rapoartele de pe server nu au putut fi șterse.',
  loading: 'Se încarcă estimările comunității…',
  ready: 'Estimările comunității au fost actualizate.',
  cached: 'Estimări comunității salvate local, pot să fie mai vechi decât ultimul calcul.',
  sharing: 'Se partajează anonim prețurile salvate…',
  shared: 'Prețurile salvate au fost partajate anonim.',
  removing: 'Se șterg rapoartele anonime de preț…',
  removed: 'Rapoartele anonime de preț au fost șterse.',
  error: 'Eroare la estimările comunității.',
  'remove-error': 'Nu s-au putut șterge rapoartele anonime. Încearcă din nou.'
};
const communityPriceState = {
  status: 'not-configured',
  prices: Object.create(null)
};
let communityPriceLastRefresh = 0;

function loadCachedCommunityPrices() {
  try {
    const cached = JSON.parse(localStorage.getItem(COMMUNITY_PRICE_CACHE_KEY) || '{}');
    if (!cached || typeof cached !== 'object') return;
    const nextPrices = Object.create(null);
    Object.entries(cached).forEach(([materialId, estimate]) => {
      if (!estimate || typeof estimate !== 'object') return;
      const age = Date.now() - new Date(estimate.updatedAt).getTime();
      if (!Number.isFinite(age) || age < 0 || age > COMMUNITY_PRICE_CACHE_MAX_AGE_MS) return;
      const medianPrice = Number(estimate.medianPrice);
      const reportCount = Number(estimate.reportCount);
      if (!Number.isSafeInteger(medianPrice) || medianPrice < 0 ||
          !Number.isSafeInteger(reportCount) || reportCount < 1) return;
      nextPrices[materialId] = {
        medianPrice,
        reportCount,
        updatedAt: estimate.updatedAt,
        isStale: true
      };
    });
    communityPriceState.prices = nextPrices;
  } catch (_) {}
}

function saveCachedCommunityPrices(prices) {
  try {
    const cached = {};
    Object.entries(prices).forEach(([materialId, estimate]) => {
      if (estimate) {
        cached[materialId] = {
          medianPrice: estimate.medianPrice,
          reportCount: estimate.reportCount,
          updatedAt: estimate.updatedAt
        };
      }
    });
    localStorage.setItem(COMMUNITY_PRICE_CACHE_KEY, JSON.stringify(cached));
  } catch (_) {}
}

function communityConfig() {
  const config = window.COMMUNITY_PRICE_CONFIG || {};
  const url = String(config.supabaseUrl || '').replace(/\/+$/, '');
  const anonKey = String(config.anonKey || '').trim();
  return url && anonKey ? {url, anonKey} : null;
}

function communityRequest(name, body, returnsRows = false) {
  const config = communityConfig();
  if (!config) return Promise.reject(new Error('Supabase is not configured.'));
  const headers = {
    apikey: config.anonKey,
    Authorization: `Bearer ${config.anonKey}`,
    'Content-Type': 'application/json'
  };
  if (!returnsRows) headers.Prefer = 'return=minimal';
  return fetch(`${config.url}/rest/v1/rpc/${name}`, {
    method: 'POST',
    headers,
    body: JSON.stringify(body)
  }).then(async response => {
    if (!response.ok) {
      throw new Error(`Supabase request failed (${response.status}).`);
    }
    return response.status === 204 ? null : response.json();
  });
}

function communityReporterId() {
  let id = localStorage.getItem(COMMUNITY_PRICE_REPORTER_KEY);
  if (id) return id;
  if (!crypto.randomUUID) throw new Error('This browser cannot create an anonymous report ID.');
  id = crypto.randomUUID();
  localStorage.setItem(COMMUNITY_PRICE_REPORTER_KEY, id);
  return id;
}

function communitySharingEnabled() {
  return localStorage.getItem(COMMUNITY_PRICE_SHARING_KEY) !== 'true';
}

function setCommunityStatus(status, detail) {
  communityPriceState.status = status;
  const el = document.getElementById('communityStatus');
  if (!el) return;
  const label = COMMUNITY_PRICE_STATUS_LABELS[status] || status;
  el.textContent = detail ? `${label} ${detail}` : label;
}

function communityResponseError() {
  setCommunityStatus('error');
}

window.communityPriceFor = id => communityPriceState.prices[id] || null;
window.communityPricesConfigured = () => communityConfig() !== null;
window.communityPriceSharingEnabled = communitySharingEnabled;
window.communityPriceStatus = () => communityPriceState.status;
window.communityPriceStatusText = () => COMMUNITY_PRICE_STATUS_LABELS[communityPriceState.status] || communityPriceState.status;
loadCachedCommunityPrices();

window.refreshCommunityPrices = async function() {
  if (!communityConfig()) {
    setCommunityStatus('not-configured');
    return;
  }
  setCommunityStatus('loading');
  try {
    const rows = await communityRequest('community_price_estimates', {}, true);
    if (!Array.isArray(rows)) throw new Error('Supabase returned an invalid estimate list.');
    const nextPrices = Object.create(null);
    rows.forEach(row => {
      const medianPrice = Number(row.median_price);
      const reportCount = Number(row.report_count);
      if (row.material_id && Number.isSafeInteger(medianPrice) && medianPrice >= 0 &&
          Number.isSafeInteger(reportCount) && reportCount > 0) {
        nextPrices[row.material_id] = {
          medianPrice,
          reportCount,
          updatedAt: row.updated_at,
          isStale: row.is_stale === true
        };
      }
    });
    Object.entries(communityPriceState.prices).forEach(([materialId, cached]) => {
      if (!nextPrices[materialId]) nextPrices[materialId] = Object.assign({}, cached, {isStale: true});
    });
    const currentPrices = communityPriceState.prices;
    const currentIds = Object.keys(currentPrices);
    const nextIds = Object.keys(nextPrices);
    const estimatesChanged = currentIds.length !== nextIds.length ||
      nextIds.some(id => !currentPrices[id] ||
        currentPrices[id].medianPrice !== nextPrices[id].medianPrice ||
        currentPrices[id].reportCount !== nextPrices[id].reportCount ||
        currentPrices[id].updatedAt !== nextPrices[id].updatedAt ||
        currentPrices[id].isStale !== nextPrices[id].isStale);
    communityPriceState.prices = nextPrices;
    saveCachedCommunityPrices(nextPrices);
    setCommunityStatus(Object.values(nextPrices).some(estimate => estimate.isStale) ? 'cached' : 'ready');
    communityPriceLastRefresh = Date.now();
    if (estimatesChanged && window.onCommunityPricesUpdated) window.onCommunityPricesUpdated();
  } catch (error) {
    if (Object.keys(communityPriceState.prices).length) setCommunityStatus('cached');
    else communityResponseError();
    throw error;
  }
};

window.syncCommunityPrices = async function(reports) {
  if (!communitySharingEnabled() || !communityConfig() || !reports.length) return;
  const normalized = reports.map(([materialId, price]) => ({
    material_id: String(materialId),
    price: price == null ? null : Number(price)
  }));
  if (normalized.some(report => !/^[A-Za-z0-9_-]{1,32}$/.test(report.material_id) ||
      (report.price !== null && (!Number.isSafeInteger(report.price) ||
        report.price < 0 || report.price > COMMUNITY_PRICE_MAX)))) {
    throw new Error('Price reports contain an invalid material or price.');
  }
  try {
    await communityRequest('submit_community_price_reports', {
      p_reporter_id: communityReporterId(),
      p_reports: normalized
    });
    setCommunityStatus('shared');
  } catch (error) {
    communityResponseError();
    throw error;
  }
};

window.setCommunityPriceSharing = async function(enabled) {
  if (enabled) {
    localStorage.removeItem(COMMUNITY_PRICE_SHARING_KEY);
    if (!communityConfig()) {
      setCommunityStatus('not-configured');
      return;
    }
    setCommunityStatus('sharing');
    try {
      await window.syncCommunityPrices(Object.entries(PRICES));
      setCommunityStatus('shared');
    } catch (error) {
      localStorage.setItem(COMMUNITY_PRICE_SHARING_KEY, 'true');
      throw error;
    }
    return;
  }
  localStorage.setItem(COMMUNITY_PRICE_SHARING_KEY, 'true');
  if (!communityConfig()) {
    setCommunityStatus('local-only');
    return;
  }
  const reporterId = localStorage.getItem(COMMUNITY_PRICE_REPORTER_KEY);
  if (!reporterId) {
    setCommunityStatus('removed');
    return;
  }
  setCommunityStatus('removing');
  try {
    await communityRequest('remove_community_price_reports', {
      p_reporter_id: reporterId
    });
    setCommunityStatus('removed');
  } catch (error) {
    setCommunityStatus('remove-error');
    throw error;
  }
};

window.clearCommunityPriceReports = async function() {
  if (!communitySharingEnabled()) return;
  const reporterId = localStorage.getItem(COMMUNITY_PRICE_REPORTER_KEY);
  if (!reporterId) return;
  await communityRequest('remove_community_price_reports', {
    p_reporter_id: reporterId
  });
  setCommunityStatus('removed');
};

window.addEventListener('focus', () => {
  if (Date.now() - communityPriceLastRefresh < 5 * 60 * 1000) return;
  window.refreshCommunityPrices().catch(error => console.error('Could not refresh community prices.', error));
});

window.setInterval(() => {
  if (document.hidden || Date.now() - communityPriceLastRefresh < 5 * 60 * 1000) return;
  window.refreshCommunityPrices().catch(error => console.error('Could not refresh community prices.', error));
}, 60 * 1000);
