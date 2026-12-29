---
# TEMPLATE for a new article. Copy this file into _articles/ and rename it:
# the file name becomes the address, so _articles/shadow-mapping.md is shown at
# /articles/shadow-mapping/. Put the article's own files (its thumbnail, any
# images, and its custom CSS and JavaScript if you want any) in
# assets/articles/shadow-mapping/.
# Jekyll skips this _templates folder, so this file itself is never shown.

title: Shadow mapping                 # the name, on its card and its page
description: One or two sentences about what it explains.   # on its card and its page
tags: [Rendering, Shadows]            # not shown; the home page search looks in these
thumbnail: /assets/articles/shadow-mapping/thumbnail.png    # the picture on its card (16:9 shows best)
thumbnail_alt: What the picture shows, for people who can't see it
archived: true                        # only under "Status (Archived)" on the home page; remove this line when it's ready to show
# No dates here: "Released" and "Updated" are filled in when you commit this file.

# Optional:
# math: true          # loads MathJax, for LaTeX formulas in the text
# layout: my-layout   # use your own _layouts/my-layout.html instead of the article layout

# Custom behavior: no settings needed. Put any of these files in
# assets/articles/shadow-mapping/ and they are loaded on their own:
#   thumbnail.css, thumbnail.js   on the home page, for the image area of its card
#   page.css, page.js             on this article's page
# See _templates/README.md.
---

Write the article here, in Markdown. Every ## heading becomes a chapter: the
list of chapters next to the article is made from them, in order. The title and
the comments are always the first and last chapter.

## The idea

Text of the first chapter.

## How it works

Text of the second chapter.

## Resources

- Surname, A. (2024, March 7). Title of a blog post. *Name of the website*. <https://example.com/post>
- Surname, B., & Surname, C. (2014). *Title of a book*. Publisher. <https://example.com/book>
- Surname, D. (n.d.). *Title of a page without a date*. Name of the website. <https://example.com/page>
- Surname, E. F. (1982). Title of a paper. *Name of the Journal*, *1*(1), 7–24. <https://doi.org/10.1145/357290.357293>
{: .resources}
