# Figma: Kit additions · Dec 1

**The Lew42 v3 file now has the nine masters the design-system comparison said were missing.** They are on a new page, **Kit additions · Dec 1** (`304:2`, right after UI). Each one matches its web twin in `/framework/lew42/`. No existing master was changed.

![The page](shots/root.png)

## What was built

All nine are bound to the file's own variables (Color Mode, Scale) and text styles, so they follow Light/Dark and 500/1000/1920. Each section on the page has the master, a demo instance and a "Web twin" link to `design.localhost/system/components/#…`.

| Master | Node | Web twin | Demo shows |
|---|---|---|---|
| **Card · Slot** | `304:130` | L42Card, `#cards` | At 500 Mobile, with a Text Field and a Checkbox dropped into the slot (no detach) |
| **Panel** | `305:2` | L42Panel, `#panels` | In Dark, with a Toggle Row dropped into the Rows slot |
| **Divider** | `304:55` | border-top in L42Panel, `#panels` | Two lines split by a Divider in a card |
| **Nav Bar** | `305:93` | L42NavBar, `#bars` | The same instance at 1920 Desktop |
| **Tab Bar** (Top / Bottom) | set `305:159` | L42TabBar, `#bars` | Bottom bar at 500 Mobile |
| **Bottom Tab** | set `304:91` | L42TabBar bottom tabs | Inside Tab Bar · Bottom |
| **Sidebar** | `305:46` | L42Sidebar, `#shell` | At 500 Mobile |
| **Text Field** | `304:92` | L42Field, `#inputs` | Email with icon and help text, plus the existing Checkbox and Radio |
| **Button · Roles** (Primary, Secondary, Ghost, Danger) | set `304:72` | L42Button roles, `#buttons` | Fill width: label left, chevron right |

Section screenshots: [nav-bar](shots/nav-bar.png) · [tab-bar](shots/tab-bar.png) · [card-slot](shots/card-slot.png) · [panel](shots/panel.png) · [sidebar](shots/sidebar.png) · [divider](shots/divider.png) · [text-field-checkbox](shots/text-field-checkbox.png) · [button-roles](shots/button-roles.png).

**Slots:** these are Figma's **native slots**, made with `ComponentNode.createSlot()`, which this plugin API version supports. Card · Slot has `Content`, Panel has `Rows`, Sidebar has `Content`, Nav Bar has `Links` and `Actions`, and Tab Bar has `Tabs`. All of them are set to stretch what you drop in.

## Reused, not rebuilt

These already existed in the file. They were made after the Nov 19 publish, so the comparison never saw them. The new masters use them as instances: Field `68:16`, Checkbox `68:25`, Radio `68:33`, Tab `68:64`, Row `68:54`, Icon Button `68:75`, Panel Header `141:315`, User `68:81`, and Toggle Row `180:20` (demo only). So the checkbox needed no new master, and the text field is just a label and help text around the existing Field.

## What you need to publish (Lew42 v3 → Publish library)

1. **The nine new masters:** Card · Slot, Panel, Divider, Nav Bar, Tab Bar, Bottom Tab, Sidebar, Text Field, Button · Roles.
2. **The local masters they contain, unpublished since Nov 19:** Field, Checkbox, Radio, Tab, Row, Icon Button, Panel Header, User (Toggle Row too, if you want it).
3. **Pick one Button:** Button · Roles `304:72`, or the current Button `121:104` (its Default is the Secondary). If you take Button · Roles, archive `121:104` later. Its instances keep working.

## Choices made (each can be undone)

- **Panel and Sidebar became masters.** This goes against the Nov 28–29 note "don't componentize a wrapper whose only settings are tokens". The slot changes that: you can drop rows in without detaching, and the comparison counted a hand-made frame for every panel. If you'd rather not have them, don't publish them.
- **Button roles:** built as a new set beside the old one, because the brief said to leave existing masters alone. Adding Ghost and Danger to `121:104` would have done the same job.
- **Tab Bar is one set** (Position = Top / Bottom), like the web's `bottom` prop. The other option was two separate masters.

## Twin differences found (not fixed tonight)

- **Selected bottom-tab label is prime on white, about 2.6 : 1 contrast.** That fails layout law 6 for small text. The web does the same thing (`.l42-tab-bar[data-bottom] > .l42-tab[data-active]`). The fix should land on both sides: prime icon, text-coloured label. Logged in `/framework/lew42/improvements.jsonl`.
- **The Tab master `68:64` underlines in text colour; the web underlines in prime.** The Tab Bar overrides it to prime, and the Tab master itself is unchanged.
- **A checked Checkbox `68:25` is a white box with a tick; the web fills it with prime** (`accent-color`).
- **The Nav Bar brand uses `h3` (SemiBold);** the web uses weight 900 at the same size. No text style has that weight.

## Spend

- **Figma calls: 26 of the ~80 allowed.** That is 1 session, 14 `use_figma` (7 reads, 6 builds and fixes, 1 failed build that rolled back on its own) and 11 screenshots.
- **What went wrong on the way:**
  - `resize()` after setting hug turned every new master back to a fixed 10 px height. One call fixed all 116 frames.
  - The 1920 Nav Bar demo collapsed inside a hugging wrapper.
  - The selected Bottom Tab icon lost its prime colour when its icon was swapped.

  Each one was seen on a screenshot and fixed. The last screenshots are clean.
