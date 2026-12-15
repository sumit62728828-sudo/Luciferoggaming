// Lobby panels: Loadout (inventory), Weapon collection, Wardrobe (skins), Settings, Friends, Avatar picker.
import { AVATARS, SKINS, RARITY_COLORS } from '/shared/config.js';
import { WEAPONS, WEAPON_TYPES, weaponList } from '/shared/weapons.js';
import { C2S } from '/shared/events.js';
import { net } from './multiplayer.js';
import { state, set, subscribe } from './state.js';
import { audio } from './audio.js';
import { weaponIcon } from './weaponIcons.js';
import {
  el, clear, openModal, toast, avatarEl, statBar, priceTag, copyText, fmt, toggleFullscreen, confirmBox,
} from './ui.js';

const SKIN_MAP = new Map(SKINS.map((s) => [s.id, s]));
const ERR = {
  NOT_ENOUGH_GOLD: 'Not enough gold coins.',
  NOT_ENOUGH_DIAMONDS: 'Not enough diamonds.',
  ALREADY_OWNED: 'You already own this.',
  NOT_OWNED: 'You do not own this item.',
  NOT_FOR_SALE: 'This item is not for sale.',
};
const errText = (r) => ERR[r.error] ?? r.error ?? 'Something went wrong.';

function applyProfile(profile) {
  set('profile', profile);
}

// ---------- weapon card ----------
function weaponCard(w, { owned, equipped, onClick, actions }) {
  const icon = weaponIcon(w.id);
  const color = RARITY_COLORS[w.rarity];
  const dps = Math.round((w.damage * w.pellets * w.rpm) / 60);
  const card = el('div', {
    class: `card weapon ${owned ? '' : 'locked'} ${equipped ? 'equipped' : ''}`,
    style: { '--rc': color },
    tabIndex: 0,
    role: 'button',
    onclick: onClick,
    onkeydown: (e) => { if (e.key === 'Enter') onClick?.(); },
  },
  el('div', { class: 'card-top' },
    el('span', { class: 'tag', style: { background: color } }, w.rarity),
    equipped ? el('span', { class: 'tag eq' }, 'EQUIPPED') : null,
    !owned ? el('span', { class: 'lock' }, '🔒') : null),
  icon ? el('img', { class: 'wicon', src: icon, alt: w.name, draggable: false }) : el('div', { class: 'wicon fallback' }, WEAPON_TYPES[w.type].label),
  el('div', { class: 'card-name' }, w.name),
  el('div', { class: 'card-sub' }, WEAPON_TYPES[w.type].label),
  el('div', { class: 'stats' },
    statBar('DMG', Math.min(1, (w.damage * w.pellets) / 110), w.pellets > 1 ? `${w.damage}×${w.pellets}` : w.damage),
    statBar('RATE', Math.min(1, w.rpm / 900), `${w.rpm}`),
    statBar('RNG', Math.min(1, Math.sqrt(w.range / 400)), `${w.range}m`),
    statBar('DPS', Math.min(1, dps / 280), dps)),
  actions ?? null);
  return card;
}

