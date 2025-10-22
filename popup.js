document.getElementById("searchSortBtn").addEventListener("click", async () => {
  const term = document.getElementById("filterTerm").value.trim();
  const status = document.getElementById("status");

  status.textContent = "🔍 Searching...";
  try {
    await browser.runtime.sendMessage({ action: "search_and_sort", filter: term });
    status.textContent = "✅ Tabs sorted successfully!";
  } catch (e) {
    console.error(e);
    status.textContent = "❌ Error communicating with background script.";
  }
});
