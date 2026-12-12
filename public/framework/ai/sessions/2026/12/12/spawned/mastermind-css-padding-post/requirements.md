# Blog post: CSS sizing is weird

The brief this agent was spawned with (2026-12-12), word for word:

> Write a new blog post in this monorepo's blog (follow public/blog conventions, readme and structure doc, posts.js manifest, meta.mjs --write; the recent post /blog/ai/marketplace-coin/ is a good example of the pattern). Write in the owner's first-person voice, conversational, with small CSS examples (vanilla CSS, no frameworks). Theme: "CSS sizing is weird: three things that cost me hours." Verify every claim against the specs (CSS Box Model, Grid, Flexbox, Containment, Container Queries) and MDN before writing; correct anything below that's wrong.
>
> 1. Percentage padding isn't a percentage of you. It resolves against the containing block's width, normally the parent's content box, and that includes top/bottom padding, which also use the width. That's unintuitive: you'd expect 4% to mean 4% of my own width.
> 2. Grid fixes it and flexbox doesn't. A grid item's containing block is its grid area, so padding: 4% scales with the item's own cell. A flex item's percentages resolve against the flex container, so every card in a wrapping flex row gets the same padding based on the full row width. Workarounds: a wrapper element, padding the card's children, or container query units, with the catch that cqi measures the nearest ANCESTOR container, never the element itself. Mention the framework's --pad token, which is clamp(1rem, 4cqi, 4rem) * var(--size), and --pad-card at 2.6%.
> 3. container-type: inline-size collapse. Inline-size containment makes the element size as if it had no content on the inline axis. Anywhere its width comes from its content, it collapses to zero: flex-basis auto with no room to grow, an auto/min-content/max-content/fit-content grid track, an inline-block, an absolutely positioned or floated box, or a shrink-to-fit parent. Explain the flex shorthand properly: the initial value is 0 1 auto, flex: 1 means 1 1 0%, and flex: auto means 1 1 auto. Explain which of these collapse and which don't, and why. Explain why it's so hard to debug (nothing looks wrong in devtools; the content is just gone). Give the fixes: an explicit width or flex-basis, minmax() tracks, or moving container-type to a wrapper.
>
> Add a short "rules of thumb" closer. Do a screenshot/lint check. Don't touch ext/toc or the blog sidebar: another agent, minion-blog-toc-fix, is fixing that shared chrome right now, so ignore lint findings that come only from it. Use your own worktree or branch if you can, so you don't collide with other agents. Commit, get it into compliance/dev, and push compliance/dev to origin. Report the URL path and the pushed commit.

## Deliverables

1. The post at [/blog/framework/css-sizing-is-weird/](/blog/framework/css-sizing-is-weird/): manifest entry, page.js, post.md, generated files.
2. Every claim checked against the specs and measured in headless Chromium. Corrections made to the brief:
   - A lone `auto` grid track does not collapse: the grid stretches it into free space. It collapses only beside an `fr` track (or under non-stretch alignment).
   - `flex: auto` does not collapse to zero; it starts from zero and gets only its share of free space.
   - "The content is just gone" holds only with `overflow: hidden`; otherwise the text spills out as a one-word-per-line column.
   - Moving `container-type` to an inner element does not rescue a content-sized card (the card still collapses). The fix is to put the container on a box sized from outside.
   - Added: a wrapping row of contained `flex: 1` items never wraps.
3. Screenshots and lint at 1000 and 1920; merged to compliance/dev and pushed.