// ---------- Loadout (owned items; equip) ----------
export function openLoadout(ctx) {
  const m = openModal({ title: 'Loadout', className: 'wide' });
  const render = () => {
    const p = state.profile;
    clear(m.body);
    const owned = new Set(p.inventory.weapons);
    const ownedSkins = new Set(p.inventory.skins);
    const kd = p.stats.deaths ? (p.stats.kills / p.stats.deaths).toFixed(2) : p.stats.kills.toFixed(2);

    m.body.append(
      el('div', { class: 'statrow' },
        ...[['Matches', p.stats.matches], ['Wins', p.stats.wins], ['Kills', p.stats.kills], ['Deaths', p.stats.deaths], ['K/D', kd]].map(([l, v]) =>
          el('div', { class: 'statbox' }, el('b', {}, String(v)), el('span', {}, l)))),
      el('h3', { class: 'sec' }, `Weapons (${owned.size}/${weaponList().length})`),
      el('div', { class: 'grid' }, ...weaponList().filter((w) => owned.has(w.id)).map((w) =>
        weaponCard(w, {
          owned: true,
          equipped: p.weapon === w.id,
          onClick: async () => {
            if (p.weapon === w.id) return;
            const r = await net.request(C2S.WEAPON_EQUIP, { id: w.id });
            if (!r.ok) { toast(errText(r), 'error'); return; }
            audio.play('equip');
            applyProfile(r.profile);
            ctx.scene?.setWeapon(w.id);
            render();
          },
        }))),
      el('h3', { class: 'sec' }, `Skins (${ownedSkins.size}/${SKINS.length})`),
      el('div', { class: 'grid skins' }, ...SKINS.filter((s) => ownedSkins.has(s.id)).map((s) =>
        skinCard(s, {
          owned: true,
          equipped: p.skin === s.id,
          onClick: async () => {
            if (p.skin === s.id) return;
            const r = await net.request(C2S.SKIN_EQUIP, { id: s.id });
            if (!r.ok) { toast(errText(r), 'error'); return; }
            audio.play('equip');
            applyProfile(r.profile);
            ctx.scene?.setSkin(s.id);
            render();
          },
        }))),
      el('p', { class: 'hint-text' }, 'Items you collect from loot crates in a match are kept only for that match. Weapons and skins here are your permanent collection.'),
    );
  };
  render();
}

// ---------- weapon collection / store ----------
export function openWeapons(ctx) {
  const m = openModal({ title: 'Weapon Collection', className: 'wide' });
  const render = () => {
    const p = state.profile;
    const owned = new Set(p.inventory.weapons);
    clear(m.body);
    const groups = Object.values(WEAPON_TYPES);
    m.body.append(el('div', { class: 'wallet-line' }, `🪙 ${fmt(p.gold)}`, '   ', `💎 ${fmt(p.diamonds)}`));
    for (const type of groups) {
      const list = weaponList().filter((w) => w.type === type.id);
      if (!list.length) continue;
      m.body.append(
        el('h3', { class: 'sec' }, type.label),
        el('div', { class: 'grid' }, ...list.map((w) => {
          const has = owned.has(w.id);
          const buy = !has && w.price
            ? el('button', {
              class: 'btn buy', type: 'button',
              onclick: async (e) => {
                e.stopPropagation();
                const r = await net.request(C2S.SHOP_BUY, { kind: 'weapon', id: w.id });
                if (!r.ok) { toast(errText(r), 'error'); return; }
                audio.play('coin');
                toast(`${w.name} unlocked!`, 'success');
                applyProfile(r.profile);
                render();
              },
            }, 'BUY ', priceTag(w.price))
            : null;
          return weaponCard(w, {
            owned: has,
            equipped: p.weapon === w.id,
            actions: buy,
            onClick: async () => {
              if (!has || p.weapon === w.id) return;
              const r = await net.request(C2S.WEAPON_EQUIP, { id: w.id });
              if (!r.ok) { toast(errText(r), 'error'); return; }
              audio.play('equip');
              applyProfile(r.profile);
              ctx.scene?.setWeapon(w.id);
              render();
            },
          });
        })),
      );
    }
  };
  render();
}

// ---------- skin card + wardrobe ----------
function skinCard(s, { owned, equipped, previewing, onClick, actions }) {
  const color = RARITY_COLORS[s.rarity];
  const swatch = el('div', { class: 'swatch' },
    ...[s.outfit, s.outfit2, s.vest, s.helmet, s.accent].map((c) => el('i', { style: { background: c } })));
  return el('div', {
    class: `card skin ${owned ? '' : 'locked'} ${equipped ? 'equipped' : ''} ${previewing ? 'previewing' : ''}`,
    style: { '--rc': color },
    tabIndex: 0,
    role: 'button',
    onclick: onClick,
    onkeydown: (e) => { if (e.key === 'Enter') onClick?.(); },
  },
  el('div', { class: 'card-top' },
    el('span', { class: 'tag', style: { background: color } }, s.rarity),
    equipped ? el('span', { class: 'tag eq' }, 'EQUIPPED') : null,
    !owned ? el('span', { class: 'lock' }, '🔒') : null),
  swatch,
  el('div', { class: 'card-name' }, s.name),
  actions ?? null);
}

