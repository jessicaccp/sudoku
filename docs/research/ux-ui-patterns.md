# Interaction and accessibility patterns

Date of snapshot: 2026-12-19.

This note collects primary-source guidance for the interaction and visual refinements under consideration: icon-only controls, tooltips, a settings dropdown, a difficulty chooser and a confirmation before interrupting a game. It records evidence and recommendations; the accepted choices belong in `docs/specs/0001-mvp.md` and `docs/DESIGN.md`.

## Questions

- How should icon-only controls expose their meaning to pointer, touch, keyboard and assistive technology users?
- Which WAI-ARIA pattern fits a settings panel and a difficulty chooser, and how should a dropdown behave when focus moves away?
- When is a confirmation dialog justified, and what should it contain?
- Which WCAG 2.2 AA criteria apply to these controls?

## Icon-only controls

NN/g's icon usability guidance says icon understanding depends on previous experience and that few icons are universally understood (home, print and search are named as exceptions). It states that text labels are necessary to communicate meaning, should be visible at all times and should not rely on hover, which fails on touch devices and adds interaction cost. The article also singles out the three-line hamburger icon as ambiguous between navigation and a list. Source: <https://www.nngroup.com/articles/icon-usability/>.

The direct consequence is that icon-only controls trade discoverability for compactness. The project accepts that tradeoff by request, so each icon-only control still needs a recognizable conventional symbol, a translated accessible name and a visible tooltip available on hover and keyboard focus. The hamburger menu is replaced by a settings gear, and the gear still gets the same name and tooltip treatment because no icon is self-explanatory without context.

WCAG 2.2 SC 1.4.11 Non-text Contrast requires 3:1 contrast against adjacent colors for visual information identifying UI components and their states and for meaningful graphics, while exempting inactive components. For an icon-only button this applies to the icon and to the control boundary or state indicator, including the active state of the notes toggle. Source: <https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html>.

Tooltips shown on hover or keyboard focus fall under WCAG 2.2 SC 1.4.13 Content on Hover or Focus. The additional content must be dismissible without moving pointer or keyboard focus (for example with Escape), hoverable (the pointer can move onto the tooltip without it disappearing) and persistent (it stays until the trigger is removed, the user dismisses it or the information stops being valid). Native `title` tooltips are controlled by the user agent and exempt; custom tooltips and other non-modal popups are explicitly covered by the criterion, and content triggerable by pointer hover should also be triggerable by keyboard focus. Source: <https://www.w3.org/WAI/WCAG22/Understanding/content-on-hover-or-focus.html>.

WCAG 2.2 SC 2.5.8 Target Size (Minimum) sets a 24 by 24 CSS pixel minimum for pointer targets, with a spacing exception for smaller targets and a 44 by 44 CSS pixel threshold in the enhanced criterion. The project keeps 44px controls for the action row, board and panel controls, while the icon-only header controls use compact 28px targets, above the 24px AA minimum. Source: <https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html>.

## Dropdowns and the settings panel

The WAI-ARIA Authoring Practices Guide (APG) describes two different patterns. A menu button opens a menu of actions or commands; the trigger has `aria-haspopup` set to `menu` or `true`, `aria-expanded` reflects visibility, and the open container has role `menu` with the menu keyboard model. Source: <https://www.w3.org/WAI/ARIA/apg/patterns/menu-button/>. A disclosure is a button plus a controlled content region; the trigger has `aria-expanded` and optionally `aria-controls`, Enter and Space toggle it, and the revealed content can contain arbitrary controls. Source: <https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/>.

Settings contain selects, switches and labels rather than a list of commands, so the disclosure pattern fits better than a menu button. Using role `menu` for settings would promise arrow-key menu navigation and command semantics that the content does not have. The settings trigger therefore uses `aria-expanded` and `aria-controls`, and the panel is a labelled region of native controls rather than a modal dialog.

WCAG 2.2 SC 2.4.11 Focus Not Obscured (Minimum) requires a keyboard-focused component not to be entirely hidden by author-created content. The Understanding document states that non-persistent disclosures such as dropdown menus do not fail the criterion because they close once focus or activation moves on, while a persistent overlay that stays open over the page can fail when focus reaches content behind it. Acceptable approaches include closing the disclosure when focus leaves it, moving focus into the panel and constraining it, or displacing or reflowing content. Source: <https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum.html>.

