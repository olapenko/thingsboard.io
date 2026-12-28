/* global WRENCH, closeTip, console, document, el, fetchText, giveTip, icon, lineIcon, mergeSnapshot, overallState, setInterval, tipOwner, viewOf */
// ── the other region of ThingsBoard Cloud ──
// Only on the Cloud version: `cloudParts` in `_stage.ts` puts this into the page's script and fills in OTHER_REGION. In the
// switch the other region has the icon of its overall status, so that trouble there shows from here; this one has the
// banner. The answer goes through what draws the banner, so the other region's own page never says anything else.
var OTHER_REGION = { id: "", url: "/other/live.json" };
var otherOption = document.querySelector('.cloud-head [data-value="' + OTHER_REGION.id + '"]');
var otherSaid = "";

function showOtherRegion(state) {
  var text = [].concat(state.text || []).map(function (part) { return part.name || part; }).join("");
  var said = state.title + (text ? ". " + text : "");
  if (otherSaid === said) return;
  otherSaid = said;
  if (tipOwner === otherOption) closeTip();
  function mark() {
    return state.mark === "work" ? lineIcon(WRENCH, "tone-icon") : icon(state.tone, "tone-icon");
  }
  var place = otherOption.querySelector(".region-mark");
  place.setAttribute("data-tone", state.tone);
  place.replaceChildren(mark());
  document.getElementById("other-region-status").textContent = said;
  giveTip(otherOption, function () {
    return [el("span", { className: "fact", "data-tone": state.tone }, [
      el("span", { className: "fact-label" }, [mark(), state.title]),
    ].concat(text ? [el("span", { className: "fact-note" }, [text])] : []))];
  });
}

function loadOtherRegion() {
  return fetchText(OTHER_REGION.url).then(function (body) {
    // Its history is not needed, only how it is now.
    var nothing = { protocols: {}, components: {}, incidents: [], outages: [], maintenance: [] };
    var state = overallState(viewOf(mergeSnapshot(nothing, JSON.parse(body)), false).view);
    // And its history is not on this page either.
    if (typeof state.text === "string") state.text = state.text.replace(" Showing the last available history.", "");
    showOtherRegion(state);
  }).catch(function (error) {
    console.warn("The other region's status could not be loaded: " + error.message);
    showOtherRegion({ tone: "none", title: "The status could not be loaded" });
  });
}

// Going to the other region is not a tap for its tooltip, which would only flash. Stopped at the switch and not at the
// option, as the switch has to hear it.
otherOption.parentNode.addEventListener("click", function (event) { event.stopPropagation(); });
loadOtherRegion();
setInterval(loadOtherRegion, 30000);
