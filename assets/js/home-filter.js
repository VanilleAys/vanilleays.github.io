// The search box and filters above the projects and articles on the home page
// (_layouts/home.html).
//
// Jekyll gives every card what the filters need (_includes/item-card.html):
//   data-kind    "project" or "article"
//   data-date    its date, like 2025-06-20
//   data-status  "archived" with `archived: true` in its front matter, else "current"
//   data-search  its title and tags, in lower case
//
// A card shows when its title or tags contain every word typed in the search
// box (in any order, in part: "vulk c++" finds the Vulkan engine), and when it
// is of the chosen type and status. "Type" goes All > Projects > Articles;
// "Date" flips between newest first and oldest first; "Status" flips between
// the current ones and the archived ones, which never show together. Hidden
// cards stay in the page, so nothing has to be loaded again.
(function () {
  var section = document.getElementById("projects");
  if (!section) return;
  var grid = section.querySelector(".cards");
  var search = section.querySelector(".filter-search");
  var typeButton = section.querySelector("[data-filter='type']");
  var dateButton = section.querySelector("[data-filter='date']");
  var statusButton = section.querySelector("[data-filter='status']");
  var empty = section.querySelector(".filter-empty");
  var cards = Array.prototype.slice.call(grid.children);

  // The choices of each button, in the order a click goes through them.
  var types = [
    { kind: "", label: "Type (All)" },
    { kind: "project", label: "Type (Projects)" },
    { kind: "article", label: "Type (Articles)" }
  ];
  var dates = [
    { newestFirst: true, label: "Date (New > Old)" },
    { newestFirst: false, label: "Date (Old > New)" }
  ];
  var statuses = [
    { status: "current", label: "Status (Current)" },
    { status: "archived", label: "Status (Archived)" }
  ];
  var type = 0;
  var date = 0;
  var status = 0;

  function update() {
    var words = search.value.toLowerCase().split(/\s+/).filter(Boolean);
    var kind = types[type].kind;
    var newestFirst = dates[date].newestFirst;
    var shown = 0;

    // Dates like 2025-06-20 sort correctly as plain text.
    cards.sort(function (a, b) {
      var older = a.dataset.date < b.dataset.date ? -1 : a.dataset.date > b.dataset.date ? 1 : 0;
      return newestFirst ? -older : older;
    });

    cards.forEach(function (card) {
      var text = card.dataset.search;
      var match = (!kind || card.dataset.kind === kind) &&
        card.dataset.status === statuses[status].status &&
        words.every(function (word) { return text.indexOf(word) !== -1; });
      card.hidden = !match;
      if (match) shown++;
      grid.appendChild(card);  // moves the card to the end: puts them in sorted order
    });

    empty.hidden = shown > 0;
    typeButton.textContent = types[type].label;
    dateButton.textContent = dates[date].label;
    statusButton.textContent = statuses[status].label;
  }

  search.addEventListener("input", update);
  typeButton.addEventListener("click", function () {
    type = (type + 1) % types.length;
    update();
  });
  dateButton.addEventListener("click", function () {
    date = (date + 1) % dates.length;
    update();
  });
  statusButton.addEventListener("click", function () {
    status = (status + 1) % statuses.length;
    update();
  });

  // The browser may refill the search box when you come back to the page.
  update();
})();