A non-modal settings dropdown should therefore close on Escape, on an outside pointer press and when focus leaves the trigger and panel. It does not need a backdrop, and focus stays visible because the panel never remains open over another focused control. The trigger receives focus back when the panel closes from Escape.

## Difficulty chooser and confirmation

The same disclosure pattern fits a difficulty chooser: a button showing the current difficulty and a chevron opens a panel of four difficulty choices. A native `<select>` is simpler and has user-agent keyboard and mobile behavior, but a change event does not fire when the already selected value is chosen again, so restarting the same difficulty would need a separate control. Four action buttons let every choice, including the current difficulty, start a new puzzle.

The APG Alert and Message Dialogs pattern defines an alert dialog as a modal dialog that interrupts the workflow to communicate an important message and acquire a response, with action confirmation prompts as an example. It requires role `alertdialog`, `aria-modal="true"`, `aria-labelledby` pointing at the dialog title and `aria-describedby` pointing at the alert message. The modal dialog pattern requires focus to move inside the dialog, Tab and Shift+Tab to stay inside, Escape to close it and focus to return to the invoking element. Where the final step is not easily reversible, the APG advises initial focus on the least destructive action. Sources: <https://www.w3.org/WAI/ARIA/apg/patterns/alertdialog/> and <https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/>.

NN/g's confirmation dialog guidance recommends a confirmation before actions with serious consequences, especially actions that cannot be undone, and warns that confirmation dialogs should not be used for routine actions. It recommends restating the user's request with specific consequences, replacing Yes/No with buttons that describe each outcome, avoiding a default Yes and offering undo where possible. Source: <https://www.nngroup.com/articles/confirmation-dialog/>.

Starting a new Sudoku replaces the current board, notes, history and timer, so the warning is justified only when a game is in progress (`playing` or `paused`). A solved game has no progress to interrupt, and changing language, theme or board options does not interrupt play. Every code path that requests a new game should go through one guard so the warning is never skipped, regardless of whether the request comes from the difficulty chooser or another control. The dialog message names the target difficulty and says the current game will end; the buttons say `Keep playing` and `Start new game`, and initial focus sits on `Keep playing`.

## Recommendations for this project

| Area                   | Recommendation                                                                                                                                                                                                                                           | Evidence basis                                               |
| ---------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| Action row and top bar | Icon-only compact 28px buttons with translated accessible names, recognizable icons and custom tooltips that appear on hover and keyboard focus, close on Escape and stay while hovered; the action row later restored visible labels for mobile clarity | NN/g icon usability, WCAG 1.4.11, 1.4.13 and 2.5.8           |
| Settings entry         | Gear button that toggles a non-modal disclosure panel with language and theme selects and board option checkboxes styled as switches                                                                                                                     | APG disclosure, WCAG 2.4.11                                  |
| Settings dismissal     | Close on Escape, outside pointer press and focus leaving the trigger and panel; return focus to the trigger on Escape                                                                                                                                    | APG disclosure, WCAG 2.4.11                                  |
| Difficulty             | Disclosure button showing the current difficulty with a chevron, opening four buttons; choosing any difficulty starts a new game after the guard                                                                                                         | APG disclosure, native select tradeoff                       |
| Interrupting a game    | Native modal dialog with role `alertdialog`, `aria-modal`, title and description references; specific consequence text; outcome labels; least destructive action focused first                                                                           | APG alertdialog and modal dialog, NN/g confirmation guidance |
| Feedback               | Keep existing polite announcements for conflict, generation failure and language changes; modal dialog semantics carry the confirmation message to assistive technology                                                                                  | WCAG 4.1.3                                                   |

These recommendations were adopted, replacing the settings dialog; the spec and design were updated with the implementation.

## Adopted decisions

- Accepted the icon-only tradeoff with tooltips, rather than always-visible text labels; NN/g recommends visible labels.
- A later feedback round kept visible labels on the action row and soft surfaces on the digit pad for mobile clarity; icon-only with tooltips is now limited to pause and settings.
- Replaced the native `<dialog>` settings surface with a non-modal disclosure panel and updated the spec lines for settings and dialog semantics.
- Chose four difficulty action buttons over a native `<select>`, so choosing the current difficulty can start another game at the same level.
- Adopted `lucide-react` for the new icon set per the existing recommendation in `docs/research/react-libraries.md`; build size and audit evidence are recorded there.
