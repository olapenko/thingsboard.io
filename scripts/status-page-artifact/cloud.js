/* global addEventListener, document, location */
/**
 * The site's scripts that the Cloud page keeps in the snapshot: the menu, the sign-in dialog's regions, the theme
 * switch and the region switch. `capture.mjs` puts the components' own `<script>` blocks in place of `site:` imports.
 */
import 'site:SiteMenu/SiteMenu.astro';
import 'site:Landing/CloudRegionDialog.astro';
import 'site:ThemeChoice.astro';
import 'site:ui/Segmented.astro';
import { setSegmented } from '@util/segmented';

const head = document.querySelector('.cloud-head');
const { other, region } = head.dataset; // the other region's page

document.addEventListener('segmented:select', (event) => {
	const { name, value } = event.detail;
	if (name === 'status-region' && value !== region) location.assign(other);
});
addEventListener('pageshow', (event) => {
	if (event.persisted) setSegmented(head.querySelector('[data-segmented-toggle]'), region);
});

// The newsletter form has nowhere to go in a snapshot.
document.querySelectorAll('form').forEach((form) => form.addEventListener('submit', (e) => e.preventDefault()));
