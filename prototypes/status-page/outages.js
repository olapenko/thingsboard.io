/* eslint-disable no-undef -- this runs inside the script of index.html and uses its names */
// ADD-ON for index.html: the log has one entry per outage instead of one per check, and each opens in a window with what
// failed and what a person wrote about it. The lab puts this file at the end of the page's script. It replaces
// renderIncidents, puts planned maintenance above the services, and reads one more file, /outages.json, which the worker
// does not have today. The outages come grouped and numbered: a number never changes, so /#incident-51 can go in a ticket.

var OUTAGES_STEP = 15;
var REPORT_STATUS = {
	investigating: 'Investigating',
	identified: 'Identified',
	monitoring: 'Monitoring',
	resolved: 'Resolved',
};
var WRENCH = 'M7 10h3V7L6.5 3.5a6 6 0 0 1 8 8l6 6a2 2 0 0 1-3 3l-6-6a6 6 0 0 1-8-8L7 10';
var CHEVRON = 'M9 6l6 6l-6 6';
var CROSS = 'M18 6L6 18M6 6l12 12';

var known = { body: '', outages: null, maintenance: [] };
var serviceCount = 0;

function lineIcon(path, className) {
	var svg = icon('none', className);
	svg.firstChild.setAttribute('d', path);
	return svg;
}

// [{ check, source, … }] in the order of the services above.
function inServiceOrder(checks) {
	function from(source) {
		var own = checks.filter(function (item) {
			return item.source === source;
		});
		return own.sort(byServiceOrder(source, 'check'));
	}
	return from('probe').concat(from('component'));
}

function namesOf(checks) {
	var names = inServiceOrder(checks).map(function (item) {
		return fullName(item.check, item.source);
	});
	return names.filter(function (name, i) {
		return names.indexOf(name) === i;
	});
}

// Up to three services by name, more as a number.
function scopeText(names) {
	if (names.length > 3) {
		return names.length >= serviceCount ? 'All services' : names.length + ' of ' + serviceCount + ' services';
	}
	return names.length > 1 ? names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1] : names[0] || '';
}

function newestFirst(updates) {
	return updates.slice().sort(function (a, b) {
		return b.ts - a.ts;
	});
}

function updateText(update) {
	return [el('b', null, [REPORT_STATUS[update.status] || update.status]), ' ' + update.text];
}

/* The list */

function entryCells(item, clock, tone, mark, title, label, body) {
	return el('li', { className: 'incident-event outage', 'data-tone': tone }, [
		mark,
		title,
		el('div', { className: 'incident-time' }, [
			el('span', { className: 'incident-label' }, [label ? label + ' · ' : '']),
			timesOf(item, clock),
		]),
		durationCell(item),
		body.length ? el('div', { className: 'outage-body' }, body) : '',
	]);
}

function outageEntry(outage) {
	var tone = toneOf(outage.severity);
	var label = statusLabel(outage.severity);
	var report = outage.report;
	var scope = scopeText(namesOf(outage.incidents));
	var link = el(
		'a',
		{ className: 'outage-link', href: '#incident-' + outage.id, 'data-focus-key': 'outage-' + outage.id },
		[report ? report.title : scope]
	);
	link.addEventListener('click', function (event) {
		if (event.metaKey || event.ctrlKey || event.shiftKey) return;
		event.preventDefault();
		history.pushState({ incident: outage.id }, '', link.getAttribute('href'));
		followAddress();
	});
	var title = el(
		'h4',
		{ className: 'incident-name' },
		[link]
			.concat(report ? [] : [el('span', { className: 'incident-label' }, [' · ' + label])])
			.concat(lineIcon(CHEVRON, 'outage-chevron'))
	);
	var body = [];
	if (report) {
		body.push(
			el('p', { className: 'outage-scope' }, [el('span', { className: 'incident-label' }, [label + ' · ']), scope])
		);
		// While it lasts, the last thing said about it; afterwards why it happened, or else what people noticed.
		var latest = outage.endTs === null && newestFirst(report.updates)[0];
		var line = latest ? updateText(latest) : report.cause || report.impact ? [report.cause || report.impact] : null;
		if (line) body.push(el('p', { className: 'outage-line' }, line));
	}
	return entryCells(outage, utcSeconds, tone, icon(tone, 'tone-icon'), title, label, body);
}

function maintenanceEntry(work) {
	return entryCells(
		work,
		utcTime, // planned to the minute; what the checks saw is known to the second
		'none',
		lineIcon(WRENCH, 'tone-icon'),
		el('h4', { className: 'incident-name' }, [work.title]),
		'',
		[
			el('p', { className: 'outage-scope' }, ['Planned maintenance · ' + scopeText(namesOf(work.checks))]),
			el('p', { className: 'outage-line' }, [work.text]),
		]
	);
}

