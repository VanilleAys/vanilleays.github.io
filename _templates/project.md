---
# TEMPLATE for a new project. Copy this file into _projects/ and rename it:
# the file name becomes the address, so _projects/my-game.md is shown at
# /projects/my-game/. Put the project's own files (its thumbnail, and its
# custom CSS and JavaScript if you want any) in assets/projects/my-game/.
# Jekyll skips this _templates folder, so this file itself is never shown.

title: My game                        # the name, on its card and its page
description: One or two sentences about what it is.   # on its card and its page
tags: [C++, Vulkan, Game jam]         # not shown; the home page search looks in these
thumbnail: /assets/projects/my-game/thumbnail.png    # the picture on its card (16:9 shows best)
thumbnail_alt: What the picture shows, for people who can't see it
archived: true                        # only under "Status (Archived)" on the home page; remove this line when it's ready to show
# No dates here: "Released" and "Updated" are filled in when you commit this file.
source: https://github.com/VanilleAys/my-game   # the repository: the GitHub icon goes there, and Download gets a .zip of its main branch
download_size: 250 MB                 # shown in the Download button; typed by hand for now

# Optional:
# branch: develop     # Download gets this branch of the repository instead of main
# download: https://example.itch.io/my-game   # Download goes here instead: a page to get it from, or the file itself
# math: true          # loads MathJax, for LaTeX formulas in the text
# layout: my-layout   # use your own _layouts/my-layout.html instead of the project layout

# Custom behavior: no settings needed. Put any of these files in
# assets/projects/my-game/ and they are loaded on their own:
#   thumbnail.css, thumbnail.js   on the home page, for the image area of its card
#   page.css, page.js             on this project's page
# See _templates/README.md.
---

Write the project here, in Markdown. It shows below the title, the buttons
and the dates, and above the comments. Every ## heading becomes a chapter in
the list next to it, between the title and the comments, which are always there.

## A heading

More text.
