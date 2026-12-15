// Socket.IO event names shared by client and server. Never hard-code strings elsewhere.

export const C2S = Object.freeze({
  NET_PING: 'net:ping',
  PROFILE_GET: 'profile:get',
  PROFILE_AVATAR: 'profile:avatar',
  SETTINGS_SAVE: 'settings:save',
  SHOP_BUY: 'shop:buy',
  SKIN_EQUIP: 'skin:equip',
  WEAPON_EQUIP: 'weapon:equip',

  FRIENDS_LIST: 'friends:list',
  FRIENDS_REQUEST: 'friends:request',
  FRIENDS_RESPOND: 'friends:respond',
  FRIENDS_REMOVE: 'friends:remove',

  PARTY_GET: 'party:get',
  PARTY_INVITE: 'party:invite',
  PARTY_RESPOND: 'party:respond',
  PARTY_LEAVE: 'party:leave',
  PARTY_KICK: 'party:kick',
  PARTY_SET_MODE: 'party:setMode',

  QUEUE_JOIN: 'queue:join',
  QUEUE_LEAVE: 'queue:leave',
});

export const S2C = Object.freeze({
  PROFILE_UPDATE: 'profile:update',
  FRIENDS_UPDATE: 'friends:update',
  PARTY_UPDATE: 'party:update',
  PARTY_INVITE: 'party:invite',
  PARTY_INVITE_CANCEL: 'party:inviteCancel',
  QUEUE_STATUS: 'queue:status',
  MATCH_READY: 'match:ready',
  SESSION_REPLACED: 'session:replaced',
  TOAST: 'toast',
});
