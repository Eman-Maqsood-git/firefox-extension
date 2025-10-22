// background.js
// Sorts PostCrossing postcard tabs by numeric ID, with optional hybrid search (country filter).

const POSTCARD_REGEX = /postcards\/([A-Za-z]{1,3})-(\d+)(?:\/|$|\?)/i;

function parsePostcard(url) {
  try {
    const m = url.match(POSTCARD_REGEX);
    if (!m) return null;
    return {
      raw: m[0],
      country: m[1].toUpperCase(),
      number: parseInt(m[2], 10)
    };
  } catch (e) {
    return null;
  }
}

async function sortPostcrossingTabs(filterTerm = "") {
  try {
    // Query tabs in the current window
    const tabs = await browser.tabs.query({ currentWindow: true });

    // Extract and filter tabs that match PostCrossing format
    let matched = tabs
      .map(t => ({ tab: t, parsed: parsePostcard(t.url) }))
      .filter(x => x.parsed !== null);

    // Apply country filter if provided
    if (filterTerm) {
      const term = filterTerm.toUpperCase();
      matched = matched.filter(x => x.parsed.country.includes(term));
    }

    if (matched.length <= 1) {
      const msg =
        matched.length === 0
          ? "No matching PostCrossing postcard tabs found."
          : "Only one postcard tab found — nothing to sort.";
      await browser.notifications.create({
        type: "basic",
        iconUrl: browser.extension.getURL("icons/icon-48.png"),
        title: "PostCrossing Tab Sorter",
        message: msg
      });
      return;
    }

    // Sort by numeric ID, fallback to country code
    matched.sort((a, b) => {
      if (a.parsed.number !== b.parsed.number)
        return a.parsed.number - b.parsed.number;
      return a.parsed.country.localeCompare(b.parsed.country);
    });

    // Determine starting position for sorting
    const originalIndices = matched.map(x => x.tab.index);
    const startIndex = Math.min(...originalIndices);

    // Move sorted tabs in order
    for (let i = 0; i < matched.length; i++) {
      const entry = matched[i];
      await browser.tabs.move(entry.tab.id, { index: startIndex + i });
    }

    // Notify user
    await browser.notifications.create({
      type: "basic",
      iconUrl: browser.extension.getURL("icons/icon-48.png"),
      title: "PostCrossing Tab Sorter",
      message: `Sorted ${matched.length} tab(s)${
        filterTerm ? " with filter: " + filterTerm : ""
      }.`
    });
  } catch (err) {
    console.error("Error sorting tabs:", err);
    await browser.notifications.create({
      type: "basic",
      iconUrl: browser.extension.getURL("icons/icon-48.png"),
      title: "PostCrossing Tab Sorter — Error",
      message: err.message || "Unknown error"
    });
  }
}

// Listen for popup message
browser.runtime.onMessage.addListener(async (msg) => {
  if (msg.action === "search_and_sort") {
    await sortPostcrossingTabs(msg.filter);
  }
});
