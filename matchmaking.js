import { randomBytes } from 'node:crypto';
import { MODES, ENVIRONMENTS } from '../shared/config.js';
import { S2C } from '../shared/events.js';

const rid = () => randomBytes(6).toString('hex');

/**
 * Group queue "units" (a party or a lone player) into teams of at most `teamSize`.
 * Returns [{ id, members: [userId] }]. Empty seats are filled with bots when the match is created.
 */
export function assignTeams(units, teamSize) {
  const teams = [];
  const sorted = units.slice().sort((a, b) => b.length - a.length);
  for (const unit of sorted) {
    let team = teams.find((t) => t.members.length + unit.length <= teamSize);
    if (!team) {
      team = { id: teams.length + 1, members: [] };
      teams.push(team);
    }
    team.members.push(...unit);
  }
  return teams;
}

/**
 * Real-player matchmaking. One queue per (mode, environment).
 * A match starts when TARGET real players are waiting, or when the oldest ticket has waited
 * MAX_WAIT seconds and at least MIN_REAL players are present (bots, if enabled, fill the rest).
 * Bots are never counted as real players.
 */
export class Matchmaker {
  constructor({ players, parties, cfg, onMatchReady, now = () => Date.now() }) {
    this.players = players;
    this.parties = parties;
    this.cfg = cfg;
    this.onMatchReady = onMatchReady;
    this.now = now;
    this.tickets = new Map(); // ticketId -> ticket
    this.ticketOfUser = new Map(); // userId -> ticketId
    this.timer = null;
  }

  start() {
    if (this.timer) return;
    this.timer = setInterval(() => this.tick(), 1000);
    this.timer.unref?.();
  }

  stop() {
    clearInterval(this.timer);
    this.timer = null;
  }

  isQueued(userId) { return this.ticketOfUser.has(userId); }

  statusOf(userId) { return this.isQueued(userId) ? 'queue' : null; }

  join(userId, mode, env) {
    if (!MODES[mode]) return { ok: false, error: 'Invalid mode.' };
    if (!ENVIRONMENTS[env]) return { ok: false, error: 'Invalid environment.' };

    const party = this.parties.get(userId);
    if (party && party.leaderId !== userId) return { ok: false, error: 'Only the party leader can start the search.' };

    const unit = this.parties.teamUnit(userId);
    const teamSize = MODES[mode].teamSize;
    if (unit.length > teamSize) {
      return { ok: false, error: `Your party has ${unit.length} players but ${MODES[mode].label} allows ${teamSize}.` };
    }
    for (const uid of unit) {
      if (this.ticketOfUser.has(uid)) return { ok: false, error: 'Already searching for a match.' };
      if (!this.players.isOnline(uid)) return { ok: false, error: 'A party member is offline.' };
    }
    if (party) {
      const r = this.parties.setMode(userId, mode, env);
      if (!r.ok) return r;
    }

    const ticket = { id: rid(), users: unit, mode, env, since: this.now() };
    this.tickets.set(ticket.id, ticket);
    for (const uid of unit) this.ticketOfUser.set(uid, ticket.id);
    this.#emitStatus(this.#queueTickets(mode, env), mode, env);
    return { ok: true, ticketId: ticket.id };
  }

  /** Cancels the ticket the user belongs to (the whole party's search). */
  leave(userId, reason = 'cancelled') {
    const tid = this.ticketOfUser.get(userId);
    if (!tid) return false;
    const ticket = this.tickets.get(tid);
    this.#remove(ticket);
    for (const uid of ticket.users) {
      this.players.emitTo(uid, S2C.QUEUE_STATUS, { state: 'idle', reason });
    }
    return true;
  }