var renderEveryIncident = renderIncidents;
renderIncidents = function (incidents, openIncidents) {
	// Without the outages the page is what it was: a line per incident.
	if (!known.outages) return renderEveryIncident(incidents, openIncidents);
	var over = known.maintenance.filter(function (work) {
		return work.endTs <= Date.now();
	});
	var entries = known.outages.concat(over).sort(function (a, b) {
		return b.startTs - a.startTs;
	});
	var linked = idInAddress();
	return incidentSection({
		entries: entries,
		step: OUTAGES_STEP,
		counts: isOutage,
		node: function (entry) {
			return isOutage(entry) ? outageEntry(entry) : maintenanceEntry(entry);
		},
		// A link to an older one opens the list as far as it, so that closing the window leaves the reader at its entry.
		reach: entries.findIndex(function (entry) {
			return isOutage(entry) && entry.id === linked;
		}),
	});
};

function isOutage(entry) {
	return Boolean(entry.incidents);
}

/* The window */

var reportBody = el('div', { className: 'report-body' });
var reportName = el('h2', { className: 'report-title', id: 'report-title', tabIndex: '-1', autofocus: '' });
var reportNumber = el('p', { className: 'report-number' });
var reportMeta = el('p', { className: 'report-meta' });
var reportMark = el('div', { className: 'report-mark' });
var reportClose = el('button', { className: 'report-close', type: 'button', 'aria-label': 'Close' }, [lineIcon(CROSS)]);
var reportWindow = el('dialog', { className: 'report', 'aria-labelledby': 'report-title' }, [
	el('div', { className: 'report-head' }, [
		reportMark,
		el('div', null, [reportNumber, reportName, reportMeta]),
		reportClose,
	]),
	reportBody,
]);
var reportShown = null; // the number of the outage in the window
var reportContent = '';
document.body.appendChild(reportWindow);

function idInAddress() {
	var found = /^#incident-(\d+)$/.exec(location.hash);
	return found ? Number(found[1]) : null;
}

function reportPart(title, node) {
	return el('section', null, [el('h3', { className: 'report-part' }, [title]), node]);
}

function factList(report) {
	var facts = [
		['Cause', report.cause],
		['Impact', report.impact],
		['Follow-up', report.followUp],
	].filter(function (fact) {
		return fact[1];
	});
	if (!facts.length) return [];
	return el(
		'dl',
		{ className: 'report-lines' },
		facts.map(function (fact) {
			return el('div', null, [el('dt', null, [fact[0]]), el('dd', null, [fact[1]])]);
		})
	);
}

function updateList(outage) {
	var startDay = utcDay.format(outage.startTs);
	return el(
		'ol',
		{ className: 'report-lines' },
		newestFirst(outage.report.updates).map(function (update) {
			var day = utcDay.format(update.ts);
			return el('li', null, [
				el('time', { datetime: new Date(update.ts).toISOString() }, [
					(day === startDay ? '' : day.replace(/ \d+$/, '') + ', ') + utcTime.format(update.ts),
				]),
				el('p', null, updateText(update)),
			]);
		})
	);
}

// Every failure as the checks saw it: which service, how bad, when and for how long.
function failureList(outage) {
	var byTime = outage.incidents.slice().sort(function (a, b) {
		return a.startTs - b.startTs;
	});
	return el(
		'ul',
		{ className: 'report-failures' },
		inServiceOrder(byTime).map(function (inc) {
			return el('li', null, [
				el('span', { className: 'failure-name' }, [fullName(inc.check, inc.source)]),
				el('span', { className: 'failure-status' }, [statusLabel(inc.severity)]),
				el('span', { className: 'failure-time' }, [timesOf(inc, utcSeconds)]),
				el('span', { className: 'failure-lasted' }, lastedOf(inc)),
			]);
		})
	);
}

function fillReport(id) {
	var outage = known.outages.find(function (one) {
		return one.id === id;
	});
	var content = JSON.stringify([id, outage]);
	if (reportContent === content) return; // the same after a refresh: what is selected or scrolled stays
	reportContent = content;
	reportNumber.textContent = 'Incident ' + id;
	if (!outage) {
		reportWindow.dataset.tone = 'none';
		reportMark.replaceChildren(icon('none', 'tone-icon'));
		reportName.textContent = 'Not on this page';
		reportMeta.textContent = 'The page keeps the incidents of the last 90 days.';
		reportBody.replaceChildren();
		return;
	}
	var tone = toneOf(outage.severity);
	reportWindow.dataset.tone = tone;
	reportMark.replaceChildren(icon(tone, 'tone-icon'));
	reportName.textContent = outage.report ? outage.report.title : scopeText(namesOf(outage.incidents));
	var facts = [
		statusLabel(outage.severity),
		utcWeekday.format(outage.startTs),
		timesOf(outage, utcSeconds).replace('Since', 'since') + ' UTC',
		outage.endTs === null ? 'Ongoing' : durationText(outage).replace('<', 'under '),
	];
	reportMeta.replaceChildren.apply(
		reportMeta,
		facts.map(function (fact, i) {
			return el('span', null, [fact + (i < facts.length - 1 ? ' · ' : '')]);
		})
	);
	reportBody.replaceChildren.apply(
		reportBody,
		[]
			.concat(
				outage.report
					? factList(outage.report)
					: el('p', { className: 'report-none' }, ['No report was written for it.'])
			)
			.concat(outage.report && outage.report.updates.length ? reportPart('Updates', updateList(outage)) : [])
			.concat(reportPart('What failed', failureList(outage)))
	);
}

