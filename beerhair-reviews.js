'use strict';
(() => {
  const API = 'https://beerhair-khach.kh-ng-gian-l-2400.chatgpt.site/api/beerhair';
  const UNAVAILABLE = 'Chưa kết nối được. Bạn thử lại sau nhé.';
  const RATING_LABELS = ['Rất không hài lòng', 'Không hài lòng', 'Bình thường', 'Hài lòng', 'Rất hài lòng'];

  function fields(raw) {
    const stars = Number(raw.stars);
    const name = String(raw.name ?? '').trim();
    const review = String(raw.review ?? '').trim();
    const website = String(raw.website ?? '');
    if (!Number.isInteger(stars) || stars < 1 || stars > 5) return { error: 'Bạn chọn từ 1 đến 5 sao nhé.', field: 'stars' };
    if (name.length > 40) return { error: 'Tên hiển thị tối đa 40 ký tự.', field: 'name' };
    if (review.length < 8 || review.length > 600) return { error: 'Nhận xét cần từ 8 đến 600 ký tự.', field: 'review' };
    return { name, stars, review, website };
  }

  function makeDrafts(makeId) {
    const ids = new Map();
    return {
      payload(data) {
        const key = JSON.stringify([data.name, data.stars, data.review, data.website]);
        if (!ids.has(key)) {
          if (ids.size >= 12) ids.delete(ids.keys().next().value);
          ids.set(key, makeId());
        }
        return { requestId: ids.get(key), ...data };
      },
      clear() { ids.clear(); },
    };
  }

  async function request(op, payload, fetcher = fetch) {
    const url = new URL(API);
    url.searchParams.set('op', op);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 9500);
    try {
      const opts = {
        credentials: 'omit', mode: 'cors', cache: 'no-store', signal: controller.signal,
        ...(payload ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) } : {}),
      };
      let response;
      try { response = await fetcher(url.href, opts); }
      catch { throw new Error(UNAVAILABLE); }
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        const supplied = typeof data?.error === 'string' && data.error.trim();
        throw new Error(response.status < 500 && supplied ? supplied.slice(0, 180) : UNAVAILABLE);
      }
      return data;
    } finally {
      clearTimeout(timer);
    }
  }

  function approvedItems(data) {
    if (!Array.isArray(data?.items)) throw new Error(UNAVAILABLE);
    return data.items.filter(x => x && typeof x.review === 'string' && x.review.trim() &&
      Number.isInteger(x.stars) && x.stars >= 1 && x.stars <= 5).slice(0, 24).map(x => ({
      ...x,
      name: typeof x.name === 'string' && x.name.trim() ? x.name.trim().slice(0, 40) : 'Khách Beerhair',
      review: x.review.trim().slice(0, 600),
    }));
  }

  function node(doc, tag, text, cls) {
    const el = doc.createElement(tag);
    if (text != null) el.textContent = text;
    if (cls) el.className = cls;
    return el;
  }

  async function mount(host, { fetcher = fetch, makeId = () => globalThis.crypto.randomUUID() } = {}) {
    if (!host || host.dataset.beerhairMounted) return false;
    host.dataset.beerhairMounted = 'true';
    host.hidden = true;
    const get = op => request(op, null, fetcher);
    let capability;
    try { capability = await get('capabilities'); } catch { return false; }
    if (capability?.reviews !== true) return false;

    const doc = host.ownerDocument;
    const make = (tag, text, cls) => node(doc, tag, text, cls);
    const panel = make('div', null, 'bh-review-panel');
    const header = make('div', null, 'bh-review-header');
    const title = make('h2', 'Đánh giá Beerhair');
    title.id = 'bh-review-heading';
    host.setAttribute('aria-labelledby', title.id);
    header.append(title, make('p', 'Bạn thấy buổi làm tóc thế nào? Beer muốn nghe để làm tốt hơn.'));

    const form = make('form', null, 'bh-review-form');
    const fieldset = make('fieldset', null, 'bh-review-group');
    fieldset.append(make('legend', 'Bạn chấm mấy sao?'));
    const stars = make('div', null, 'bh-review-stars');
    const choices = [];
    for (let i = 1; i <= 5; i++) {
      const label = make('label', null, 'bh-review-star');
      const radio = make('input');
      radio.type = 'radio';
      radio.name = 'stars';
      radio.value = String(i);
      radio.required = true;
      radio.setAttribute('aria-label', i + ' sao: ' + RATING_LABELS[i - 1]);
      const face = make('span', i + ' ★');
      face.setAttribute('aria-hidden', 'true');
      label.append(radio, face);
      choices.push(radio);
      stars.append(label);
    }
    fieldset.append(stars);

    const nameLabel = make('label', 'Tên hiển thị (không bắt buộc)');
    const name = make('input');
    name.name = 'name';
    name.type = 'text';
    name.maxLength = 40;
    name.autocomplete = 'off';
    nameLabel.append(name);
    const reviewLabel = make('label', 'Nhận xét');
    const review = make('textarea');
    review.name = 'review';
    review.required = true;
    review.minLength = 8;
    review.maxLength = 600;
    review.rows = 3;
    review.placeholder = 'Bạn thích điều gì, hay Beer cần cải thiện gì?';
    review.setAttribute('aria-describedby', 'bh-review-tip');
    reviewLabel.append(review);

    const tip = make('small', 'Đừng ghi số điện thoại hay thông tin riêng. Chỉ đánh giá đã duyệt mới hiện trên web.');
    tip.id = 'bh-review-tip';
    const website = make('input');
    website.name = 'website';
    website.type = 'text';
    website.tabIndex = -1;
    website.autocomplete = 'off';
    website.hidden = true;
    website.setAttribute('aria-hidden', 'true');

    const button = make('button', 'Gửi đánh giá', 'bh-review-submit');
    button.type = 'submit';
    const notice = make('p', null, 'bh-review-notice');
    notice.setAttribute('role', 'status');
    notice.setAttribute('aria-live', 'polite');
    notice.setAttribute('aria-atomic', 'true');
    form.append(fieldset, nameLabel, reviewLabel, tip, website, button, notice);

    const listing = make('div', null, 'bh-review-listing');
    const published = make('div', null, 'bh-review-items');
    const retry = make('button', 'Tải lại đánh giá', 'bh-review-retry');
    retry.type = 'button';
    retry.hidden = true;
    listing.append(make('h3', 'Đánh giá đã duyệt'), published, retry);
    panel.append(header, form, listing);
    const wrap = make('div', null, 'wrap');
    wrap.append(panel);
    host.replaceChildren(wrap);
    host.hidden = false;

    const formatDate = new Intl.DateTimeFormat('vi-VN', {
      year: 'numeric', month: '2-digit', day: '2-digit', timeZone: 'Asia/Ho_Chi_Minh',
    });
    async function loadReviews() {
      published.setAttribute('aria-busy', 'true');
      retry.hidden = true;
      published.replaceChildren(make('p', 'Đang tải…'));
      try {
        const items = approvedItems(await get('reviews'));
        published.replaceChildren(...(items.length ? items.map(item => {
          const card = make('article', null, 'bh-review-card');
          const heading = make('div', null, 'bh-review-card-head');
          const rating = make('span', '★'.repeat(item.stars), 'bh-review-card-rating');
          rating.setAttribute('role', 'img');
          rating.setAttribute('aria-label', item.stars + ' trên 5 sao');
          heading.append(make('strong', item.name), rating);
          const date = item.created == null || item.created === '' ? null : new Date(item.created);
          if (date && Number.isFinite(date.getTime())) {
            const time = make('time', formatDate.format(date));
            time.dateTime = date.toISOString();
            heading.append(time);
          }
          card.append(heading, make('p', item.review));
          return card;
        }) : [make('p', 'Chưa có đánh giá nào được đăng.')]));
      } catch {
        published.replaceChildren(make('p', 'Chưa tải được đánh giá.'));
        retry.hidden = false;
      } finally { published.removeAttribute('aria-busy'); }
    }
    retry.addEventListener('click', loadReviews);

    const drafts = makeDrafts(makeId);
    let pending = false;
    form.addEventListener('submit', async event => {
      event.preventDefault();
      if (pending) return;
      const result = fields({
        stars: choices.find(radio => radio.checked)?.value,
        name: name.value, review: review.value, website: website.value,
      });
      if (result.error) {
        notice.textContent = result.error;
        ({ stars: choices[0], review, name })[result.field]?.focus();
        return;
      }
      pending = true;
      button.disabled = true;
      notice.textContent = 'Đang gửi…';
      try {
        const response = await request('reviews', drafts.payload(result), fetcher);
        if (response?.ok !== true) throw new Error(UNAVAILABLE);
        form.reset();
        drafts.clear();
        notice.textContent = 'Cảm ơn bạn! Đánh giá đã gửi và đang chờ Beer duyệt.';
      } catch (error) {
        notice.textContent = ((window.BeerhairLocale?.language || 'vi') === 'vi' ? error.message : null) || UNAVAILABLE;
      } finally {
        pending = false;
        button.disabled = false;
      }
    });
    await loadReviews();
    return true;
  }

  if (typeof module === 'object' && module.exports) module.exports = { mount, request, fields, approvedItems, makeDrafts };
  if (typeof document === 'object') {
    const boot = () => { const host = document.querySelector('[data-beerhair-public-reviews]'); if (host) void mount(host); };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot, { once: true });
    else boot();
  }
})();