  #remove(ticket) {
    this.tickets.delete(ticket.id);
    for (const uid of ticket.users) {
      if (this.ticketOfUser.get(uid) === ticket.id) this.ticketOfUser.delete(uid);
    }
  }

  #queueTickets(mode, env) {
    const list = [];
    for (const t of this.tickets.values()) if (t.mode === mode && t.env === env) list.push(t);
    return list;
  }

  #realCount(tickets) {
    let n = 0;
    for (const t of tickets) n += t.users.length;
    return n;
  }

  #emitStatus(tickets, mode, env) {
    if (!tickets.length) return;
    const real = this.#realCount(tickets);
    const oldest = Math.min(...tickets.map((t) => t.since));
    const elapsed = Math.floor((this.now() - oldest) / 1000);
    const cards = [];
    for (const t of tickets) {
      for (const uid of t.users) {
        if (cards.length < 24) {
          const c = this.players.card(uid);
          if (c) cards.push({ id: c.id, username: c.username, avatar: c.avatar, level: c.level });
        }
      }
    }
    for (const t of tickets) {
      const waited = Math.floor((this.now() - t.since) / 1000);
      const payload = {
        state: 'searching',
        mode,
        env,
        elapsed: waited,
        waiting: real,
        target: this.cfg.targetPlayers,
        minPlayers: this.#minRequired(),
        maxWait: this.cfg.maxWaitSec,
        botsEnabled: this.cfg.botsEnabled,
        players: cards,
      };
      for (const uid of t.users) this.players.emitTo(uid, S2C.QUEUE_STATUS, payload);
    }
  }

  #minRequired() {
    return this.cfg.botsEnabled ? this.cfg.minRealPlayers : Math.max(2, this.cfg.minRealPlayers);
  }

  tick() {
    const seen = new Set();
    for (const t of [...this.tickets.values()]) {
      const key = `${t.mode}:${t.env}`;
      if (seen.has(key)) continue;
      seen.add(key);
      const tickets = this.#queueTickets(t.mode, t.env);
      if (!tickets.length) continue;
      const real = this.#realCount(tickets);
      const oldest = Math.min(...tickets.map((x) => x.since));
      const waitedSec = (this.now() - oldest) / 1000;

      const full = real >= this.cfg.targetPlayers;
      const timedOut = waitedSec >= this.cfg.maxWaitSec && real >= this.#minRequired();
      if (full || timedOut) this.#createMatch(tickets, t.mode, t.env);
      else this.#emitStatus(tickets, t.mode, t.env);
    }
  }

  #createMatch(tickets, mode, env) {
    const ordered = tickets.slice().sort((a, b) => a.since - b.since);
    const chosen = [];
    let count = 0;
    for (const t of ordered) {
      if (count + t.users.length > this.cfg.targetPlayers) continue;
      chosen.push(t);
      count += t.users.length;
    }
    if (!chosen.length) return;

    const teamSize = MODES[mode].teamSize;
    const teams = assignTeams(chosen.map((t) => t.users), teamSize);
    const teamOf = new Map();
    for (const team of teams) for (const uid of team.members) teamOf.set(uid, team.id);

    const realIds = chosen.flatMap((t) => t.users);
    const botCount = this.cfg.botsEnabled ? Math.max(0, this.cfg.targetPlayers - realIds.length) : 0;
    const match = {
      id: rid(),
      mode,
      env,
      teamSize,
      targetPlayers: this.cfg.targetPlayers,
      botCount,
      createdAt: this.now(),
      players: realIds.map((uid) => ({ userId: uid, teamId: teamOf.get(uid) })),
      teams,
    };

    for (const t of chosen) this.#remove(t);

    for (const uid of realIds) {
      const myTeam = teams.find((tm) => tm.members.includes(uid));
      this.players.emitTo(uid, S2C.MATCH_READY, {
        matchId: match.id,
        mode,
        env,
        target: match.targetPlayers,
        realPlayers: realIds.length,
        botCount,
        teamId: myTeam?.id ?? 0,
        teammates: myTeam ? myTeam.members.filter((m) => m !== uid).map((m) => this.players.card(m)).filter(Boolean) : [],
      });
    }
    this.onMatchReady?.(match);
  }

  get queuedPlayers() { return this.ticketOfUser.size; }
}
