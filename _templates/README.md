# Projects and articles

Jekyll skips this folder: nothing in it ends up on the site. Start a new
project from `project.md` and a new article from `article.md`.

## What a project or article is

The folder decides which it is: a file in `_projects/` is a project, a file in
`_articles/` is an article. Both have these fields in their front matter:

| Field              | What it is                                                     |
|--------------------|----------------------------------------------------------------|
| `title`            | The name                                                       |
| `tags`             | A list of words for searching: the home page search looks in these and the title. They don't show on the site |
| `description`      | One or two sentences                                           |
| `thumbnail`        | The picture on its card, with `thumbnail_alt` describing it    |
| `date`             | When it was released. Filled in for you. The home page sorts by this |
| `last_modified_at` | When it was last updated. Filled in for you                    |
| `archived`         | `true` archives it, which is how a new one starts. See below   |

A project also has:

| Field           | What it is                                                     |
|-----------------|----------------------------------------------------------------|
| `source`        | The address of its GitHub repository. Shows a GitHub icon that goes there; without it, there is no icon. The Download button gets a .zip of the newest version of its `main` branch |
| `branch`        | Optional. The branch the Download button gets, if it isn't `main` |
| `download`      | Optional. Where the Download button goes instead: a page to get it from, or the file itself |
| `download_size` | How big the download is, such as `250 MB`, shown in the button. Typed by hand for now |

Every project and article gets its chapters on its own, listed next to its text
(`_includes/chapters.html`). The first is always its `title`, which goes to the
top of the page, then comes every `##` heading in its text, and the last is
always Comments, which goes to the comment section.

