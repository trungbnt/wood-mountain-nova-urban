// node_modules/.nitro/vite/services/ssr/assets/series-DYEKTMR4.js
function serieRanges() {
	const ranges = [];
	for (let i = 1; i <= 9; i++) {
		const from = (i - 1) * 4 + 1;
		const to = i * 4;
		ranges.push({
			id: i,
			from,
			to,
			label: `Serie ${i} · V${from}–V${to}`
		});
	}
	ranges.push({
		id: 10,
		from: 37,
		to: 38,
		label: "Serie 10 · V37–V38"
	});
	return ranges;
}
function serieTable(matches, standings, serie) {
	const map = /* @__PURE__ */ new Map();
	for (const s of standings) map.set(s.entry, {
		entry: s.entry,
		name: s.entry_name,
		manager: s.player_name,
		pts: 0,
		w: 0,
		d: 0,
		l: 0,
		fpl: 0,
		played: 0
	});
	for (const m of matches) {
		if (m.event < serie.from || m.event > serie.to) continue;
		const a = map.get(m.entry_1_entry);
		const b = map.get(m.entry_2_entry);
		if (!a || !b) continue;
		a.played += 1;
		b.played += 1;
		a.fpl += m.entry_1_points;
		b.fpl += m.entry_2_points;
		if (m.entry_1_points > m.entry_2_points) {
			a.w += 1;
			a.pts += 3;
			b.l += 1;
		} else if (m.entry_1_points < m.entry_2_points) {
			b.w += 1;
			b.pts += 3;
			a.l += 1;
		} else {
			a.d += 1;
			b.d += 1;
			a.pts += 1;
			b.pts += 1;
		}
	}
	return [...map.values()].sort((x, y) => y.pts - x.pts || y.fpl - x.fpl || x.name.localeCompare(y.name));
}
function currentSerie(currentGw) {
	const ranges = serieRanges();
	return ranges.find((r) => currentGw >= r.from && currentGw <= r.to) ?? ranges[ranges.length - 1];
}
export { serieRanges as n, serieTable as r, currentSerie as t };