export function openWardrobe(ctx) {
  let previewId = state.profile.skin;
  const m = openModal({
    title: 'Wardrobe',
    className: 'wide side',
    onClose: () => ctx.scene?.setSkin(state.profile.skin), // revert preview
  });
  const render = () => {
    const p = state.profile;
    const owned = new Set(p.inventory.skins);
    clear(m.body);
    m.body.append(
      el('div', { class: 'wallet-line' }, `🪙 ${fmt(p.gold)}`, '   ', `💎 ${fmt(p.diamonds)}`),
      el('p', { class: 'hint-text' }, 'Tap a skin to preview it on your soldier.'),
      el('div', { class: 'grid skins' }, ...SKINS.map((s) => {
        const has = owned.has(s.id);
        let action = null;
        if (has && p.skin !== s.id) {
          action = el('button', {
            class: 'btn primary small', type: 'button',
            onclick: async (e) => {
              e.stopPropagation();
              const r = await net.request(C2S.SKIN_EQUIP, { id: s.id });
              if (!r.ok) { toast(errText(r), 'error'); return; }
              audio.play('equip');
              applyProfile(r.profile);
              previewId = s.id;
              render();
            },
          }, 'EQUIP');
        } else if (!has && s.price) {
          action = el('button', {
            class: 'btn buy', type: 'button',
            onclick: async (e) => {
              e.stopPropagation();
              const r = await net.request(C2S.SHOP_BUY, { kind: 'skin', id: s.id });
              if (!r.ok) { toast(errText(r), 'error'); return; }
              audio.play('coin');
              toast(`${s.name} unlocked!`, 'success');
              applyProfile(r.profile);
              render();
            },
          }, 'BUY ', priceTag(s.price));
        }
        return skinCard(s, {
          owned: has,
          equipped: p.skin === s.id,
          previewing: previewId === s.id,
          actions: action,
          onClick: () => {
            previewId = s.id;
            ctx.scene?.setSkin(s.id);
            audio.play('click');
            render();
          },
        });
      })),
    );
  };
  render();
}

// ---------- avatar picker ----------
export function openAvatarPicker() {
  const m = openModal({ title: 'Choose Avatar', className: 'small' });
  m.body.append(el('div', { class: 'avatar-grid' }, ...AVATARS.map((a) =>
    el('button', {
      class: `avatar-opt ${state.profile.avatar === a.id ? 'sel' : ''}`,
      type: 'button',
      'aria-label': a.name,
      onclick: async () => {
        const r = await net.request(C2S.PROFILE_AVATAR, { avatar: a.id });
        if (!r.ok) { toast(errText(r), 'error'); return; }
        audio.play('confirm');
        applyProfile(r.profile);
        m.close();
      },
    }, avatarEl(a.id, 56), el('span', {}, a.name)))));
}

// ---------- settings ----------
let saveTimer = null;
function saveSettingsSoon() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    localStorage.setItem('wz_settings', JSON.stringify(state.profile.settings));
    net.request(C2S.SETTINGS_SAVE, { settings: state.profile.settings });
  }, 500);
}