// The address says what is open, so that a link, Back and the close button all do the same thing.
var leavingReport = false;
function followAddress() {
	var id = known.outages && idInAddress();
	leavingReport = false;
	if (id) {
		reportShown = id;
		fillReport(id);
		if (reportWindow.open) return;
		closeTip();
		stopReading();
		reportWindow.showModal();
		reportBody.scrollTop = 0;
		return;
	}
	if (reportWindow.open) reportWindow.close();
	if (reportShown === null) return;
	// The page may have been drawn again meanwhile, so the entry is looked up and not remembered.
	var entry = document.querySelector('[data-focus-key="outage-' + reportShown + '"]');
	reportShown = null;
	if (!entry) return;
	entry.focus({ preventScroll: true });
	var row = entry.closest('.outage').getBoundingClientRect();
	if (row.top < 0 || row.bottom > innerHeight) entry.scrollIntoView({ block: 'center' });
}

// A window opened here goes back to where it was opened; one opened by a link only drops its part of the address.
function leaveReport() {
	if (leavingReport) return; // a second click would leave the page
	if (history.state && history.state.incident) {
		leavingReport = true;
		history.back();
		return;
	}
	history.replaceState(null, '', location.pathname + location.search);
	followAddress();
}

reportClose.addEventListener('click', leaveReport);
reportWindow.addEventListener('click', function (event) {
	if (event.target === reportWindow) leaveReport();
});
reportWindow.addEventListener('cancel', function (event) {
	event.preventDefault();
	leaveReport();
});
// The browser may still close it by itself. It says so late, when another one can be open already.
reportWindow.addEventListener('close', function () {
	if (!reportWindow.open && idInAddress()) leaveReport();
});
addEventListener('popstate', followAddress);

/* Planned maintenance: what will happen and when, above the services it touches, until it is over */

function maintenanceNotice(work) {
	var now = work.startTs <= Date.now();
	var sameDay = utcDay.format(work.startTs) === utcDay.format(work.endTs);
	var until = (sameDay ? '' : utcWeekday.format(work.endTs) + ', ') + utcTime.format(work.endTs) + ' UTC';
	var names = namesOf(work.checks);
	var scope = el('span', null, [scopeText(names)]);
	if (names.length > 3) {
		scope = el(
			'span',
			{
				className: 'scope',
				tabIndex: '0',
				role: 'img',
				'aria-label': scopeText(names) + ': ' + names.join(', '),
				'data-focus-key': 'work-' + work.id,
			},
			[scopeText(names)]
		);
		giveTip(scope, function () {
			return names.map(function (name) {
				return factRow({ label: name });
			});
		});
	}
	return el('section', { className: 'notice', 'aria-labelledby': 'notice-' + work.id }, [
		lineIcon(WRENCH, 'notice-icon'),
		el('div', null, [
			el('div', { className: 'notice-head' }, [
				el('h2', { className: 'notice-title', id: 'notice-' + work.id }, [work.title]),
				now ? ' · Maintenance in progress · ' : ' · Planned maintenance · ',
				scope,
			]),
			el('p', { className: 'notice-text' }, [work.text]),
		]),
		el('p', { className: 'notice-when' }, [
			el('span', null, [now ? 'Now' : utcWeekday.format(work.startTs)]),
			el('span', null, [now ? 'until ' + until : utcTime.format(work.startTs) + ' – ' + until]),
		]),
	]);
}

var renderServicesAlone = renderServices;
renderServices = function (groups, incidents, openIncidents) {
	var part = document.createDocumentFragment();
	known.maintenance
		.filter(function (work) {
			return work.endTs > Date.now();
		})
		.sort(function (a, b) {
			return a.startTs - b.startTs;
		})
		.forEach(function (work) {
			part.appendChild(maintenanceNotice(work));
		});
	part.appendChild(renderServicesAlone(groups, incidents, openIncidents));
	return part;
};

/* Loading */

var renderPage = render;
var addressRead = false;
render = function (data) {
	serviceCount = Object.keys(data.protocols).length + data.components.length;
	renderPage(data);
	if (!known.outages) return;
	// An open window gets what is new; the address is read once, or it would open again what the reader has closed.
	if (reportWindow.open) fillReport(reportShown);
	else if (!addressRead) followAddress();
	addressRead = true;
};

// Never in the way of the status itself: if this file is late or missing, the page works without it.
function loadOutages() {
	return fetchText('/outages.json')
		.then(function (body) {
			if (body === known.body) return;
			var data = JSON.parse(body);
			known = { body: body, outages: data.outages || [], maintenance: data.maintenance || [] };
			lastRenderedView = null;
			if (lastSnapshot) showSnapshot(lastSnapshot, loadFailed);
		})
		.catch(function (error) {
			console.warn('Outages could not be loaded: ' + error.message);
		});
}

loadOutages();
setInterval(loadOutages, 30000);
