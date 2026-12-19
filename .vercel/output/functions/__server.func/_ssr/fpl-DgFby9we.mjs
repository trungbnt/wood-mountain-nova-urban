import { n as TSS_SERVER_FUNCTION, t as createServerFn } from "./ssr.mjs";
// node_modules/.nitro/vite/services/ssr/assets/fpl-DgFby9we.js
var createServerRpc = (serverFnMeta, splitImportFn) => {
	const url = "/_serverFn/" + serverFnMeta.id;
	return Object.assign(splitImportFn, {
		url,
		serverFnMeta,
		[TSS_SERVER_FUNCTION]: true
	});
};
var LEAGUE_ID = 216235;
var cache = null;
var TTL = 45e3;
async function fetchJson(url) {
	const res = await fetch(url, { headers: { "User-Agent": "musvn-fpl-dashboard/1.0" } });
	if (!res.ok) throw new Error(`FPL ${res.status} ${url}`);
	return await res.json();
}
async function loadBundle() {
	if (cache && Date.now() - cache.at < TTL) return cache.data;
	const standingsUrl = `https://fantasy.premierleague.com/api/leagues-h2h/${LEAGUE_ID}/standings/`;
	const [standingsJson, boot] = await Promise.all([fetchJson(standingsUrl), fetchJson("https://fantasy.premierleague.com/api/bootstrap-static/")]);
	const matches = [];
	let page = 1;
	for (let i = 0; i < 12; i++) {
		const chunk = await fetchJson(`https://fantasy.premierleague.com/api/leagues-h2h-matches/league/${LEAGUE_ID}/?page=${page}`);
		matches.push(...chunk.results);
		if (!chunk.has_next) break;
		page += 1;
	}
	const data = {
		leagueName: standingsJson.league.name,
		leagueId: standingsJson.league.id,
		updatedAt: (/* @__PURE__ */ new Date()).toISOString(),
		standings: standingsJson.standings.results,
		matches,
		events: boot.events.map((e) => ({
			id: e.id,
			name: e.name,
			finished: e.finished,
			is_current: e.is_current,
			is_next: e.is_next,
			deadline_time: e.deadline_time,
			average_entry_score: e.average_entry_score
		}))
	};
	cache = {
		at: Date.now(),
		data
	};
	return data;
}
var getLeague_createServerFn_handler = createServerRpc({
	id: "dff3abc15260ea862c37e78699f549fb72f4064e52054015c953ee44ad288de8",
	name: "getLeague",
	filename: "src/lib/fpl.ts"
}, (opts) => getLeague.__executeServer(opts));
var getLeague = createServerFn({ method: "GET" }).handler(getLeague_createServerFn_handler, async () => {
	return loadBundle();
});
var getTeam_createServerFn_handler = createServerRpc({
	id: "b4360aba8a3e92c678025b56b475ce042c0397ae355ea81d1b3bcb29a85783c2",
	name: "getTeam",
	filename: "src/lib/fpl.ts"
}, (opts) => getTeam.__executeServer(opts));
var getTeam = createServerFn({ method: "GET" }).validator((d) => {
	const id = Number(d?.entryId);
	if (!Number.isFinite(id) || id <= 0) throw new Error("entry không hợp lệ");
	return { entryId: id };
}).handler(getTeam_createServerFn_handler, async ({ data }) => {
	const bundle = await loadBundle();
	if (!bundle.standings.some((s) => s.entry === data.entryId)) throw new Error("Team không thuộc MUSVN Premier League");
	const current = bundle.events.find((e) => e.is_current)?.id ?? [...bundle.events].reverse().find((e) => e.finished)?.id ?? 1;
	const [entry, history, picks, boot] = await Promise.all([
		fetchJson(`https://fantasy.premierleague.com/api/entry/${data.entryId}/`),
		fetchJson(`https://fantasy.premierleague.com/api/entry/${data.entryId}/history/`),
		fetchJson(`https://fantasy.premierleague.com/api/entry/${data.entryId}/event/${current}/picks/`),
		fetchJson("https://fantasy.premierleague.com/api/bootstrap-static/")
	]);
	const wanted = new Set(picks.picks.map((p) => p.element));
	const players = {};
	for (const el of boot.elements) if (wanted.has(el.id)) players[el.id] = {
		id: el.id,
		web_name: el.web_name,
		team: el.team,
		element_type: el.element_type,
		now_cost: el.now_cost
	};
	return {
		entry,
		history: history.current,
		chips: history.chips,
		picks: picks.picks,
		gw: current,
		players
	};
});
export { getLeague_createServerFn_handler, getTeam_createServerFn_handler };