export function openSettings(ctx) {
  const m = openModal({ title: 'Settings' });
  const s = state.profile.settings;

  const slider = (label, key, min, max, step, fmtFn = (v) => `${Math.round(v * 100)}%`) => {
    const out = el('output', {}, fmtFn(s[key]));
    const input = el('input', {
      type: 'range', min: String(min), max: String(max), step: String(step), value: String(s[key]),
      oninput: (e) => {
        s[key] = Number(e.target.value);
        out.textContent = fmtFn(s[key]);
        ctx.applySettings(s);
        saveSettingsSoon();
      },
      onchange: () => audio.play('click'),
    });
    return el('label', { class: 'setting' }, el('span', {}, label), input, out);
  };

  const seg = (label, key, options) => {
    const wrap = el('div', { class: 'seg' });
    const draw = () => {
      clear(wrap);
      for (const [val, text] of options) {
        wrap.append(el('button', {
          type: 'button', class: s[key] === val ? 'on' : '',
          onclick: () => { s[key] = val; ctx.applySettings(s); saveSettingsSoon(); audio.play('click'); draw(); },
        }, text));
      }
    };
    draw();
    return el('div', { class: 'setting' }, el('span', {}, label), wrap);
  };

  const fpsToggle = el('label', { class: 'setting' },
    el('span', {}, 'Show FPS counter'),
    el('input', {
      type: 'checkbox', checked: !!s.showFps,
      onchange: (e) => { s.showFps = e.target.checked; ctx.applySettings(s); saveSettingsSoon(); },
    }));

  m.body.append(
    el('h3', { class: 'sec' }, 'Graphics'),
    seg('Quality', 'quality', [['low', 'Low'], ['medium', 'Medium'], ['high', 'High']]),
    el('p', { class: 'hint-text' }, 'Low: no shadows, best battery and FPS. Medium: balanced. High: soft shadows and sharper image.'),
    fpsToggle,
    el('h3', { class: 'sec' }, 'Audio'),
    slider('Master volume', 'master', 0, 1, 0.05),
    slider('Effects', 'sfx', 0, 1, 0.05),
    slider('Music', 'music', 0, 1, 0.05),
    el('h3', { class: 'sec' }, 'Controls'),
    slider('Camera sensitivity', 'sensitivity', 0.2, 3, 0.1, (v) => `${v.toFixed(1)}×`),
    el('h3', { class: 'sec' }, 'Display'),
    el('button', { class: 'btn ghost', type: 'button', onclick: () => toggleFullscreen() }, 'Toggle fullscreen'),
    el('h3', { class: 'sec' }, 'Account'),
    el('div', { class: 'account-line' }, avatarEl(state.profile.avatar, 40),
      el('div', {}, el('b', {}, state.profile.username), el('div', { class: 'muted' }, `Player ID ${state.profile.id}`))),
    el('div', { class: 'row' },
      el('button', { class: 'btn ghost', type: 'button', onclick: () => { m.close(); openAvatarPicker(); } }, 'Change avatar'),
      el('button', {
        class: 'btn ghost', type: 'button',
        onclick: () => copyText(state.profile.id).then((ok) => toast(ok ? 'Player ID copied' : 'Could not copy', ok ? 'success' : 'error')),
      }, 'Copy ID'),
      el('button', {
        class: 'btn danger', type: 'button',
        onclick: async () => { if (await confirmBox('Log out of WARZONE INDIA?', 'Log out')) { m.close(); ctx.logout(); } },
      }, 'Log out')),
  );
}

// ---------- friends ----------
const STATUS_LABEL = { online: 'Online', offline: 'Offline', party: 'In party', queue: 'Searching match' };

