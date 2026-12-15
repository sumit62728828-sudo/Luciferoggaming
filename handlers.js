import { C2S, S2C } from '../shared/events.js';
import { MODES, ENVIRONMENTS } from '../shared/config.js';
import { buildProfile, setAvatar, equipSkin, equipWeapon, buyItem, validateSettingsInput } from './inventory.js';

const str = (v, max = 64) => (typeof v === 'string' && v.length <= max ? v : '');

/** Wraps a handler so a thrown error never crashes the server and the client always gets an ack. */
function safe(name, fn) {
  return (payload, cb) => {
    const ack = typeof cb === 'function' ? cb : () => {};
    try {
      const out = fn(payload ?? {}, ack);
      if (out !== undefined) ack(out);
    } catch (e) {
      console.error(`[socket] ${name} failed`, e);
      ack({ ok: false, error: 'Server error.' });
    }
  };
}

export function registerHandlers(io, socket, ctx) {
  const { db, players, parties, friends, matchmaker } = ctx;
  const uid = socket.data.userId;

  const pushProfile = () => {
    const row = db.getUserById(uid);
    if (row) socket.emit(S2C.PROFILE_UPDATE, buildProfile(db, row));
  };
  const profileReply = (extra = {}) => {
    const row = db.getUserById(uid);
    return { ok: true, profile: buildProfile(db, row), ...extra };
  };

  socket.on(C2S.NET_PING, safe('net:ping', () => ({ ok: true, t: Date.now() })));
  socket.on(C2S.PROFILE_GET, safe('profile:get', () => profileReply()));

  socket.on(C2S.PROFILE_AVATAR, safe('profile:avatar', (p) => {
    const r = setAvatar(db, uid, str(p.avatar, 24));
    if (!r.ok) return r;
    friends.notifyFriendsOf(uid);
    parties.sendTo(uid);
    return profileReply();
  }));

  socket.on(C2S.SETTINGS_SAVE, safe('settings:save', (p) => {
    db.setSettings(uid, validateSettingsInput(p.settings));
    return { ok: true };
  }));

  socket.on(C2S.SHOP_BUY, safe('shop:buy', (p) => {
    const r = buyItem(db, uid, str(p.kind, 12), str(p.id, 40));
    if (!r.ok) return r;
    return profileReply();
  }));

  socket.on(C2S.SKIN_EQUIP, safe('skin:equip', (p) => {
    const r = equipSkin(db, uid, str(p.id, 40));
    if (!r.ok) return r;
    parties.sendTo(uid);
    return profileReply();
  }));

  socket.on(C2S.WEAPON_EQUIP, safe('weapon:equip', (p) => {
    const r = equipWeapon(db, uid, str(p.id, 40));
    if (!r.ok) return r;
    return profileReply();
  }));

  // ----- friends -----
  socket.on(C2S.FRIENDS_LIST, safe('friends:list', () => ({ ok: true, ...friends.list(uid) })));
  socket.on(C2S.FRIENDS_REQUEST, safe('friends:request', (p) => friends.request(uid, str(p.query, 32))));
  socket.on(C2S.FRIENDS_RESPOND, safe('friends:respond', (p) => friends.respond(uid, str(p.id, 16), p.accept === true)));
  socket.on(C2S.FRIENDS_REMOVE, safe('friends:remove', (p) => friends.remove(uid, str(p.id, 16))));

  // ----- party -----
  socket.on(C2S.PARTY_GET, safe('party:get', () => ({ ok: true, party: parties.serialize(uid) })));

  socket.on(C2S.PARTY_INVITE, safe('party:invite', (p) => {
    const target = str(p.id, 16);
    const targetUid = players.userIdByPlayerId(target);
    if (targetUid == null || !friends.areFriends(uid, targetUid)) {
      return { ok: false, error: 'You can only invite online friends.' };
    }
    return parties.invite(uid, target);
  }));

  socket.on(C2S.PARTY_RESPOND, safe('party:respond', (p) => parties.respond(uid, str(p.inviteId, 24), p.accept === true)));
  socket.on(C2S.PARTY_LEAVE, safe('party:leave', () => parties.leave(uid)));
  socket.on(C2S.PARTY_KICK, safe('party:kick', (p) => parties.kick(uid, str(p.id, 16))));
  socket.on(C2S.PARTY_SET_MODE, safe('party:setMode', (p) => {
    const mode = p.mode === undefined ? undefined : str(p.mode, 8);
    const env = p.env === undefined ? undefined : str(p.env, 8);
    return parties.setMode(uid, mode, env);
  }));

  // ----- matchmaking -----
  socket.on(C2S.QUEUE_JOIN, safe('queue:join', (p) => {
    const mode = str(p.mode, 8);
    const env = str(p.env, 8);
    if (!MODES[mode] || !ENVIRONMENTS[env]) return { ok: false, error: 'Invalid mode.' };
    return matchmaker.join(uid, mode, env);
  }));
  socket.on(C2S.QUEUE_LEAVE, safe('queue:leave', () => ({ ok: true, wasQueued: matchmaker.leave(uid) })));

  // Initial state for the freshly connected client.
  pushProfile();
  parties.onReconnect(uid);
  socket.emit(S2C.FRIENDS_UPDATE, friends.list(uid));
}