Every project and article page ends with a comment section, made with
[giscus](https://giscus.app) (`_includes/comments.html`). Its comments are in the
Discussions tab of this site's repository on GitHub, where you can answer, hide
or delete them. Comments you leave on your local site are real too. Renaming the
file of a project or article changes its address, which starts a new thread.

## Archiving

A project or article is archived when its front matter has this line:

```yaml
archived: true
```

The home page then only shows it when the "Status" button is set to Archived.
Otherwise that button is set to Current, which shows everything that isn't
archived. Its own page stays online at the same address, so links to it keep
working.

Both templates have the line, so everything new starts out archived. Remove it,
or make it `false`, when it is ready to show under Current.

## Dates

Git fills in the dates when you commit, so don't type them yourself: whatever
you type is replaced.

- `date` ("Released") is the day the file was first committed.
- `last_modified_at` ("Updated") is the day of the latest commit that changed the
  file. A new file doesn't have it yet. Changes to its files in `assets/` don't
  count.

The scripts that do this are in `.githooks/`. They have to be turned on once in
every copy of this repo, by running this in its folder:

```
git config core.hooksPath .githooks
```

They don't run for changes made on github.com, or with `git commit --no-verify`.

## Resources

Every article ends with a `## Resources` chapter: the sources it is based on, in
APA style (7th edition), as a list sorted by surname. `article.md` has an example
of the usual kinds. The line `{: .resources}` right below the list gives it the
APA look: no bullets, and every line after the first indented.

- Put `*…*` around what APA sets in italics, and `<…>` around the address, which
  makes it a link.
- No date on the page? Write `(n.d.)`. Two sources by the same author in the same
  year get a letter: `(2014a)` and `(2014b)`.
- Write `\|` for a `|` in a title. A bare one turns the line into a table.

`date` and `last_modified_at` are the names Jekyll and its search engine tags
already understand, which will help when the site is made findable.

## Code blocks

Every code block gets a small caption below it with its language, taken from the
name after the opening backticks: ` ```cpp ` gives "C++". Without a name, the
caption is "Pseudocode".

- For program output or a log, write ` ```text `, which gives "Text".
- To write the caption yourself, put `{: data-caption="Output"}` on the line right
  below the block.
- A language that isn't in the list `$code-captions` in `_sass/portfolio.scss`
  gets no caption, until you add it there.

Blocks longer than about 8 lines scroll. `{: .full-height}` on the line right
below a block shows all of it.

## Custom behavior

Every project and article can have its own CSS and JavaScript. Put the files in
its folder, named after its file: `_projects/prism.md` uses
`assets/projects/prism/`, `_articles/microfacets.md` uses
`assets/articles/microfacets/`.

| File            | Loaded on       | For                                      |
|-----------------|-----------------|------------------------------------------|
| `thumbnail.css` | the home page   | the image area of its card, nothing else |
| `thumbnail.js`  | the home page   | the image area of its card, nothing else |
| `page.css`      | its own page    | anything on that page                    |
| `page.js`       | its own page    | anything on that page                    |

There is nothing to switch on: a file that exists is loaded, a file that
doesn't is skipped (`_includes/custom-code.html`). They load after the site's
own styles, so their rules win. Scripts run once the page's HTML is ready.
Addresses in a CSS file are relative to it, so `url("background.png")` finds
`background.png` in the same folder.

### The image on the home page

Every card on the home page looks the same, so they stay easy to read. Only the
image area at the top is the project's or article's own: it can show anything,
from a plain picture to an animation or something you draw with a script.

That area has an id: the file name plus `-thumbnail`. All cards share the home
page, so start every rule in `thumbnail.css` with that id. In `thumbnail.js`,
find the area with `document.getElementById("prism-thumbnail")`.

```html
<a class="card project-card" href="/projects/prism/">
  <div class="card-thumbnail" id="prism-thumbnail">   <!-- yours -->
    <img src="…" alt="…">                             <!-- its `thumbnail` -->
  </div>
  <div class="card-body">                             <!-- the same for every card -->
    <p class="card-meta">Project · 14 Mar 2025</p>
    <h3 class="card-title">Prism</h3>
    <p class="card-description">…</p>
  </div>
</a>
```

The whole card is one link. If your image area gets something to click that should
not open the page, call `event.preventDefault()` in its click handler.

### The page

`page.css` and `page.js` only load on that one page, so they can change
anything on it, including the header, the footer and the page background.
The parts of a project or article page:

```html
<header class="site-header"><div class="wrapper">
  <div class="site-top">
    <div class="site-logo"><a class="site-title">…</a></div>
    <nav class="site-nav">…</nav>
  </div>
</div></header>
<main class="page-content"><div class="wrapper">
  <article class="item-page project-page">   <!-- article-page for an article -->
    <header class="item-header">
      <p class="item-kind">Project</p>
      <h1 class="item-title">Prism</h1>
      <p class="item-description">…</p>
      <div class="item-dates"><p>Released …</p><p>Updated …</p></div>
      <p class="item-links"><a class="button">Download <span class="download-size">(250 MB)</span></a> <a class="button"><svg>…</svg></a></p>
    </header>

    <div class="item-body">
      <div class="item-main">
        <div class="post-content item-content">…your text…</div>
        <section class="comments">…</section>
      </div>
      <nav class="chapters">…</nav>
    </div>
  </article>
</div></main>
<footer class="site-footer">…</footer>
```

### Light and dark

Visitors can switch the site between a light and a dark theme, so check your
cards and pages in both. The site's colors are CSS variables that change with
the theme:

| Variable             | What it is for                                |
|----------------------|-----------------------------------------------|
| `--background`       | The page                                      |
| `--text`             | Text                                          |
| `--text-soft`        | Softer text, such as the intro                |
| `--text-faint`       | Quiet text, such as dates                     |
| `--line`             | Lines and borders                             |
| `--accent`           | Links and other accents                       |
| `--accent-visited`   | Links you have been to                        |
| `--code-background`  | Behind code                                   |
| `--code-text`        | Code                                          |

Use them in your own CSS and it follows the theme. For a color of your own, add
a second one for the dark theme:

```css
#my-game-thumbnail { background: #e0f2fe; }
[data-theme="dark"] #my-game-thumbnail { background: #0c2536; }
```

In `page.css` you can also give the variables other values, which changes the
whole page at once: `:root { --accent: hotpink; }` for both themes, or
`[data-theme="dark"] { --accent: hotpink; }` for the dark one only. In
JavaScript, `document.documentElement.dataset.theme` is `"light"` or `"dark"`.

The site's own values are set in `assets/main.scss`.

For more control than that, write your own layout in `_layouts/` and set
`layout:` in the front matter, or put HTML, `<style>` and `<script>` straight
into the Markdown text.

The projects and articles there now all have PLACEHOLDER custom files, only to
show that this works. Replace or delete them.