export function openFriends() {
  let tab = state.friends.incoming.length ? 'requests' : 'friends';
  const m = openModal({ title: 'Friends', className: 'wide', onClose: () => unsub() });
  const unsub = subscribe('friends', () => render());
  const tabs = el('div', { class: 'tabs' });
  const content = el('div', { class: 'tab-content' });
  m.body.append(tabs, content);

  const invite = async (f) => {
    const r = await net.request(C2S.PARTY_INVITE, { id: f.id });
    if (!r.ok) toast(r.error, 'error'); else toast(`Invite sent to ${f.username}`, 'success');
  };

  function friendRow(f) {
    const canInvite = f.status === 'online' || f.status === 'party';
    return el('div', { class: `frow ${f.status}` },
      avatarEl(f.avatar, 42),
      el('div', { class: 'finfo' },
        el('b', {}, f.username),
        el('span', { class: 'muted' }, `Lv.${f.level} · `, el('i', { class: `dot ${f.status}` }), ' ', STATUS_LABEL[f.status] ?? f.status)),
      el('div', { class: 'factions' },
        f.status === 'online' ? el('button', { class: 'btn primary small', type: 'button', onclick: () => invite(f) }, 'INVITE') : null,
        canInvite && f.status === 'party' ? el('span', { class: 'muted' }, 'busy') : null,
        el('button', {
          class: 'btn ghost small', type: 'button', 'aria-label': `Remove ${f.username}`,
          onclick: async () => {
            if (!(await confirmBox(`Remove ${f.username} from friends?`, 'Remove'))) return;
            const r = await net.request(C2S.FRIENDS_REMOVE, { id: f.id });
            if (!r.ok) toast(r.error, 'error');
          },
        }, '✕')));
  }

  function render() {
    const { friends, incoming, outgoing } = state.friends;
    clear(tabs);
    for (const [id, label, count] of [['friends', `Friends (${friends.length})`, 0], ['requests', 'Requests', incoming.length], ['add', 'Add friend', 0]]) {
      tabs.append(el('button', { type: 'button', class: tab === id ? 'on' : '', onclick: () => { tab = id; audio.play('click'); render(); } },
        label, count ? el('span', { class: 'badge' }, String(count)) : null));
    }
    clear(content);
    if (tab === 'friends') {
      if (!friends.length) content.append(el('p', { class: 'empty' }, 'No friends yet. Use "Add friend" with a username or Player ID.'));
      content.append(...friends.map(friendRow));
    } else if (tab === 'requests') {
      if (!incoming.length && !outgoing.length) content.append(el('p', { class: 'empty' }, 'No pending requests.'));
      for (const f of incoming) {
        content.append(el('div', { class: 'frow' }, avatarEl(f.avatar, 42),
          el('div', { class: 'finfo' }, el('b', {}, f.username), el('span', { class: 'muted' }, `Lv.${f.level} wants to be your friend`)),
          el('div', { class: 'factions' },
            el('button', { class: 'btn primary small', type: 'button', onclick: () => net.request(C2S.FRIENDS_RESPOND, { id: f.id, accept: true }).then((r) => { if (!r.ok) toast(r.error, 'error'); else audio.play('confirm'); }) }, 'ACCEPT'),
            el('button', { class: 'btn ghost small', type: 'button', onclick: () => net.request(C2S.FRIENDS_RESPOND, { id: f.id, accept: false }) }, 'DECLINE'))));
      }
      if (outgoing.length) content.append(el('h3', { class: 'sec' }, 'Sent'));
      for (const f of outgoing) {
        content.append(el('div', { class: 'frow' }, avatarEl(f.avatar, 42),
          el('div', { class: 'finfo' }, el('b', {}, f.username), el('span', { class: 'muted' }, 'Waiting for response…')),
          el('div', { class: 'factions' }, el('button', { class: 'btn ghost small', type: 'button', onclick: () => net.request(C2S.FRIENDS_REMOVE, { id: f.id }) }, 'CANCEL'))));
      }
    } else {
      const input = el('input', { type: 'text', placeholder: 'Username or 8-digit Player ID', maxLength: 32, autocomplete: 'off', autocapitalize: 'off' });
      const send = async () => {
        const q = input.value.trim();
        if (!q) return;
        const r = await net.request(C2S.FRIENDS_REQUEST, { query: q });
        if (!r.ok) { toast(r.error, 'error'); return; }
        input.value = '';
        toast(r.accepted ? `You are now friends with ${r.username}` : `Request sent to ${r.username}`, 'success');
      };
      input.addEventListener('keydown', (e) => { if (e.key === 'Enter') send(); });
      content.append(
        el('div', { class: 'addbox' }, input, el('button', { class: 'btn primary', type: 'button', onclick: send }, 'SEND REQUEST')),
        el('p', { class: 'hint-text' }, 'Your Player ID: ', el('b', {}, state.profile.id), ' (share it so friends can find you)'),
      );
    }
  }
  render();
}
